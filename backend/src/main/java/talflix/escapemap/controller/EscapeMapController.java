package talflix.escapemap.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.dto.DetailMapInfoResponse;
import talflix.escapemap.service.EscapeMapService;
import talflix.escapemap.service.MapDownloadService;

import java.util.List;

@RestController
@RequestMapping("api/escape-map")
@RequiredArgsConstructor
public class EscapeMapController {

    private final EscapeMapService escapeMapService;
    private final MapDownloadService mapDownloadService;

    @GetMapping
    public List<DetailMapInfoResponse> infos() {
        return escapeMapService.getAllMapsInfo();
    }

    @GetMapping("/{code}")
    public DetailMapInfoResponse info(@PathVariable String code) {
        return escapeMapService.getMapInfo(code);
    }

    @GetMapping("/{code}/download")
    public ResponseEntity<MapDownloadResponse> download(@PathVariable String code) {

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(code);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }


}
