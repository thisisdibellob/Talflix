package talflix.member.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.member.dto.PasswordResetRequest;

import java.util.Optional;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {

    @Mock
    PasswordResetAttemptLimiter attemptLimiter;

    @Mock
    PasswordResetTransactionService transactionService;

    @Mock
    PasswordResetMailDispatcher mailDispatcher;

    @InjectMocks
    PasswordResetService passwordResetService;

    @Test
    void dispatchesMailForExistingMember() {
        when(attemptLimiter.allow("127.0.0.1", "member@example.com")).thenReturn(true);
        when(transactionService.createToken("member@example.com"))
                .thenReturn(Optional.of(new PasswordResetEmailRequest(
                        "member@example.com",
                        "reset-token"
                )));

        passwordResetService.request(
                new PasswordResetRequest(" MEMBER@EXAMPLE.COM "),
                "127.0.0.1"
        );

        verify(mailDispatcher).dispatch("member@example.com", "reset-token");
    }

    @Test
    void doesNotDispatchMailForUnknownMember() {
        when(attemptLimiter.allow("127.0.0.1", "unknown@example.com")).thenReturn(true);
        when(transactionService.createToken("unknown@example.com")).thenReturn(Optional.empty());

        passwordResetService.request(
                new PasswordResetRequest("unknown@example.com"),
                "127.0.0.1"
        );

        verifyNoInteractions(mailDispatcher);
    }

    @Test
    void silentlySuppressesEmailLimitedRequest() {
        when(attemptLimiter.allow("127.0.0.1", "member@example.com")).thenReturn(false);

        passwordResetService.request(
                new PasswordResetRequest("member@example.com"),
                "127.0.0.1"
        );

        verifyNoInteractions(transactionService, mailDispatcher);
    }
}
