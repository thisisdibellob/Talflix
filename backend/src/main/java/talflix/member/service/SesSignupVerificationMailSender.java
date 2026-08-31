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
public class SesSignupVerificationMailSender implements SignupVerificationMailSender {

    private final SesV2Client sesClient;
    private final String fromAddress;
    private final String verificationUrl;

    public SesSignupVerificationMailSender(
            SesV2Client sesClient,
            @Value("${talflix.mail.from-address}") String fromAddress,
            @Value("${talflix.mail.signup-verification-url}") String verificationUrl
    ) {
        this.sesClient = sesClient;
        this.fromAddress = fromAddress;
        this.verificationUrl = verificationUrl;
    }

    @Override
    public void send(String recipient, String verificationToken) {
        String link = UriComponentsBuilder.fromUriString(verificationUrl)
                .queryParam("token", verificationToken)
                .build()
                .encode()
                .toUriString();

        Content subject = content("Talflix 회원가입 이메일 인증");
        Content text = content("""
                Talflix 회원가입 요청을 받았습니다.

                아래 링크에서 회원가입을 완료해 주세요.
                %s

                이 링크는 5분 동안 한 번만 사용할 수 있습니다.
                본인이 요청하지 않았다면 이 메일을 무시해 주세요.
                """.formatted(link));
        Content html = content("""
                <html><body>
                <h2>Talflix 회원가입 이메일 인증</h2>
                <p>아래 링크에서 회원가입을 완료해 주세요.</p>
                <p><a href="%s">회원가입 완료하기</a></p>
                <p>이 링크는 5분 동안 한 번만 사용할 수 있습니다.</p>
                <p>본인이 요청하지 않았다면 이 메일을 무시해 주세요.</p>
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
        return Content.builder().data(value).charset("UTF-8").build();
    }
}
