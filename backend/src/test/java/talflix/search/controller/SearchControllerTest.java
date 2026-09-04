package talflix.search.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc(addFilters = false)
class SearchControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void rejectsNameLongerThanOneHundredCharacters() throws Exception {
        mockMvc.perform(get("/api/search/name")
                        .param("name", "가".repeat(101))
                        .param("target", "MAP_NAME"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_SEARCH_PARAMETER"))
                .andExpect(jsonPath("$.message").value("검색어는 100자 이하여야 합니다."));
    }

    @Test
    void rejectsNegativePage() throws Exception {
        mockMvc.perform(get("/api/search/name")
                        .param("name", "모험")
                        .param("target", "MAP_NAME")
                        .param("page", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_SEARCH_PARAMETER"))
                .andExpect(jsonPath("$.message").value("page는 0 이상이어야 합니다."));
    }

    @Test
    void rejectsPageSizeOutsideAllowedRange() throws Exception {
        mockMvc.perform(get("/api/search/category")
                        .param("difficulty", "HARD")
                        .param("size", "21"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_SEARCH_PARAMETER"))
                .andExpect(jsonPath("$.message").value("size는 20 이하여야 합니다."));
    }

    @Test
    void rejectsInvalidEnumValue() throws Exception {
        mockMvc.perform(get("/api/search/category")
                        .param("difficulty", "VERY_HARD"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_SEARCH_PARAMETER"))
                .andExpect(jsonPath("$.message")
                        .value("검색 조건 값이 올바르지 않습니다: difficulty"));
    }

    @Test
    void categoryWithoutConditionStillReturnsEmptyPage() throws Exception {
        mockMvc.perform(get("/api/search/category"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));
    }
}
