package talflix.s3.dto;

public record PresignUploadResponse(
        String key,
        String uploadUrl,
        String downloadUrl
) {
}

