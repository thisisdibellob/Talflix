package talflix.activity.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
@EnableAsync
@Slf4j
public class MapViewAsyncConfig {

    static final int QUEUE_CAPACITY = 1000;

    /**
     * MapViewDispatcher의 dispatch 메서드 비동기 작업용
     * 스레드를 하나만 둬서 DB 커넥션을 최대 1개만 쓰고
     * 대기 큐 1000개로 두고 넘치면 저장안함.
     */
    @Bean(name = "mapViewExecutor")
    ThreadPoolTaskExecutor mapViewExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(1);
        executor.setMaxPoolSize(1);
        executor.setQueueCapacity(QUEUE_CAPACITY);
        executor.setThreadNamePrefix("map-view-");
        // 큐가 가득 차도 조회 요청이 실패하거나 DB를 기다리지 않도록 기록을 버린다.
        executor.setRejectedExecutionHandler((task, pool) ->
                log.warn("[MAP VIEW] View record dropped: queueSize={}", pool.getQueue().size()));
        return executor;
    }
}
