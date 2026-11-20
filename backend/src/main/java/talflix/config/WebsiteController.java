package talflix.config;

import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WebsiteController {

    @GetMapping(value = "/", produces = "text/html;charset=UTF-8")
    public Resource homepage() {
        return new ClassPathResource("static/home.html");
    }

    @GetMapping(value = "/post", produces = "text/html;charset=UTF-8")
    public Resource sharedPost() {
        return new ClassPathResource("static/post.html");
    }
}
