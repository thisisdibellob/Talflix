package talflix.member.service;

public interface SignupVerificationMailSender {

    void send(String recipient, String verificationToken);
}
