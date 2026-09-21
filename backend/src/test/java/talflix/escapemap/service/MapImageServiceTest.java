package talflix.escapemap.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.core.exception.SdkClientException;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.net.URI;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MapImageServiceTest {

    @Mock
    S3Client s3Client;

    @Mock
    S3Presigner s3Presigner;

    @Mock
    PresignedGetObjectRequest presignedGetObjectRequest;

    MapImageService mapImageService;

    @BeforeEach
    void setUp() throws Exception {
        mapImageService = new MapImageService(s3Client, s3Presigner);
        ReflectionTestUtils.setField(mapImageService, "bucket", "test-bucket");
        ReflectionTestUtils.setField(mapImageService, "downloadPresignMinute", 60L);

        when(s3Presigner.presignGetObject(
                        any(GetObjectPresignRequest.class)
                ))
                .thenReturn(presignedGetObjectRequest);
        when(presignedGetObjectRequest.url())
                .thenReturn(URI.create("https://example.com/image.png").toURL());
    }

    @Test
    void createsThumbnailUrlFromDedicatedThumbnailWhenItExists() {
        mapImageService.createThumbnailUrlWithCode("001001");

        ArgumentCaptor<HeadObjectRequest> headRequest =
                ArgumentCaptor.forClass(HeadObjectRequest.class);
        verify(s3Client).headObject(headRequest.capture());
        assertEquals("images/001001/001001.jpg", headRequest.getValue().key());
        assertPresignedImage("images/001001/001001.jpg", "image/jpeg");
    }

    @Test
    void fallsBackToFirstDetailImageWhenThumbnailDoesNotExist() {
        doThrow(s3Exception(404))
                .when(s3Client)
                .headObject(any(HeadObjectRequest.class));

        mapImageService.createThumbnailUrlWithCode("001001");

        assertPresignedImage("images/001001/001001_1.png", "image/png");
    }

    @Test
    void fallsBackToFirstDetailImageWhenS3AccessIsForbidden() {
        doThrow(s3Exception(403))
                .when(s3Client)
                .headObject(any(HeadObjectRequest.class));

        mapImageService.createThumbnailUrlWithCode("001001");

        assertPresignedImage("images/001001/001001_1.png", "image/png");
    }

    @Test
    void fallsBackToFirstDetailImageWhenS3ClientFails() {
        doThrow(SdkClientException.create("Unable to reach S3"))
                .when(s3Client)
                .headObject(any(HeadObjectRequest.class));

        mapImageService.createThumbnailUrlWithCode("001001");

        assertPresignedImage("images/001001/001001_1.png", "image/png");
    }

    private void assertPresignedImage(String expectedKey, String expectedContentType) {
        ArgumentCaptor<GetObjectPresignRequest> presignRequest =
                ArgumentCaptor.forClass(GetObjectPresignRequest.class);
        verify(s3Presigner).presignGetObject(presignRequest.capture());

        GetObjectRequest getObjectRequest = presignRequest
                .getValue()
                .getObjectRequest();
        assertEquals(expectedKey, getObjectRequest.key());
        assertEquals(expectedContentType, getObjectRequest.responseContentType());
    }

    private S3Exception s3Exception(int statusCode) {
        return (S3Exception) S3Exception.builder().statusCode(statusCode).build();
    }
}
