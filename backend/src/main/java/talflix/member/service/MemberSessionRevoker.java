package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import talflix.member.exception.AuthSessionCacheUnavailableException;

import java.util.UUID;

/** 비밀번호 재설정·탈퇴 때 회원의 모든 로그인을 폐기한다. */
@Component
@Slf4j
@RequiredArgsConstructor
public class MemberSessionRevoker {

    private final AuthSessionStore authSessionStore;

    /**
     * 폐기에 실패하면 예외로 호출한 쪽의 변경까지 롤백한다.
     * 커밋되기 전에 옛 비밀번호로 새로 로그인한 세션이 남지 않도록 커밋 후에 한 번 더 폐기한다.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void revokeAll(UUID memberId) {
        authSessionStore.revokeAll(memberId);

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    authSessionStore.revokeAll(memberId);
                } catch (AuthSessionCacheUnavailableException exception) {
                    log.error("[AUTH SECURITY] Revocation after commit failed: memberId={}", memberId);
                }
            }
        });
    }
}
