package talflix.member.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;
import software.amazon.awssdk.services.sesv2.SesV2Client;
import software.amazon.awssdk.services.sesv2.model.Body;
import software.amazon.awssdk.services.sesv2.model.Content;
import software.amazon.awssdk.services.sesv2.model.Destination;
import software.amazon.awssdk.services.sesv2.model.EmailContent;
import software.amazon.awssdk.services.sesv2.model.Message;
import software.amazon.awssdk.services.sesv2.model.SendEmailRequest;

@Component
@ConditionalOnProperty(name = "talflix.mail.enabled", havingValue = "true")
public class SesPasswordResetMailSender implements PasswordResetMailSender {

    private final SesV2Client sesClient;
    private final String fromAddress;
    private final String resetUrl;

    public SesPasswordResetMailSender(
            SesV2Client sesClient,
            @Value("${talflix.mail.from-address}") String fromAddress,
            @Value("${talflix.mail.password-reset-url}") String resetUrl
    ) {
        this.sesClient = sesClient;
        this.fromAddress = fromAddress;
        this.resetUrl = resetUrl;
    }

    @Override
    public void send(String recipient, String resetToken) {
        String link = UriComponentsBuilder.fromUriString(resetUrl)
                .queryParam("token", resetToken)
                .build()
                .encode()
                .toUriString();

        Content subject = content("Talflix 비밀번호 재설정");
        Content text = content("""
                Talflix 비밀번호 재설정 요청을 받았습니다.

                아래 링크에서 새 비밀번호를 설정해 주세요.
                %s

                이 링크는 15분 동안 한 번만 사용할 수 있습니다.
                요청하지 않았다면 이 메일을 무시해 주세요.
                """.formatted(link));
        Content html = content("""
                <html><body>
                <h2>Talflix 비밀번호 재설정</h2>
                <p>아래 링크에서 새 비밀번호를 설정해 주세요.</p>
                <p><a href="%s">비밀번호 재설정하기</a></p>
                <p>이 링크는 15분 동안 한 번만 사용할 수 있습니다.</p>
                <p>요청하지 않았다면 이 메일을 무시해 주세요.</p>
                </body></html>
                """.formatted(link));

        SendEmailRequest request = SendEmailRequest.builder()
                .fromEmailAddress(fromAddress)
                .destination(Destination.builder().toAddresses(recipient).build())
                .content(EmailContent.builder()
                        .simple(Message.builder()
                                .subject(subject)
                                .body(Body.builder().text(text).html(html).build())
                                .build())
                        .build())
                .build();

        sesClient.sendEmail(request);
    }

    private Content content(String value) {
        return Content.builder()
                .data(value)
                .charset("UTF-8")
                .build();
    }
}
