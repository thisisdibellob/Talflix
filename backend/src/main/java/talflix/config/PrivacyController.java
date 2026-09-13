package talflix.config;

import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PrivacyController {

    @GetMapping(value = {"/privacy", "/api/privacy"}, produces = "text/html;charset=UTF-8")
    public Resource privacyPolicy() {
        return new ClassPathResource("static/privacy.html");
    }
}
