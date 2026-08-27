package talflix.member.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.RefreshSessionRepository;

import java.time.LocalDateTime;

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
        when(authSessionRepository.deleteExpiredSessions(any(LocalDateTime.class))).thenReturn(3);
        when(refreshSessionRepository.deleteExpiredSessions(any(LocalDateTime.class))).thenReturn(2);

        scheduler.deleteExpiredSessions();

        verify(authSessionRepository).deleteExpiredSessions(any(LocalDateTime.class));
        verify(refreshSessionRepository).deleteExpiredSessions(any(LocalDateTime.class));
    }
}
