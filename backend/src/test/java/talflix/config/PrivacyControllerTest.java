package talflix.config;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class PrivacyControllerTest {

    private final MockMvc mockMvc = MockMvcBuilders
            .standaloneSetup(new PrivacyController())
            .build();

    @Test
    void returnsPrivacyPolicyAsHtml() throws Exception {
        mockMvc.perform(get("/privacy"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"))
                .andExpect(content().string(org.hamcrest.Matchers.containsString("탈플릭스 개인정보처리방침")));
    }

    @Test
    void keepsLegacyPrivacyPathAvailable() throws Exception {
        mockMvc.perform(get("/api/privacy"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"));
    }
}
