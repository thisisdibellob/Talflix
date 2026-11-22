package talflix.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AppLinkControllerTest {

    @Autowired
    MockMvc mockMvc;

    @Test
    void exposesAndroidAppLinkAssociationWithoutAuthentication() throws Exception {
        mockMvc.perform(get("/.well-known/assetlinks.json"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/json"))
                .andExpect(jsonPath("$[0].relation[0]")
                        .value("delegate_permission/common.handle_all_urls"))
                .andExpect(jsonPath("$[0].target.namespace").value("android_app"))
                .andExpect(jsonPath("$[0].target.package_name")
                        .value("com.thisisdebellob.talflix"))
                .andExpect(jsonPath("$[0].target.sha256_cert_fingerprints[0]")
                        .value("FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C"));
    }

    @Test
    void exposesAppleUniversalLinkAssociationWithoutAuthentication() throws Exception {
        mockMvc.perform(get("/.well-known/apple-app-site-association"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/json"))
                .andExpect(jsonPath("$.applinks.apps").isArray())
                .andExpect(jsonPath("$.applinks.details[0].appID")
                        .value("APFZ6Z3994.com.thisisdebellob.talflix"))
                .andExpect(jsonPath("$.applinks.details[0].paths[0]")
                        .value("/post"))
                .andExpect(jsonPath("$.applinks.details[0].paths[1]")
                        .value("/post/*"))
                .andExpect(jsonPath("$.applinks.details[0].paths[2]")
                        .value("/password-reset"))
                .andExpect(jsonPath("$.applinks.details[0].paths[3]")
                        .value("/email-verification"));
    }
}
