package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.domain.MemberIdentity;
import talflix.member.domain.OAuthProvider;
import talflix.member.oauth.OAuthIdentity;
import talflix.member.repository.MemberIdentityRepository;
import talflix.member.repository.MemberRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OAuthAccountTransactionServiceTest {

    @Mock
    MemberRepository memberRepository;

    @Mock
    MemberIdentityRepository identityRepository;

    @Mock
    AuthTokenIssuer authTokenIssuer;

    OAuthAccountTransactionService service;

    @BeforeEach
    void setUp() {
        service = new OAuthAccountTransactionService(
                memberRepository,
                identityRepository,
                authTokenIssuer
        );
    }

    @Test
    void createsMemberAndIdentityOnFirstGoogleLogin() {
        OAuthIdentity identity = googleIdentity();
        when(identityRepository.findByProviderAndProviderSubject(OAuthProvider.GOOGLE, "google-subject"))
                .thenReturn(Optional.empty());
        when(memberRepository.existsByEmail("member@example.com")).thenReturn(false);
        when(memberRepository.save(any(Member.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.login(identity);

        verify(memberRepository).save(any(Member.class));
        verify(identityRepository).save(any(MemberIdentity.class));
        verify(authTokenIssuer).issue(any(Member.class));
    }

    @Test
    void rejectsAutomaticMergeWithExistingEmailAccount() {
        OAuthIdentity identity = googleIdentity();
        when(identityRepository.findByProviderAndProviderSubject(OAuthProvider.GOOGLE, "google-subject"))
                .thenReturn(Optional.empty());
        when(memberRepository.existsByEmail("member@example.com")).thenReturn(true);

        assertThrows(ResponseStatusException.class, () -> service.login(identity));

        verify(memberRepository, never()).save(any(Member.class));
        verify(authTokenIssuer, never()).issue(any(Member.class));
    }

    @Test
    void linkRejectsGoogleAccountUsedByAnotherMember() {
        OAuthIdentity identity = googleIdentity();
        when(identityRepository.existsByProviderAndProviderSubject(OAuthProvider.GOOGLE, "google-subject"))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.link(java.util.UUID.randomUUID(), identity)
        );

        org.assertj.core.api.Assertions.assertThat(exception.getReason())
                .isEqualTo("이 Google 계정은 이미 다른 Talflix 계정에서 사용 중입니다. 다른 Google 계정을 선택해 주세요.");
        verify(identityRepository, never()).save(any(MemberIdentity.class));
    }

    private OAuthIdentity googleIdentity() {
        return new OAuthIdentity(
                OAuthProvider.GOOGLE,
                "google-subject",
                "member@example.com",
                "Google 회원",
                true
        );
    }
}
