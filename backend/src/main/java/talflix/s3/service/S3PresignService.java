package talflix.s3.service;

import java.time.Duration;
import java.time.LocalDate;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PutObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedPutObjectRequest;
import talflix.s3.dto.PresignDownloadRequest;
import talflix.s3.dto.PresignDownloadResponse;
import talflix.s3.dto.PresignUploadRequest;
import talflix.s3.dto.PresignUploadResponse;

@Service
public class S3PresignService {

    private static final Duration DEFAULT_UPLOAD_MINUTE = Duration.ofMinutes(15);
    private static final Duration DEFAULT_DOWNLOAD_MINUTE = Duration.ofMinutes(60);
    private static final String DEFAULT_CATEGORY = "files";

    private final S3Presigner s3Presigner;

    @Value("${talflix.storage.bucket}")
    private String bucket;

    @Value("${talflix.storage.upload-presign-minute:15}")
    private long uploadPresignMinute;

    @Value("${talflix.storage.download-presign-minute:60}")
    private long downloadPresignMinute;

    public S3PresignService(S3Presigner s3Presigner) {
        this.s3Presigner = s3Presigner;
    }

    public PresignUploadResponse createUploadUrl(PresignUploadRequest request) {
        validateUploadRequest(request);

        String category = normalizeCategory(request.category());
        String safeFileName = sanitizeFileName(request.fileName());
        String key = category + "/" + LocalDate.now() + "/" + UUID.randomUUID() + "-" + safeFileName;

        PutObjectRequest putObjectRequest = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(request.contentType())
                .build();

        Duration uploadDuration = Duration.ofMinutes(
                uploadPresignMinute > 0 ? uploadPresignMinute : DEFAULT_UPLOAD_MINUTE.toMinutes()
        );

        PutObjectPresignRequest presignRequest = PutObjectPresignRequest.builder()
                .signatureDuration(uploadDuration)
                .putObjectRequest(putObjectRequest)
                .build();

        PresignedPutObjectRequest presignedPutObject = s3Presigner.presignPutObject(presignRequest);

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .build();

        Duration downloadDuration = Duration.ofMinutes(
                downloadPresignMinute > 0 ? downloadPresignMinute : DEFAULT_DOWNLOAD_MINUTE.toMinutes()
        );

        GetObjectPresignRequest downloadPresignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(downloadDuration)
                .getObjectRequest(getObjectRequest)
                .build();

        PresignedGetObjectRequest presignedGetObject = s3Presigner.presignGetObject(downloadPresignRequest);

        return new PresignUploadResponse(key, presignedPutObject.url().toString(), presignedGetObject.url().toString());
    }

    public PresignDownloadResponse createDownloadUrl(PresignDownloadRequest request) {
        validateDownloadRequest(request);

        Duration downloadDuration = Duration.ofMinutes(
                downloadPresignMinute > 0 ? downloadPresignMinute : DEFAULT_DOWNLOAD_MINUTE.toMinutes()
        );

        GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                .bucket(bucket)
                .key(request.key())
                .build();

        GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                .signatureDuration(downloadDuration)
                .getObjectRequest(getObjectRequest)
                .build();

        PresignedGetObjectRequest presignedGetObject = s3Presigner.presignGetObject(presignRequest);

        return new PresignDownloadResponse(request.key(), presignedGetObject.url().toString());
    }

    private void validateUploadRequest(PresignUploadRequest request) {
        if (request == null
                || request.fileName() == null
                || request.fileName().isBlank()
                || request.contentType() == null
                || request.contentType().isBlank()) {
            throw new IllegalArgumentException("fileName/contentType is required");
        }
    }

    private void validateDownloadRequest(PresignDownloadRequest request) {
        if (request == null || request.key() == null || request.key().isBlank()) {
            throw new IllegalArgumentException("key is required");
        }
    }

    private String normalizeCategory(String category) {
        if (category == null || category.isBlank()) {
            return DEFAULT_CATEGORY;
        }
        return category.replaceAll("[^a-zA-Z0-9._-]", "_").replaceAll("/+", "/").replaceAll("^/|/$", "");
    }

    private String sanitizeFileName(String fileName) {
        return fileName
                .replaceAll("\\s+", "_")
                .replaceAll("[^a-zA-Z0-9._-]", "_")
                .replaceAll("^_+|_+$", "")
                .toLowerCase();
    }
}

