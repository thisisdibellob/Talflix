package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import talflix.member.domain.Grade;
import talflix.member.domain.LoginMethod;
import talflix.member.dto.MemberResponse;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import talflix.member.service.AuthSessionStore.RotationStatus;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Lua 스크립트는 흉내 낼 수 없으므로 실제 Redis에서 확인한다. */
@SpringBootTest
class AuthSessionStoreTest {

    @Autowired
    AuthSessionStore store;
    @Autowired
    StringRedisTemplate redisTemplate;
    @Autowired
    ObjectMapper objectMapper;

    final MemberResponse member = member();
    final String familyId = UUID.randomUUID().toString();
    final AuthTokens first = AuthTokens.create();
    final AuthTokens second = AuthTokens.create();

    @BeforeEach
    void setUp() {
        store.issue(familyId, member, first);
    }

    @Test
    void findsMemberByAccessToken() {
        assertThat(store.findMember(first.accessTokenHash())).contains(member);
        assertThat(store.findMember("unknown")).isEmpty();
    }

    @Test
    void everyKeyExpires() {
        store.rotate(first.refreshTokenHash(), second);

        for (String key : List.of(
                "auth:family:" + familyId,
                "auth:member:" + member.id(),
                "auth:refresh:" + first.refreshTokenHash(),
                "auth:refresh:" + second.refreshTokenHash()
        )) {
            assertThat(redisTemplate.getExpire(key)).as(key).isBetween(
                    AuthTokenSupport.REFRESH_TOKEN_TTL.toSeconds() - 60,
                    AuthTokenSupport.REFRESH_TOKEN_TTL.toSeconds()
            );
        }
        assertThat(redisTemplate.getExpire("auth:access:" + second.accessTokenHash())).isBetween(
                AuthTokenSupport.ACCESS_TOKEN_TTL.toSeconds() - 60,
                AuthTokenSupport.ACCESS_TOKEN_TTL.toSeconds()
        );
    }

    @Test
    void rotationReplacesBothTokens() {
        AuthSessionStore.Rotation rotation = store.rotate(first.refreshTokenHash(), second);

        assertThat(rotation.status()).isEqualTo(RotationStatus.OK);
        assertThat(rotation.member()).isEqualTo(member);
        assertThat(store.findMember(first.accessTokenHash())).isEmpty();
        assertThat(store.findMember(second.accessTokenHash())).contains(member);
        assertThat(store.rotate(second.refreshTokenHash(), AuthTokens.create()).status())
                .isEqualTo(RotationStatus.OK);
    }

    @Test
    void reuseRevokesOnlyThatLogin() {
        AuthTokens otherDevice = AuthTokens.create();
        store.issue(UUID.randomUUID().toString(), member, otherDevice);
        store.rotate(first.refreshTokenHash(), second);

        AuthSessionStore.Rotation reuse = store.rotate(first.refreshTokenHash(), AuthTokens.create());

        assertThat(reuse.status()).isEqualTo(RotationStatus.REUSE);
        assertThat(reuse.familyId()).isEqualTo(familyId);
        assertThat(store.findMember(second.accessTokenHash())).isEmpty();
        assertThat(store.rotate(second.refreshTokenHash(), AuthTokens.create()).status())
                .isEqualTo(RotationStatus.INVALID);
        assertThat(store.findMember(otherDevice.accessTokenHash())).contains(member);
    }

    @Test
    void onlyOneConcurrentRotationSucceeds() throws Exception {
        int count = 20;
        ExecutorService executor = Executors.newFixedThreadPool(count);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<RotationStatus>> futures = new ArrayList<>();
        try {
            for (int i = 0; i < count; i++) {
                futures.add(executor.submit(() -> {
                    start.await();
                    return store.rotate(first.refreshTokenHash(), AuthTokens.create()).status();
                }));
            }
            start.countDown();

            List<RotationStatus> statuses = new ArrayList<>();
            for (Future<RotationStatus> future : futures) {
                statuses.add(future.get());
            }
            assertThat(statuses).containsOnlyOnce(RotationStatus.OK);
            assertThat(statuses).containsOnlyOnce(RotationStatus.REUSE);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void logoutWorksWithUsedTokenAndIgnoresUnknownToken() {
        store.rotate(first.refreshTokenHash(), second);

        store.revokeByRefreshToken(first.refreshTokenHash());

        assertThat(store.findMember(second.accessTokenHash())).isEmpty();
        store.revokeByRefreshToken("unknown");
        assertThat(store.rotate("unknown", AuthTokens.create()).status()).isEqualTo(RotationStatus.UNKNOWN);
    }

    @Test
    void revokeAllRemovesEveryLoginOfTheMemberOnly() {
        AuthTokens otherDevice = AuthTokens.create();
        store.issue(UUID.randomUUID().toString(), member, otherDevice);
        MemberResponse otherMember = member();
        AuthTokens otherTokens = AuthTokens.create();
        store.issue(UUID.randomUUID().toString(), otherMember, otherTokens);

        store.revokeAll(member.id());

        assertThat(store.findMember(first.accessTokenHash())).isEmpty();
        assertThat(store.findMember(otherDevice.accessTokenHash())).isEmpty();
        assertThat(store.rotate(otherDevice.refreshTokenHash(), AuthTokens.create()).status())
                .isEqualTo(RotationStatus.INVALID);
        assertThat(store.findMember(otherTokens.accessTokenHash())).contains(otherMember);
    }

    @Test
    void updateMemberChangesLiveLoginsWithoutRevivingRevokedOnes() {
        String revokedFamily = UUID.randomUUID().toString();
        store.issue(revokedFamily, member, AuthTokens.create());
        // 만료된 family가 목록에만 남은 상황
        redisTemplate.delete("auth:family:" + revokedFamily);
        MemberResponse upgraded = new MemberResponse(
                member.id(), member.email(), "새 이름", Grade.PREMIUM, List.of(LoginMethod.PASSWORD, LoginMethod.GOOGLE));

        store.updateMember(upgraded);

        assertThat(store.findMember(first.accessTokenHash())).contains(upgraded);
        assertThat(redisTemplate.hasKey("auth:family:" + revokedFamily)).isFalse();

        // 다음 로그인 때 만료된 family를 목록에서 정리한다.
        String newFamily = UUID.randomUUID().toString();
        store.issue(newFamily, upgraded, AuthTokens.create());
        assertThat(redisTemplate.opsForSet().members("auth:member:" + member.id()))
                .isEqualTo(Set.of(familyId, newFamily));
    }

    @Test
    @SuppressWarnings("unchecked")
    void redisFailureIsNotReportedAsInvalidToken() {
        StringRedisTemplate broken = mock(StringRedisTemplate.class);
        when(broken.execute(any(RedisScript.class), anyList(), any(Object[].class)))
                .thenThrow(new DataAccessResourceFailureException("down"));
        AuthSessionStore brokenStore = new AuthSessionStore(broken, objectMapper);

        assertThatThrownBy(() -> brokenStore.findMember("hash"))
                .isInstanceOf(AuthSessionCacheUnavailableException.class);
        assertThatThrownBy(() -> brokenStore.rotate("hash", second))
                .isInstanceOf(AuthSessionCacheUnavailableException.class);
    }

    private static MemberResponse member() {
        return new MemberResponse(
                UUID.randomUUID(), "store@example.com", "회원", Grade.BASIC, List.of(LoginMethod.PASSWORD));
    }
}
