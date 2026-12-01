package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.dto.MemberReactions;
import talflix.member.repository.MemberRepository;

import java.util.UUID;

/** 캐시에 넣을 회원의 좋아요·찜 목록을 DB에서 읽는다. */
@Component
@RequiredArgsConstructor
public class MemberReactionReader {

    private final MemberRepository memberRepository;

    @Transactional(readOnly = true)
    public MemberReactions read(UUID memberId) {
        return memberRepository.findById(memberId)
                .map(MemberReactions::from)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "로그인이 필요합니다."
                ));
    }
}
