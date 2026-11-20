package talflix.escapemap.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.time.Duration;
import java.util.List;
import java.util.stream.IntStream;

@Slf4j
@Service
public class MapImageService {

    private static final int IMAGE_COUNT = 6;
    private static final Duration DEFAULT_URL_DURATION = Duration.ofMinutes(60);

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;

    @Value("${talflix.storage.bucket}")
    private String bucket;

    @Value("${talflix.storage.download-presign-minute:60}")
    private long downloadPresignMinute;

    public MapImageService(S3Client s3Client, S3Presigner s3Presigner) {
        this.s3Client = s3Client;
        this.s3Presigner = s3Presigner;
    }

    public List<String> createImageUrls(String code) {
        return IntStream.rangeClosed(1, IMAGE_COUNT)
                .mapToObj(index -> createPresignedUrl(
                        "images/%s/%s_%d.png".formatted(code, code, index),
                        "image/png"
                ))
                .toList();
    }

    public String resolveThumbnailKey(String code) {
        String key = "images/%s/%s.jpg".formatted(code, code);

        if (objectExists(key)) {
            return key;
        }

        return "images/%s/%s_1.png".formatted(code, code);
    }

    public String createThumbnailUrlWithCode(String code) {
        String thumbnailKey = "images/%s/%s.jpg".formatted(code, code);

        if (!objectExists(thumbnailKey)) {
            thumbnailKey = "images/%s/%s_1.png".formatted(code, code);
        }

        return createThumbnailUrlWithKey(thumbnailKey);
    }

    public String createThumbnailUrlWithKey(String key) {
        String contentType = key.endsWith(".jpg")
                ? "image/jpeg"
                : "image/png";

        return createPresignedUrl(key, contentType);
    }

    public String createCreatorImageUrl(String creator) {
        return null;
    }

    private boolean objectExists(String key) {
        HeadObjectRequest request = HeadObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .build();

        try {
            s3Client.headObject(request);
            return true;
        } catch (SdkException exception) {
            log.warn("S3 객체 존재 확인 실패, fallback 처리함: key={}", key, exception);
            return false;
        }
    }

    private String createPresignedUrl(String key, String contentType) {
        Duration urlDuration = downloadPresignMinute > 0
                ? Duration.ofMinutes(downloadPresignMinute)
                : DEFAULT_URL_DURATION;

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .responseContentType(contentType)
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(urlDuration)
                .getObjectRequest(getObjectRequest)
                .build();

        return s3Presigner.presignGetObject(presignRequest).url().toString();
    }
}
