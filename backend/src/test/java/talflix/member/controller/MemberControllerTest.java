package talflix.member.controller;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.endsWith;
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
                .andExpect(jsonPath("$.grade").value("BASIC"));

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
                .andExpect(jsonPath("$.member.email").value("member@example.com"));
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
                                {"email":"invalid","password":"password123","name":"테스트회원"}
                                """))
                .andExpect(status().isBadRequest());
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

    private TestTokens signup(String email) throws Exception {
        String response = mockMvc.perform(post("/api/members/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody(email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.accessTokenExpiresAt").value(endsWith("Z")))
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshTokenExpiresAt").value(endsWith("Z")))
                .andReturn().getResponse().getContentAsString();
        return new TestTokens(
                JsonPath.read(response, "$.accessToken"),
                JsonPath.read(response, "$.refreshToken")
        );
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
                {"email":"%s","password":"password123","name":"테스트회원"}
                """.formatted(email);
    }

    private String refreshBody(String refreshToken) {
        return """
                {"refreshToken":"%s"}
                """.formatted(refreshToken);
    }

    private record TestTokens(String accessToken, String refreshToken) {
    }
}
