package talflix.member.service;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.domain.PasswordResetToken;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.LoginRequest;
import talflix.member.dto.PasswordResetConfirmRequest;
import talflix.member.dto.RefreshTokenRequest;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.support.CountingDataSourceConfig;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static talflix.support.CountingDataSourceConfig.CONNECTIONS;

/** 실제 커밋 결과를 확인해야 하므로 테스트 트랜잭션 없이 실행하고 직접 정리한다. */
@SpringBootTest
@Import(CountingDataSourceConfig.class)
class AuthSessionIntegrationTest {

    @Autowired
    MemberAuthService memberAuthService;
    @Autowired
    RefreshTokenService refreshTokenService;
    @Autowired
    PasswordResetService passwordResetService;
    @Autowired
    MemberSnapshotReader memberSnapshotReader;
    @Autowired
    MemberRepository memberRepository;
    @Autowired
    PasswordResetTokenRepository passwordResetTokenRepository;
    @Autowired
    PasswordEncoder passwordEncoder;

    @MockitoBean
    MemberSnapshotRefresher memberSnapshotRefresher;
    @MockitoSpyBean
    AuthSessionStore store;

    Member member;

    @BeforeEach
    void setUp() {
        member = memberRepository.save(Member.createLocal(
                "session-" + UUID.randomUUID() + "@example.com", passwordEncoder.encode("password123"), "세션"));
    }

    @AfterEach
    void tearDown() {
        reset(store);
        store.revokeAll(member.getId());
        memberRepository.deleteById(member.getId());
    }

    /** 세션을 Redis로 옮기기 전에 발급된 토큰은 Redis에 없으므로 다시 로그인해야 한다. */
    @Test
    void tokenUnknownToRedisRequiresLogin() {
        assertUnauthorized(() -> refresh("issued-before-redis-" + member.getId()));
        refreshTokenService.logout("issued-before-redis-" + member.getId());
    }

    @Test
    void authenticationRefreshAndLogoutDoNotUseDatabase() {
        AuthResponse login = login("password123");
        CONNECTIONS.set(0);

        authenticate(login);
        AuthResponse refreshed = refresh(login.refreshToken());
        authenticate(refreshed);
        refreshTokenService.logout(refreshed.refreshToken());
        assertUnauthorized(() -> authenticate(refreshed));
        assertUnauthorized(() -> refresh(refreshed.refreshToken()));

        assertThat(CONNECTIONS.get()).isZero();
        assertThat(refreshed.member()).isEqualTo(login.member());
        verify(memberSnapshotRefresher).refresh(member.getId());
    }

    @Test
    void passwordResetRevokesEveryLoginBeforeAndAfterCommit() {
        AuthResponse login = login("password123");
        AuthResponse otherDevice = login("password123");
        saveResetToken();
        clearInvocations(store);

        passwordResetService.confirm(new PasswordResetConfirmRequest(resetToken(), "newPassword123"));

        verify(store, times(2)).revokeAll(member.getId());
        assertUnauthorized(() -> authenticate(login));
        assertUnauthorized(() -> refresh(login.refreshToken()));
        assertUnauthorized(() -> authenticate(otherDevice));
        assertUnauthorized(() -> refresh(otherDevice.refreshToken()));
        login("newPassword123");
    }

    @Test
    void passwordIsNotChangedWhenRevocationFails() {
        saveResetToken();
        doThrow(new AuthSessionCacheUnavailableException(new RuntimeException("down")))
                .when(store).revokeAll(member.getId());

        assertThatThrownBy(() -> passwordResetService.confirm(
                new PasswordResetConfirmRequest(resetToken(), "newPassword123")))
                .isInstanceOf(AuthSessionCacheUnavailableException.class);

        login("password123");
    }

    @Test
    void snapshotRefreshUpdatesSessionAndRevokesDeletedMember() {
        AuthResponse login = login("password123");
        MemberSnapshotRefresher refresher = new MemberSnapshotRefresher(memberSnapshotReader, store);
        refresher.refresh(member.getId());
        authenticate(login);

        memberRepository.deleteById(member.getId());
        refresher.refresh(member.getId());

        assertUnauthorized(() -> authenticate(login));
    }

    private AuthResponse login(String password) {
        return memberAuthService.login(new LoginRequest(member.getEmail(), password), "127.0.0.1");
    }

    private AuthResponse refresh(String refreshToken) {
        return refreshTokenService.refresh(new RefreshTokenRequest(refreshToken));
    }

    private void authenticate(AuthResponse tokens) {
        assertThat(memberAuthService.authenticate("Bearer " + tokens.accessToken()).memberId())
                .isEqualTo(member.getId());
    }

    private void saveResetToken() {
        passwordResetTokenRepository.save(PasswordResetToken.create(
                member, AuthTokenSupport.hash(resetToken()), Instant.now().plus(Duration.ofMinutes(15))));
    }

    private String resetToken() {
        return "reset-" + member.getId();
    }

    private void assertUnauthorized(Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        exception -> assertThat(exception.getStatusCode().value()).isEqualTo(401));
    }
}
