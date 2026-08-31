package talflix.member.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import software.amazon.awssdk.services.sesv2.SesV2Client;
import software.amazon.awssdk.services.sesv2.model.SendEmailRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class SesPasswordResetMailSenderTest {

    @Mock
    SesV2Client sesClient;

    @Test
    void sendsResetLinkThroughSes() {
        SesPasswordResetMailSender sender = new SesPasswordResetMailSender(
                sesClient,
                "no-reply@talflix.com",
                "https://talflix.com/password-reset"
        );

        sender.send("member@example.com", "reset-token");

        ArgumentCaptor<SendEmailRequest> requestCaptor =
                ArgumentCaptor.forClass(SendEmailRequest.class);
        verify(sesClient).sendEmail(requestCaptor.capture());
        SendEmailRequest request = requestCaptor.getValue();
        assertEquals("no-reply@talflix.com", request.fromEmailAddress());
        assertEquals("member@example.com", request.destination().toAddresses().get(0));
        assertTrue(request.content().simple().body().html().data()
                .contains("https://talflix.com/password-reset?token=reset-token"));
    }
}
