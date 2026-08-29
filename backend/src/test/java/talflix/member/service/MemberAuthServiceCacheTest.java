package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import talflix.member.domain.AuthSession;
import talflix.member.domain.Grade;
import talflix.member.domain.Member;
import talflix.member.domain.RefreshSession;
import talflix.member.dto.LoginRequest;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import talflix.member.exception.LoginRateLimitExceededException;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.RefreshSessionRepository;
import talflix.member.security.MemberPrincipal;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MemberAuthServiceCacheTest {

    @Mock
    MemberRepository memberRepository;

    @Mock
    AuthSessionRepository authSessionRepository;

    @Mock
    RefreshSessionRepository refreshSessionRepository;

    @Mock
    PasswordEncoder passwordEncoder;

    @Mock
    AuthSessionCache authSessionCache;

    @Mock
    LoginAttemptLimiter loginAttemptLimiter;

    MemberAuthService memberAuthService;

    @BeforeEach
    void setUp() {
        memberAuthService = new MemberAuthService(
                memberRepository,
                authSessionRepository,
                refreshSessionRepository,
                passwordEncoder,
                authSessionCache,
                loginAttemptLimiter
        );
    }

    @Test
    void cacheHitSkipsSessionDatabaseLookup() {
        Member member = Member.createLocal("member@example.com", "hash", "회원");
        CachedAuthSession cachedSession = new CachedAuthSession(
                member.getUuid(),
                member.getEmail(),
                member.getName(),
                Grade.BASIC,
                Instant.now().plus(Duration.ofDays(30))
        );
        when(authSessionCache.find(anyString())).thenReturn(Optional.of(cachedSession));

        MemberPrincipal principal = memberAuthService.authenticate("Bearer token");

        assertEquals(member.getUuid(), principal.memberId());
        verify(authSessionRepository, never()).findByTokenHash(anyString());
        verify(memberRepository, never()).findById(member.getUuid());
    }

    @Test
    void cacheMissLoadsSessionFromDatabaseAndCachesIt() {
        Member member = Member.createLocal("member@example.com", "hash", "회원");
        Instant expiresAt = Instant.now().plus(Duration.ofDays(30));
        AuthSession session = AuthSession.create(member, "stored-hash", expiresAt);
        CachedAuthSession cachedSession = CachedAuthSession.from(session);
        when(authSessionCache.find(anyString())).thenReturn(Optional.empty());
        when(authSessionRepository.findByTokenHash(anyString())).thenReturn(Optional.of(session));

        MemberPrincipal principal = memberAuthService.authenticate("Bearer token");

        assertEquals(member.getUuid(), principal.memberId());
        verify(authSessionCache).put(anyString(), org.mockito.ArgumentMatchers.eq(cachedSession));
    }

    @Test
    void successfulLoginConsumesLimitAndClearsEmailAttempts() {
        Member member = Member.createLocal("member@example.com", "hash", "회원");
        when(memberRepository.findByEmail("member@example.com")).thenReturn(Optional.of(member));
        when(passwordEncoder.matches("password123", "hash")).thenReturn(true);

        memberAuthService.login(
                new LoginRequest(" MEMBER@EXAMPLE.COM ", "password123"),
                "127.0.0.1"
        );

        verify(loginAttemptLimiter).consume("127.0.0.1", "member@example.com");
        verify(loginAttemptLimiter).clearEmailAttempts("member@example.com");
    }

    @Test
    void rateLimitStopsLoginBeforeDatabaseLookup() {
        doThrow(new LoginRateLimitExceededException(60))
                .when(loginAttemptLimiter).consume("127.0.0.1", "member@example.com");

        assertThrows(
                LoginRateLimitExceededException.class,
                () -> memberAuthService.login(
                        new LoginRequest("member@example.com", "password123"),
                        "127.0.0.1"
                )
        );

        verifyNoInteractions(memberRepository);
    }

    @Test
    void logoutDoesNotDeleteDatabaseSessionWhenRequiredEvictionFails() {
        Member member = Member.createLocal("member@example.com", "hash", "회원");
        RefreshSession refreshSession = RefreshSession.create(
                member,
                "refresh-hash",
                "access-hash",
                Instant.now().plus(Duration.ofDays(30))
        );
        when(refreshSessionRepository.findByTokenHashForUpdate(anyString())).thenReturn(Optional.of(refreshSession));
        doThrow(new AuthSessionCacheUnavailableException(new RuntimeException("Valkey unavailable")))
                .when(authSessionCache).evictRequired(anyString());

        assertThrows(
                AuthSessionCacheUnavailableException.class,
                () -> memberAuthService.logout("refresh-token")
        );

        verify(authSessionRepository, never()).deleteByTokenHash(anyString());
    }
}
