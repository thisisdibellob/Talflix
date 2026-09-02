package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.exception.EscapeMapNotFoundException;
import talflix.escapemap.repository.EscapeMapRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MapDownloadService {

    private static final Duration URL_DURATION = Duration.ofMinutes(5);

    private final EscapeMapRepository escapeMapRepository;
    private final S3Presigner s3Presigner;

    @Value("${talflix.storage.bucket}")
    private String bucket;

    public MapDownloadResponse createDownloadUrl(UUID uuid) {
        EscapeMap escapeMap = escapeMapRepository.findByUuid(uuid)
                .orElseThrow(() ->
                        new EscapeMapNotFoundException(uuid.toString())
                );

        String objectKey =
                "escape-maps/" + escapeMap.getCode() + ".mcworld";

        String fileName =
                escapeMap.getCode() + ".mcworld";

        GetObjectRequest getObjectRequest =
                GetObjectRequest.builder()
                        .bucket(bucket)
                        .key(objectKey)
                        .responseContentDisposition(
                                "attachment; filename=\"" + fileName + "\""
                        )
                        .build();

        GetObjectPresignRequest presignRequest =
                GetObjectPresignRequest.builder()
                        .signatureDuration(URL_DURATION)
                        .getObjectRequest(getObjectRequest)
                        .build();

        PresignedGetObjectRequest presigned =
                s3Presigner.presignGetObject(presignRequest);

        return new MapDownloadResponse(
                fileName,
                presigned.url().toString(),
                Instant.now().plus(URL_DURATION)
        );
    }
}
