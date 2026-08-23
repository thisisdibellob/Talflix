package talflix.s3.dto;

public record PresignDownloadResponse(
        String key,
        String downloadUrl
) {
}

