package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.dto.MemberResponse;
import talflix.member.repository.MemberRepository;

import java.util.Optional;
import java.util.UUID;

/** 로그인 세션에 저장할 회원 정보를 DB에서 읽는다. */
@Component
@RequiredArgsConstructor
public class MemberSnapshotReader {

    private final MemberRepository memberRepository;
    private final LoginMethodResolver loginMethodResolver;

    @Transactional(readOnly = true)
    public Optional<MemberResponse> read(UUID memberId) {
        return memberRepository.findById(memberId)
                .map(member -> MemberResponse.from(member, loginMethodResolver.resolve(member)));
    }
}
