package talflix.escapemap.dto;

import java.time.Instant;

public record MapDownloadResponse(
        String fileName,
        String downloadUrl,
        Instant expiresAt,
        int dailyLimit,
        int remainingDownloads,
        Instant resetAt
) {
}
