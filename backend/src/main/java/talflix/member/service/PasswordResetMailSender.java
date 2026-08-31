package talflix.member.service;

public interface PasswordResetMailSender {

    void send(String recipient, String resetToken);
}
