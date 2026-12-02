package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * 로그인 세션에 저장된 회원 정보(이름·등급·로그인 수단)를 DB 값으로 맞춘다.
 * 토큰 갱신이 DB를 기다리지 않도록 응답과 분리해 실행한다.
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class MemberSnapshotRefresher {

    private final MemberSnapshotReader memberSnapshotReader;
    private final AuthSessionStore authSessionStore;

    @Async("memberSnapshotExecutor")
    public void refresh(UUID memberId) {
        try {
            memberSnapshotReader.read(memberId).ifPresentOrElse(
                    authSessionStore::updateMember,
                    // DB에서 직접 삭제된 회원의 로그인이 계속 갱신되지 않게 한다.
                    () -> authSessionStore.revokeAll(memberId)
            );
        } catch (RuntimeException exception) {
            log.warn("[AUTH SESSION] Member snapshot refresh failed", exception);
        }
    }
}
