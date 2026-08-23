package talflix.s3.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import talflix.s3.dto.PresignDownloadRequest;
import talflix.s3.dto.PresignDownloadResponse;
import talflix.s3.dto.PresignUploadRequest;
import talflix.s3.dto.PresignUploadResponse;
import talflix.s3.service.S3PresignService;

@RestController
@RequestMapping("/api/s3")
@RequiredArgsConstructor
public class S3FileController {

    private final S3PresignService s3PresignService;

    //@PostMapping("/presign-upload")
    public PresignUploadResponse presignUpload(@RequestBody PresignUploadRequest request) {
        return s3PresignService.createUploadUrl(request);
    }

    //@PostMapping("/presign-download")
    public PresignDownloadResponse presignDownload(@RequestBody PresignDownloadRequest request) {
        return s3PresignService.createDownloadUrl(request);
    }

    //@ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleBadRequest(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(e.getMessage());
    }
}
