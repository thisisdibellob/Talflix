package talflix.member.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.RefreshSessionRepository;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSessionCleanupSchedulerTest {

    @Mock
    AuthSessionRepository authSessionRepository;

    @Mock
    RefreshSessionRepository refreshSessionRepository;

    @InjectMocks
    AuthSessionCleanupScheduler scheduler;

    @Test
    void deletesSessionsExpiredBeforeExecutionTime() {
        when(authSessionRepository.deleteExpiredSessions(any(Instant.class))).thenReturn(3);
        when(refreshSessionRepository.deleteExpiredSessions(any(Instant.class))).thenReturn(2);

        scheduler.deleteExpiredSessions();

        verify(authSessionRepository).deleteExpiredSessions(any(Instant.class));
        verify(refreshSessionRepository).deleteExpiredSessions(any(Instant.class));
    }
}
