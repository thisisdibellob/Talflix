package talflix.member.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;
import talflix.member.repository.PendingSignupRepository;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSessionCleanupSchedulerTest {

    @Mock
    AuthSessionRepository authSessionRepository;

    @Mock
    RefreshSessionFamilyRepository familyRepository;

    @Mock
    PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    PendingSignupRepository pendingSignupRepository;

    @InjectMocks
    AuthSessionCleanupScheduler scheduler;

    @Test
    void deletesSessionsExpiredBeforeExecutionTime() {
        when(authSessionRepository.deleteExpiredSessions(any(Instant.class))).thenReturn(3);
        when(familyRepository.deleteExpiredFamilies(any(Instant.class))).thenReturn(2);
        when(passwordResetTokenRepository.deleteExpiredOrUsedTokens(
                any(Instant.class),
                any(Instant.class)
        )).thenReturn(1);
        when(pendingSignupRepository.deleteExpiredSignups(any(Instant.class))).thenReturn(4);

        scheduler.deleteExpiredSessions();

        verify(authSessionRepository).deleteExpiredSessions(any(Instant.class));
        verify(familyRepository).deleteExpiredFamilies(any(Instant.class));
        verify(passwordResetTokenRepository).deleteExpiredOrUsedTokens(
                any(Instant.class),
                any(Instant.class)
        );
        verify(pendingSignupRepository).deleteExpiredSignups(any(Instant.class));
    }
}
