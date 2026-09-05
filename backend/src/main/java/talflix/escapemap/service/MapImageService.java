package talflix.escapemap.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.time.Duration;
import java.util.List;
import java.util.stream.IntStream;

@Service
public class MapImageService {

    private static final int IMAGE_COUNT = 6;
    private static final Duration DEFAULT_URL_DURATION = Duration.ofMinutes(60);

    private final S3Presigner s3Presigner;

    @Value("${talflix.storage.bucket}")
    private String bucket;

    @Value("${talflix.storage.download-presign-minute:60}")
    private long downloadPresignMinute;

    public MapImageService(S3Presigner s3Presigner) {
        this.s3Presigner = s3Presigner;
    }

    public List<String> createImageUrls(String code) {
        return IntStream.rangeClosed(1, IMAGE_COUNT)
                .mapToObj(index -> createPresignedUrl(
                        "images/%s/%s_%d.png".formatted(code, code, index)
                ))
                .toList();
    }

    public String createThumbnailUrl(String code) {
        return createPresignedUrl("images/%s/%s.png".formatted(code, code));
    }

    private String createPresignedUrl(String key) {
        Duration urlDuration = downloadPresignMinute > 0
                ? Duration.ofMinutes(downloadPresignMinute)
                : DEFAULT_URL_DURATION;

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .responseContentType("image/png")
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(urlDuration)
                .getObjectRequest(getObjectRequest)
                .build();

        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }
}
