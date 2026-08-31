package talflix.member.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import talflix.member.repository.PendingSignupRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RefreshTokenReuseCommitTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    PendingSignupRepository pendingSignupRepository;

    @Test
    void familyRevocationCommitsBeforeReuseReturnsUnauthorized() throws Exception {
        TestTokens original = signup("reuse-commit@example.com");
        TestTokens rotated = refresh(original.refreshToken());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(original.refreshToken())))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/members/me")
                        .header("Authorization", "Bearer " + rotated.accessToken()))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(rotated.refreshToken())))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void concurrentRefreshWithSameTokenRevokesTheRotatedFamily() throws Exception {
        TestTokens original = signup("reuse-concurrent@example.com");
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);

        try {
            Future<MvcResult> first = executor.submit(() -> refreshConcurrently(
                    original.refreshToken(),
                    ready,
                    start
            ));
            Future<MvcResult> second = executor.submit(() -> refreshConcurrently(
                    original.refreshToken(),
                    ready,
                    start
            ));

            ready.await();
            start.countDown();
            List<MvcResult> results = List.of(first.get(), second.get());
            List<Integer> statuses = results.stream()
                    .map(result -> result.getResponse().getStatus())
                    .sorted()
                    .toList();

            assertEquals(List.of(200, 401), statuses);

            String successfulResponse = results.stream()
                    .filter(result -> result.getResponse().getStatus() == 200)
                    .findFirst()
                    .orElseThrow()
                    .getResponse()
                    .getContentAsString();
            String rotatedAccessToken = JsonPath.read(successfulResponse, "$.accessToken");

            mockMvc.perform(get("/api/members/me")
                            .header("Authorization", "Bearer " + rotatedAccessToken))
                    .andExpect(status().isUnauthorized());
        } finally {
            executor.shutdownNow();
        }
    }

    private MvcResult refreshConcurrently(
            String refreshToken,
            CountDownLatch ready,
            CountDownLatch start
    ) throws Exception {
        ready.countDown();
        start.await();
        return mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(refreshToken)))
                .andReturn();
    }

    private TestTokens signup(String email) throws Exception {
        mockMvc.perform(post("/api/members/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password123","passwordConfirm":"password123","name":"테스트회원"}
                                """.formatted(email)))
                .andExpect(status().isAccepted());

        String verificationToken = "signup-verification-" + email;
        var pendingSignup = pendingSignupRepository.findByEmail(email).orElseThrow();
        pendingSignup.renewToken(
                hash(verificationToken),
                Instant.now().plus(Duration.ofMinutes(30))
        );
        pendingSignupRepository.saveAndFlush(pendingSignup);
        mockMvc.perform(post("/api/members/signup/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token":"%s"}
                                """.formatted(verificationToken)))
                .andExpect(status().isNoContent());

        String response = mockMvc.perform(post("/api/members/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password123"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return tokensFrom(response);
    }

    private TestTokens refresh(String refreshToken) throws Exception {
        String response = mockMvc.perform(post("/api/members/session/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refreshBody(refreshToken)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return tokensFrom(response);
    }

    private TestTokens tokensFrom(String response) {
        return new TestTokens(
                JsonPath.read(response, "$.accessToken"),
                JsonPath.read(response, "$.refreshToken")
        );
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
