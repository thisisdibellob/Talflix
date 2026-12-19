package talflix.escapemap.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.domain.type.ClientPlatform;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.*;
import talflix.escapemap.service.EscapeMapService;
import talflix.escapemap.service.MapCacheRefresher;
import talflix.escapemap.service.MapDetailService;
import talflix.escapemap.service.MapDownloadService;
import talflix.member.dto.MyPageRequest;
import talflix.member.security.MemberPrincipal;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("api/escape-map")
@RequiredArgsConstructor
public class EscapeMapController {

    private final EscapeMapService escapeMapService;
    private final MapDownloadService mapDownloadService;
    private final MapDetailService mapDetailService;
    private final MapCacheRefresher mapCacheRefresher;

    @GetMapping("/{uuid}")
    public DetailMapInfoResponse info(
            @AuthenticationPrincipal MemberPrincipal principal,
            @PathVariable UUID uuid,
            @RequestHeader(value = ClientPlatform.HEADER_NAME, required = false) String clientPlatform
    ) {
        return mapDetailService.getMapInfo(
                principal.memberId(),
                uuid,
                ClientPlatform.fromHeader(clientPlatform)
        );
    }

    @GetMapping("/creator/{creator}")
    public List<SimpleMapInfo> getCreatorsMapSimpleInfo(@PathVariable String creator) {
        return escapeMapService.getCreatorsMapSimpleInfo(creator);
    }

    @GetMapping("/quality/{qualityType}")
    public List<SimpleMapInfo> getQualityMapSimpleInfo(@PathVariable Quality qualityType) {
        return escapeMapService.getQualityMapSimpleInfo(qualityType);
    }

    @GetMapping("/difficulty/{difficultyType}")
    public List<SimpleMapInfo> getDifficultyMapSimpleInfo(@PathVariable Difficulty difficultyType) {
        return escapeMapService.getDifficultyMapSimpleInfo(difficultyType);
    }

    @GetMapping("/playtime/{playtimeType}")
    public List<SimpleMapInfo> getPlaytimeMapSimpleInfo(@PathVariable Playtime playtimeType) {
        return escapeMapService.getPlaytimeMapSimpleInfo(playtimeType);
    }

    @PostMapping("/my")
    public MemberMapInfo getMembersMapSimpleInfo(
            @AuthenticationPrincipal MemberPrincipal principal,
            @RequestBody MyPageRequest request
    ) {
        MemberMapInfo response = escapeMapService.getMembersMapSimpleInfo(principal.memberId(), request);
        mapCacheRefresher.refreshMember(principal.memberId());
        return response;
    }

    @PostMapping("/{mapId}/download")
    public ResponseEntity<MapDownloadResponse> download(
            @AuthenticationPrincipal MemberPrincipal principal,
            @PathVariable UUID mapId,
            @RequestHeader(value = ClientPlatform.HEADER_NAME, required = false) String clientPlatform
    ) {

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(
                principal.memberId(),
                mapId,
                ClientPlatform.fromHeader(clientPlatform)
        );
        mapCacheRefresher.refreshMap(mapId);

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(response);
    }

    @PutMapping("/{mapId}/like")
    public MapReactionResponse like(@AuthenticationPrincipal MemberPrincipal principal,
                                    @PathVariable UUID mapId) {
        MapReactionResponse response = escapeMapService.like(principal.memberId(), mapId);
        mapCacheRefresher.refreshReaction(principal.memberId(), mapId);
        return response;
    }

    @DeleteMapping("/{mapId}/like")
    public MapReactionResponse unlike(@AuthenticationPrincipal MemberPrincipal principal,
                                      @PathVariable UUID mapId) {
        MapReactionResponse response = escapeMapService.unlike(principal.memberId(), mapId);
        mapCacheRefresher.refreshReaction(principal.memberId(), mapId);
        return response;
    }

    @PutMapping("/{mapId}/zzim")
    public MapReactionResponse zzim(@AuthenticationPrincipal MemberPrincipal principal,
                                    @PathVariable UUID mapId) {
        MapReactionResponse response = escapeMapService.zzim(principal.memberId(), mapId);
        mapCacheRefresher.refreshReaction(principal.memberId(), mapId);
        return response;
    }

    @DeleteMapping("/{mapId}/zzim")
    public MapReactionResponse removeZzim(@AuthenticationPrincipal MemberPrincipal principal,
                                         @PathVariable UUID mapId) {
        MapReactionResponse response = escapeMapService.removeZzim(principal.memberId(), mapId);
        mapCacheRefresher.refreshReaction(principal.memberId(), mapId);
        return response;
    }

    @PutMapping("/{mapId}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(@AuthenticationPrincipal MemberPrincipal principal,
                        @PathVariable UUID mapId) {
        escapeMapService.dismiss(principal.memberId(), mapId);
    }

    @DeleteMapping("/{mapId}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeDismiss(@AuthenticationPrincipal MemberPrincipal principal,
                              @PathVariable UUID mapId) {
        escapeMapService.removeDismiss(principal.memberId(), mapId);
    }


}
