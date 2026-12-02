package talflix.member.dto;

import talflix.member.domain.Member;

import java.util.Set;

/** 회원이 좋아요·찜한 맵의 code 목록. */
public record MemberReactions(
        Set<String> likes,
        Set<String> favorites
) {

    public MemberReactions {
        likes = Set.copyOf(likes);
        favorites = Set.copyOf(favorites);
    }

    public static MemberReactions from(Member member) {
        return new MemberReactions(
                Set.copyOf(member.getLikeMaps()),
                Set.copyOf(member.getZzimMaps())
        );
    }
}
