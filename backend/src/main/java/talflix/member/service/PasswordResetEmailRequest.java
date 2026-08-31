package talflix.member.service;

record PasswordResetEmailRequest(
        String recipient,
        String resetToken
) {
}
