package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import talflix.member.domain.LoginMethod;
import talflix.member.domain.Member;
import talflix.member.repository.MemberIdentityRepository;
import talflix.member.repository.MemberRepository;

import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** 비밀번호 설정 여부와 연결된 소셜 계정으로 회원의 로그인 수단을 계산한다. */
@Component
@RequiredArgsConstructor
public class LoginMethodResolver {

    private final MemberRepository memberRepository;
    private final MemberIdentityRepository identityRepository;

    public List<LoginMethod> resolve(Member member) {
        return resolve(member.getUuid(), member.getPasswordHash() != null);
    }

    public List<LoginMethod> resolve(UUID memberId) {
        return resolve(memberId, memberRepository.existsByUuidAndPasswordHashIsNotNull(memberId));
    }

    private List<LoginMethod> resolve(UUID memberId, boolean hasPassword) {
        Set<LoginMethod> methods = EnumSet.noneOf(LoginMethod.class);
        if (hasPassword) {
            methods.add(LoginMethod.PASSWORD);
        }
        identityRepository.findProvidersByMemberUuid(memberId)
                .forEach(provider -> methods.add(LoginMethod.from(provider)));
        return List.copyOf(methods);
    }
}
