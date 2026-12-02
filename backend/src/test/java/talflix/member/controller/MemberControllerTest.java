package talflix.member.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import talflix.member.domain.Member;
import talflix.member.domain.PasswordResetToken;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.PasswordResetTokenRepository;
import talflix.member.repository.PendingSignupRepository;
import talflix.member.service.MemberSnapshotRefresher;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MemberControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    MemberRepository memberRepository;

    @Autowired
    PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    PendingSignupRepository pendingSignupRepository;

    // 다른 스레드에서는 테스트 트랜잭션의 회원이 보이지 않아 탈퇴로 처리되므로 막는다.
    @MockitoBean
    MemberSnapshotRefresher memberSnapshotRefresher;

    @Test
    void meRequiresAccessToken() throws Exception {
        mockMvc.perform(get("/api/members/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void nonHomeApiRequiresAccessToken() throws Exception {
        mockMvc.perform(get("/api/escape-map/test"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void signupMeAndLogout() throws Exception {
        TestTokens tokens = signup("member@example.com");

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + tokens.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("member@example.com"))
                .andExpect(jsonPath("$.name").value("테스트회원"))
                .andExpect(jsonPath("$.grade").value("BASIC"))
                .andExpect(jsonPath("$.loginMethods").value(contains("PASSWORD")));

        mockMvc.perform(post("/api/members/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(tokens.refreshToken())))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + tokens.accessToken()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"MEMBER@example.com","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.member.email").value("member@example.com"))
                .andExpect(jsonPath("$.member.loginMethods").value(contains("PASSWORD")));
    }

    @Test
    void duplicateEmailIsRejected() throws Exception {
        signup("duplicate@example.com");

        mockMvc.perform(post("/api/members/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody("DUPLICATE@example.com")))
                .andExpect(status().isConflict());
    }

    @Test
    void invalidSignupRequestReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/members/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"invalid","password":"password123","passwordConfirm":"password123","name":"테스트회원"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mismatchedSignupPasswordConfirmationReturnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/members/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"member@example.com","password":"password123","passwordConfirm":"different123","name":"테스트회원"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void unknownEmailLoginReturnsInvalidCredentialsMessage() throws Exception {
        mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"unknown@example.com","password":"password123"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message")
                        .value("이메일 또는 비밀번호가 올바르지 않습니다."));
    }

    @Test
    void signupCreatesMemberOnlyAfterEmailConfirmation() throws Exception {
        String email = "verify-first@example.com";
        String verificationToken = requestSignup(email);

        org.junit.jupiter.api.Assertions.assertTrue(
                memberRepository.findByEmail(email).isEmpty()
        );

        confirmSignup(verificationToken);

        org.junit.jupiter.api.Assertions.assertTrue(
                memberRepository.findByEmail(email).isPresent()
        );
    }

    @Test
    void withdrawalRemovesAccount() throws Exception {
        TestTokens tokens = signup("withdraw@example.com");

        mockMvc.perform(delete("/api/members/me")
                        .header("Authorization", "Bearer " + tokens.accessToken()))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"withdraw@example.com","password":"password123"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void reusedRefreshTokenRevokesItsFamily() throws Exception {
        TestTokens original = signup("refresh@example.com");

        String response = mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(original.refreshToken())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn().getResponse().getContentAsString();

        String refreshedAccessToken = JsonPath.read(response, "$.accessToken");
        String refreshedRefreshToken = JsonPath.read(response, "$.refreshToken");

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + original.accessToken()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + refreshedAccessToken))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(original.refreshToken())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + refreshedAccessToken))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(refreshedRefreshToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void reuseRevokesOnlyTheAffectedLoginFamily() throws Exception {
        TestTokens firstDevice = signup("family@example.com");
        TestTokens secondDevice = login("family@example.com");

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(firstDevice.refreshToken())))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(firstDevice.refreshToken())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + secondDevice.accessToken()))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(secondDevice.refreshToken())))
                .andExpect(status().isOk());
    }

    @Test
    void logoutRevokesOnlyTheRequestedLoginFamily() throws Exception {
        TestTokens firstDevice = signup("logout-family@example.com");
        TestTokens secondDevice = login("logout-family@example.com");

        mockMvc.perform(post("/api/members/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(firstDevice.refreshToken())))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + firstDevice.accessToken()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + secondDevice.accessToken()))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(secondDevice.refreshToken())))
                .andExpect(status().isOk());
    }

    @Test
    void passwordResetRequestDoesNotRevealUnknownEmail() throws Exception {
        mockMvc.perform(post("/api/members/password/reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"unknown@example.com"}
                                """))
                .andExpect(status().isNoContent());
    }

    @Test
    void passwordResetChangesPasswordAndRevokesEverySession() throws Exception {
        TestTokens tokens = signup("password-reset@example.com");
        String resetToken = "password-reset-token";
        Member member = memberRepository.findByEmail("password-reset@example.com").orElseThrow();
        passwordResetTokenRepository.saveAndFlush(PasswordResetToken.create(
                member,
                hash(resetToken),
                Instant.now().plus(Duration.ofMinutes(30))
        ));

        mockMvc.perform(post("/api/members/password/reset/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token":"%s","newPassword":"newPassword123"}
                                """.formatted(resetToken)))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + tokens.accessToken()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(tokens.refreshToken())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"password-reset@example.com","password":"password123"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"password-reset@example.com","password":"newPassword123"}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/members/password/reset/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token":"%s","newPassword":"anotherPassword123"}
                                """.formatted(resetToken)))
                .andExpect(status().isBadRequest());
    }

    private TestTokens signup(String email) throws Exception {
        confirmSignup(requestSignup(email));
        return login(email);
    }

    private String requestSignup(String email) throws Exception {
        mockMvc.perform(post("/api/members/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody(email)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.email").value(email.toLowerCase()))
                .andExpect(jsonPath("$.verificationRequired").value(true))
                .andExpect(jsonPath("$.verificationExpiresAt").isNotEmpty());

        String verificationToken = "signup-verification-" + email.toLowerCase();
        var pendingSignup = pendingSignupRepository.findByEmail(email.toLowerCase()).orElseThrow();
        pendingSignup.renewToken(
                hash(verificationToken),
                Instant.now().plus(Duration.ofMinutes(30))
        );
        pendingSignupRepository.saveAndFlush(pendingSignup);
        return verificationToken;
    }

    private void confirmSignup(String verificationToken) throws Exception {
        mockMvc.perform(post("/api/members/signup/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token":"%s"}
                                """.formatted(verificationToken)))
                .andExpect(status().isNoContent());
    }

    private TestTokens login(String email) throws Exception {
        String response = mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password123"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return new TestTokens(
                JsonPath.read(response, "$.accessToken"),
                JsonPath.read(response, "$.refreshToken")
        );
    }

    private String signupBody(String email) {
        return """
                {"email":"%s","password":"password123","passwordConfirm":"password123","name":"테스트회원"}
                """.formatted(email);
    }

    private String refreshBody(String refreshToken) {
        return """
                {"refreshToken":"%s"}
                """.formatted(refreshToken);
    }

    private String hash(String value) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256")
                .digest(value.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest);
    }

    private record TestTokens(String accessToken, String refreshToken) {
    }
}
