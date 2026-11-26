package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.domain.LoginMethod;
import talflix.member.domain.Member;
import talflix.member.domain.OAuthProvider;
import talflix.member.repository.MemberIdentityRepository;
import talflix.member.repository.MemberRepository;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LoginMethodResolverTest {

    @Mock
    MemberRepository memberRepository;

    @Mock
    MemberIdentityRepository identityRepository;

    LoginMethodResolver resolver;

    @BeforeEach
    void setUp() {
        resolver = new LoginMethodResolver(memberRepository, identityRepository);
    }

    @Test
    void listsPasswordThenProvidersInFixedOrder() {
        Member member = Member.createLocal("member@example.com", "hash", "회원");
        when(identityRepository.findProvidersByMemberUuid(member.getUuid()))
                .thenReturn(List.of(OAuthProvider.APPLE, OAuthProvider.GOOGLE));

        assertThat(resolver.resolve(member))
                .containsExactly(LoginMethod.PASSWORD, LoginMethod.GOOGLE, LoginMethod.APPLE);
    }

    @Test
    void socialOnlyMemberHasNoPasswordMethod() {
        UUID memberId = UUID.randomUUID();
        when(memberRepository.existsByUuidAndPasswordHashIsNotNull(memberId)).thenReturn(false);
        when(identityRepository.findProvidersByMemberUuid(memberId))
                .thenReturn(List.of(OAuthProvider.GOOGLE));

        assertThat(resolver.resolve(memberId)).containsExactly(LoginMethod.GOOGLE);
    }
}
