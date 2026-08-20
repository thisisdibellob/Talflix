package talflix.s3.dto;

public record PresignUploadRequest(
        String fileName,
        String contentType,
        String category
) {
}

