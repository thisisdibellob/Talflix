package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.member.domain.Member;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.MemberResponse;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthTokenIssuer {

    private final AuthSessionStore authSessionStore;
    private final LoginMethodResolver loginMethodResolver;

    public AuthResponse issue(Member member) {
        AuthTokens tokens = AuthTokens.create();
        MemberResponse response = toResponse(member);
        authSessionStore.issue(UUID.randomUUID().toString(), response, tokens);
        return tokens.toResponse(response);
    }

    private MemberResponse toResponse(Member member) {
        return MemberResponse.from(member, loginMethodResolver.resolve(member));
    }
}
