package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.member.repository.PendingSignupRepository;

import java.time.Instant;
import java.time.Duration;

@Component
@Slf4j
@RequiredArgsConstructor
public class AuthSessionCleanupScheduler {

    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PendingSignupRepository pendingSignupRepository;

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    @Transactional
    public void deleteExpiredSessions() {
        Instant now = Instant.now();
        int deletedResetTokenCount = passwordResetTokenRepository.deleteExpiredOrUsedTokens(
                now,
                now.minus(Duration.ofDays(1))
        );
        int deletedPendingSignupCount = pendingSignupRepository.deleteExpiredSignups(now);
        log.info(
                "[SCHEDULER] Deleted {} password reset tokens and {} pending signups",
                deletedResetTokenCount,
                deletedPendingSignupCount
        );
    }
}
