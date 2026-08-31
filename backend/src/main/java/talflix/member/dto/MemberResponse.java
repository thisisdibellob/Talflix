package talflix.member.dto;

import talflix.member.domain.Grade;
import talflix.member.domain.Member;

import java.util.UUID;

public record MemberResponse(
        UUID id,
        String email,
        String name,
        Grade grade
    ) {

    public static MemberResponse from(Member member) {
        return new MemberResponse(member.getUuid(), member.getEmail(), member.getName(), member.getGrade());
    }

}
