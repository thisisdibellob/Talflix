package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.RefreshSessionRepository;

import java.time.LocalDateTime;

@Component
@Slf4j
@RequiredArgsConstructor
public class AuthSessionCleanupScheduler {

    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionRepository refreshSessionRepository;

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    @Transactional
    public void deleteExpiredSessions() {
        int deletedCount = authSessionRepository.deleteExpiredSessions(LocalDateTime.now());
        int deletedRefreshCount = refreshSessionRepository.deleteExpiredSessions(LocalDateTime.now());
        log.info(
                "[SCHEDULER] Deleted {} expired access sessions and {} expired refresh sessions",
                deletedCount,
                deletedRefreshCount
        );
    }
}
