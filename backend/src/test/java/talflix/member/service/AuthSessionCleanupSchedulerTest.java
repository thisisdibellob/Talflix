package talflix.member.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.member.repository.PendingSignupRepository;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSessionCleanupSchedulerTest {

    @Mock
    PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    PendingSignupRepository pendingSignupRepository;

    @InjectMocks
    AuthSessionCleanupScheduler scheduler;

    @Test
    void deletesExpiredTokensAndSignups() {
        when(passwordResetTokenRepository.deleteExpiredOrUsedTokens(
                any(Instant.class),
                any(Instant.class)
        )).thenReturn(1);
        when(pendingSignupRepository.deleteExpiredSignups(any(Instant.class))).thenReturn(4);

        scheduler.deleteExpiredSessions();

        verify(passwordResetTokenRepository).deleteExpiredOrUsedTokens(
                any(Instant.class),
                any(Instant.class)
        );
        verify(pendingSignupRepository).deleteExpiredSignups(any(Instant.class));
    }
}
