package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.repository.AuthSessionRepository;

import java.time.LocalDateTime;

@Component
@Slf4j
@RequiredArgsConstructor
public class AuthSessionCleanupScheduler {

    private final AuthSessionRepository authSessionRepository;

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    @Transactional
    public void deleteExpiredSessions() {
        int deletedCount = authSessionRepository.deleteExpiredSessions(LocalDateTime.now());
        log.info("[SCHEDULER] Deleted {} expired auth sessions", deletedCount);
    }
}
