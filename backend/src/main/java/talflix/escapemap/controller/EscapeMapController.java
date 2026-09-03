package talflix.escapemap.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.dto.DetailMapInfoResponse;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.service.EscapeMapService;
import talflix.escapemap.service.MapDownloadService;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("api/escape-map")
@RequiredArgsConstructor
public class EscapeMapController {

    private final EscapeMapService escapeMapService;
    private final MapDownloadService mapDownloadService;

    //@GetMapping
    public List<DetailMapInfoResponse> infos() {
        return escapeMapService.getAllMapsInfo();
    }

    @GetMapping("/{uuid}")
    public DetailMapInfoResponse info(@PathVariable UUID uuid) {
        return escapeMapService.getMapInfo(uuid);
    }

    @GetMapping("/creator/{creator}")
    public List<SimpleMapInfo> getCreatorsMapSimpleInfo(@PathVariable String creator) {
        return escapeMapService.getCreatorsMapSimpleInfo(creator);
    }

    @GetMapping("/{uuid}/download")
    public ResponseEntity<MapDownloadResponse> download(@PathVariable UUID uuid) {

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(uuid);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }


}
