package talflix.escapemap.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.dto.*;
import talflix.escapemap.service.EscapeMapService;
import talflix.escapemap.service.MapDownloadService;
import talflix.member.security.MemberPrincipal;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("api/escape-map")
@RequiredArgsConstructor
public class EscapeMapController {

    private final EscapeMapService escapeMapService;
    private final MapDownloadService mapDownloadService;

    @GetMapping("/{uuid}")
    public DetailMapInfoResponse info(@AuthenticationPrincipal MemberPrincipal principal,
                                      @PathVariable UUID uuid) {
        return escapeMapService.getMapInfo(principal.memberId(), uuid);
    }

    @GetMapping("/creator/{creator}")
    public List<SimpleMapInfo> getCreatorsMapSimpleInfo(@PathVariable String creator) {
        return escapeMapService.getCreatorsMapSimpleInfo(creator);
    }

    @GetMapping("/my")
    public MemberMapInfo getMembersMapSimpleInfo(@AuthenticationPrincipal MemberPrincipal principal) {
        return escapeMapService.getMembersMapSimpleInfo(principal.memberId());
    }

    @PostMapping("/{mapUuid}/download")
    public ResponseEntity<MapDownloadResponse> download(
            @AuthenticationPrincipal MemberPrincipal principal,
            @PathVariable UUID mapUuid
    ) {

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(
                principal.memberId(),
                mapUuid
        );

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @PutMapping("/{mapUuid}/like")
    public MapReactionResponse like(@AuthenticationPrincipal MemberPrincipal principal,
                                    @PathVariable UUID mapUuid) {
        return escapeMapService.like(principal.memberId(), mapUuid);
    }

    @DeleteMapping("/{mapUuid}/like")
    public MapReactionResponse unlike(@AuthenticationPrincipal MemberPrincipal principal,
                                      @PathVariable UUID mapUuid) {
        return escapeMapService.unlike(principal.memberId(), mapUuid);
    }

    @PutMapping("/{mapUuid}/zzim")
    public MapReactionResponse zzim(@AuthenticationPrincipal MemberPrincipal principal,
                                    @PathVariable UUID mapUuid) {
        return escapeMapService.zzim(principal.memberId(), mapUuid);
    }

    @DeleteMapping("/{mapUuid}/zzim")
    public MapReactionResponse removeZzim(@AuthenticationPrincipal MemberPrincipal principal,
                                         @PathVariable UUID mapUuid) {
        return escapeMapService.removeZzim(principal.memberId(), mapUuid);
    }


}
