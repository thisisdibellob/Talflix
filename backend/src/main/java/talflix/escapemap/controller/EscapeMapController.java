package talflix.escapemap.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.service.MapDownloadService;

@RestController
@RequestMapping("api/escape-map")
@RequiredArgsConstructor
public class EscapeMapController {

    private final MapDownloadService mapDownloadService;

    @GetMapping("/{code}/download")
    public ResponseEntity<MapDownloadResponse> download(@PathVariable String code) {

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(code);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }


}
