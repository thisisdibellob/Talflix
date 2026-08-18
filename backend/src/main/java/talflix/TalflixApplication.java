package talflix;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TalflixApplication {

	public static void main(String[] args) {
		SpringApplication.run(TalflixApplication.class, args);
	}

}
