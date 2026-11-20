package talflix.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class WebsiteControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void returnsPublicHomepageAsHtml() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"))
                .andExpect(content().string(containsString("취향에 맞는 탈출맵")))
                .andExpect(content().string(containsString("Google 정보는 로그인에만 사용합니다")))
                .andExpect(content().string(containsString("href=\"/privacy\"")));
    }

    @Test
    void allowsHomepageAvailabilityCheckWithoutAuthentication() throws Exception {
        mockMvc.perform(head("/"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"));
    }

    @Test
    void returnsPublicSharedPostLandingPageWithoutAuthentication() throws Exception {
        mockMvc.perform(get("/post").queryParam("uuid", "talchulmapContent001029"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"))
                .andExpect(content().string(containsString("탈플릭스 앱에서 작품을 확인하세요")))
                .andExpect(content().string(containsString("/api/app-version?platform=")));
    }
}
