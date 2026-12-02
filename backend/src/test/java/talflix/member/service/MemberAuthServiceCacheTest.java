package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import talflix.member.domain.Member;
import talflix.member.dto.LoginRequest;
import talflix.member.exception.LoginRateLimitExceededException;
import talflix.member.repository.MemberRepository;
import talflix.member.security.MemberPrincipal;

import talflix.member.dto.MemberResponse;
import talflix.member.domain.LoginMethod;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MemberAuthServiceCacheTest {

    @Mock
    MemberRepository memberRepository;

    @Mock
    PasswordEncoder passwordEncoder;

    @Mock
    AuthSessionStore authSessionStore;

    @Mock
    MemberSessionRevoker memberSessionRevoker;

    @Mock
    LoginAttemptLimiter loginAttemptLimiter;

    @Mock
    AuthTokenIssuer authTokenIssuer;

    MemberAuthService memberAuthService;

    @Mock
    LoginMethodResolver loginMethodResolver;

    @BeforeEach
    void setUp() {
        memberAuthService = new MemberAuthService(
                memberRepository,
                passwordEncoder,
                authSessionStore,
                memberSessionRevoker,
                loginAttemptLimiter,
                authTokenIssuer,
                loginMethodResolver
        );
    }

    @Test
    void authenticatesWithStoredSessionOnly() {
        Member member = Member.createLocal("member@example.com", "hash", "회원");
        when(authSessionStore.findMember(AuthTokenSupport.hash("token")))
                .thenReturn(Optional.of(MemberResponse.from(member, List.of(LoginMethod.PASSWORD))));

        MemberPrincipal principal = memberAuthService.authenticate("Bearer token");

        assertEquals(member.getId(), principal.memberId());
        verifyNoInteractions(memberRepository);
    }

    @Test
    void rejectsUnknownAccessToken() {
        when(authSessionStore.findMember(anyString())).thenReturn(Optional.empty());

        assertThrows(ResponseStatusException.class, () -> memberAuthService.authenticate("Bearer token"));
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

}
