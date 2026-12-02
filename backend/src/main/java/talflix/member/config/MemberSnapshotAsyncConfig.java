package talflix.member.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
@EnableAsync
@Slf4j
public class MemberSnapshotAsyncConfig {

    /** 스레드를 하나만 둬서 DB 커넥션을 최대 1개만 쓴다. */
    @Bean(name = "memberSnapshotExecutor")
    ThreadPoolTaskExecutor memberSnapshotExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(1);
        executor.setQueueCapacity(1000);
        executor.setThreadNamePrefix("member-snapshot-");
        // 버려져도 다음 토큰 갱신 때 다시 맞춘다.
        executor.setRejectedExecutionHandler((task, pool) ->
                log.warn("[AUTH SESSION] Member snapshot refresh dropped: queueSize={}", pool.getQueue().size()));
        return executor;
    }
}
