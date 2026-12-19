package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import talflix.activity.service.MapActivityService;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.ClientPlatform;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.exception.DailyDownloadLimitExceededException;
import talflix.escapemap.exception.EscapeMapNotFoundException;
import talflix.escapemap.exception.MapDownloadNotAllowedException;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.member.domain.Member;
import talflix.member.repository.MemberRepository;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MapDownloadService {

    private static final Duration URL_DURATION = Duration.ofMinutes(5);
    private static final ZoneId DOWNLOAD_ZONE = ZoneId.of("Asia/Seoul");

    private final EscapeMapRepository escapeMapRepository;
    private final MemberRepository memberRepository;
    private final S3Presigner s3Presigner;
    private final MapActivityService mapActivityService;

    @Value("${talflix.storage.bucket}")
    private String bucket;

    @Transactional
    public MapDownloadResponse createDownloadUrl(UUID memberId, UUID mapId) {
        return createDownloadUrl(memberId, mapId, ClientPlatform.ANDROID);
    }

    @Transactional
    public MapDownloadResponse createDownloadUrl(UUID memberId, UUID mapId, ClientPlatform platform) {
        Member member = memberRepository.findByIdForUpdate(memberId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "로그인이 필요합니다."
                ));

        EscapeMap escapeMap = escapeMapRepository.findByUuid(mapId)
                .orElseThrow(() ->
                        new EscapeMapNotFoundException(mapId.toString())
                );

        // 다운로드가 거부된 요청은 일일 한도를 차감하지 않는다.
        if (!escapeMap.isDownloadable(platform)) {
            throw new MapDownloadNotAllowedException();
        }

        LocalDate today = LocalDate.now(DOWNLOAD_ZONE);
        if (!member.tryConsumeDownload(today)) {
            throw new DailyDownloadLimitExceededException(member.getMaxDownloadCount());
        }

        String objectKey =
                "escape-maps/" + escapeMap.getCode() + ".mcworld";

        // 앱이 기기 파일명으로 맵을 식별하므로 code 대신 uuid를 사용한다.
        String fileName =
                escapeMap.getUuid() + ".mcworld";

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

        member.addDownloadMap(escapeMap.getCode());
        mapActivityService.recordDownload(member.getId(), escapeMap.getId());

        Instant expiresAt = Instant.now().plus(URL_DURATION);
        Instant resetAt = today.plusDays(1)
                .atStartOfDay(DOWNLOAD_ZONE)
                .toInstant();

        return new MapDownloadResponse(
                fileName,
                presigned.url().toString(),
                expiresAt,
                member.getMaxDownloadCount(),
                member.getRemainingDownloadCount(today),
                resetAt
        );
    }
}
