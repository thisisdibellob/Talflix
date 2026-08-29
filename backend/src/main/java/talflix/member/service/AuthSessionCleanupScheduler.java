package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;

import java.time.Instant;

@Component
@Slf4j
@RequiredArgsConstructor
public class AuthSessionCleanupScheduler {

    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionFamilyRepository familyRepository;

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    @Transactional
    public void deleteExpiredSessions() {
        Instant now = Instant.now();
        int deletedCount = authSessionRepository.deleteExpiredSessions(now);
        int deletedFamilyCount = familyRepository.deleteExpiredFamilies(now);
        log.info(
                "[SCHEDULER] Deleted {} expired access sessions and {} expired refresh families",
                deletedCount,
                deletedFamilyCount
        );
    }
}
