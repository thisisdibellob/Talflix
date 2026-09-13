package talflix.escapemap.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.net.URI;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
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

        lenient().when(s3Presigner.presignGetObject(
                        any(GetObjectPresignRequest.class)
                ))
                .thenReturn(presignedGetObjectRequest);
        lenient().when(presignedGetObjectRequest.url())
                .thenReturn(URI.create("https://example.com/image.png").toURL());
    }

    @Test
    void createsThumbnailUrlFromDedicatedThumbnailWhenItExists() {
        mapImageService.createThumbnailUrl("001001");

        ArgumentCaptor<HeadObjectRequest> headRequest =
                ArgumentCaptor.forClass(HeadObjectRequest.class);
        verify(s3Client).headObject(headRequest.capture());
        assertEquals("images/001001/001001.jpg", headRequest.getValue().key());
        assertEquals("images/001001/001001.jpg", presignedKey());
    }

    @Test
    void fallsBackToFirstDetailImageWhenThumbnailDoesNotExist() {
        doThrow(s3Exception(404))
                .when(s3Client)
                .headObject(any(HeadObjectRequest.class));

        mapImageService.createThumbnailUrl("001001");

        assertEquals("images/001001/001001_1.jpg", presignedKey());
    }

    @Test
    void doesNotTreatOtherS3ErrorsAsMissingThumbnail() {
        S3Exception forbidden = s3Exception(403);
        doThrow(forbidden)
                .when(s3Client)
                .headObject(any(HeadObjectRequest.class));

        S3Exception thrown = assertThrows(
                S3Exception.class,
                () -> mapImageService.createThumbnailUrl("001001")
        );

        assertEquals(forbidden, thrown);
    }

    private String presignedKey() {
        ArgumentCaptor<GetObjectPresignRequest> presignRequest =
                ArgumentCaptor.forClass(GetObjectPresignRequest.class);
        verify(s3Presigner).presignGetObject(presignRequest.capture());

        GetObjectRequest getObjectRequest = presignRequest
                .getValue()
                .getObjectRequest();
        return getObjectRequest.key();
    }

    private S3Exception s3Exception(int statusCode) {
        S3Exception exception = mock(S3Exception.class);
        when(exception.statusCode()).thenReturn(statusCode);
        return exception;
    }
}
