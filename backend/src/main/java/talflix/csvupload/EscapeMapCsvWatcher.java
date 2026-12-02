package talflix.csvupload;

import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import talflix.csvupload.service.EscapeMapCsvSyncService;
import talflix.escapemap.service.MapDetailCache;
import talflix.recommend.service.MapCatalogProvider;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.ClosedWatchServiceException;
import java.nio.file.FileSystems;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardWatchEventKinds;
import java.nio.file.WatchEvent;
import java.nio.file.WatchKey;
import java.nio.file.WatchService;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "talflix.escape-map.auto-sync", havingValue = "true")
public class EscapeMapCsvWatcher implements ApplicationRunner {

    private final EscapeMapCsvSyncService syncService;
    private final MapCatalogProvider mapCatalogProvider;
    private final MapDetailCache mapDetailCache;

    @Value("${talflix.escape-map.data-directory}")
    private String dataDirectory;

    private WatchService watchService;
    private ExecutorService watcherExecutor;
    private byte[] lastImportedHash;

    @Override
    public void run(ApplicationArguments args) throws Exception {
        Path directory = Path.of(dataDirectory).toAbsolutePath().normalize();

        if (!Files.isDirectory(directory)) {
            throw new IllegalStateException("CSV 감시 폴더를 찾을 수 없습니다: " + directory);
        }

        watchService = FileSystems.getDefault().newWatchService();
        directory.register(
                watchService,
                StandardWatchEventKinds.ENTRY_CREATE,
                StandardWatchEventKinds.ENTRY_MODIFY,
                StandardWatchEventKinds.ENTRY_DELETE
        );

        synchronize(directory);

        watcherExecutor = Executors.newSingleThreadExecutor(runnable -> {
            Thread thread = new Thread(runnable, "escape-map-csv-watcher");
            thread.setDaemon(true);
            return thread;
        });
        watcherExecutor.submit(() -> watch(directory));

        log.info("탈출맵 CSV 폴더 변경 감시 시작. directory={}", directory);
    }

    private void watch(Path directory) {
        try {
            while (!Thread.currentThread().isInterrupted()) {
                WatchKey key = watchService.take();
                boolean csvChanged = false;

                for (WatchEvent<?> event : key.pollEvents()) {
                    if (event.kind() == StandardWatchEventKinds.OVERFLOW) {
                        log.warn("CSV 파일 감시 이벤트가 유실되어 현재 폴더를 다시 확인합니다.");
                        csvChanged = true;
                        continue;
                    }

                    if (event.context() instanceof Path changedPath
                            && syncService.isCsvFile(changedPath)) {
                        csvChanged = true;
                    }
                }

                if (csvChanged) {
                    try {
                        synchronize(directory);
                    } catch (Exception exception) {
                        log.error(
                                "변경된 탈출맵 CSV 동기화에 실패했습니다. 기존 DB 값은 유지됩니다. directory={}",
                                directory,
                                exception
                        );
                    }
                }

                if (!key.reset()) {
                    log.error("CSV 감시 폴더에 더 이상 접근할 수 없습니다: {}", directory);
                    break;
                }
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
        } catch (ClosedWatchServiceException ignored) {
            // 애플리케이션 종료 과정에서 정상적으로 발생할 수 있다.
        }
    }

    private void synchronize(Path directory) throws Exception {
        byte[] currentHash = calculateDirectoryHash(directory);

        if (Arrays.equals(lastImportedHash, currentHash)) {
            return;
        }

        syncService.synchronizeDirectory(directory);
        mapCatalogProvider.invalidate();
        mapDetailCache.reloadOrInvalidate();
        lastImportedHash = currentHash;
    }

    private byte[] calculateDirectoryHash(Path directory) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");

        for (Path csvFile : syncService.listCsvFiles(directory)) {
            digest.update(csvFile.getFileName().toString().getBytes(StandardCharsets.UTF_8));
            digest.update((byte) 0);

            try (InputStream inputStream = Files.newInputStream(csvFile)) {
                byte[] buffer = new byte[8192];
                int read;

                while ((read = inputStream.read(buffer)) != -1) {
                    digest.update(buffer, 0, read);
                }
            }

            digest.update((byte) 0);
        }

        return digest.digest();
    }

    @PreDestroy
    public void stop() throws Exception {
        if (watcherExecutor != null) {
            watcherExecutor.shutdownNow();
        }

        if (watchService != null) {
            watchService.close();
        }
    }
}
