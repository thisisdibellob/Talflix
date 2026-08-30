package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;

import java.time.Instant;
import java.time.Duration;

@Component
@Slf4j
@RequiredArgsConstructor
public class AuthSessionCleanupScheduler {

    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionFamilyRepository familyRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    @Transactional
    public void deleteExpiredSessions() {
        Instant now = Instant.now();
        int deletedCount = authSessionRepository.deleteExpiredSessions(now);
        int deletedFamilyCount = familyRepository.deleteExpiredFamilies(now);
        int deletedResetTokenCount = passwordResetTokenRepository.deleteExpiredOrUsedTokens(
                now,
                now.minus(Duration.ofDays(1))
        );
        log.info(
                "[SCHEDULER] Deleted {} expired access sessions, {} expired refresh families, "
                        + "and {} password reset tokens",
                deletedCount,
                deletedFamilyCount,
                deletedResetTokenCount
        );
    }
}
