package talflix.member.dto;

import talflix.member.domain.Grade;
import talflix.member.domain.LoginMethod;
import talflix.member.domain.Member;

import java.util.List;
import java.util.UUID;

public record MemberResponse(
        UUID id,
        String email,
        String name,
        Grade grade,
        List<LoginMethod> loginMethods
    ) {

    public static MemberResponse from(Member member, List<LoginMethod> loginMethods) {
        return new MemberResponse(
                member.getUuid(),
                member.getEmail(),
                member.getName(),
                member.getGrade(),
                loginMethods
        );
    }

}
