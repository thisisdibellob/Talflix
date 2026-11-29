package talflix.escapemap.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.*;
import talflix.escapemap.service.EscapeMapService;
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

    @GetMapping("/{uuid}")
    public DetailMapInfoResponse info(@AuthenticationPrincipal MemberPrincipal principal,
                                      @PathVariable UUID uuid) {
        return escapeMapService.getMapInfo(principal.memberId(), uuid);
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
        return escapeMapService.getMembersMapSimpleInfo(principal.memberId(), request);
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

    @PutMapping("/{mapUuid}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(@AuthenticationPrincipal MemberPrincipal principal,
                        @PathVariable UUID mapUuid) {
        escapeMapService.dismiss(principal.memberId(), mapUuid);
    }

    @DeleteMapping("/{mapUuid}/dismiss")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeDismiss(@AuthenticationPrincipal MemberPrincipal principal,
                              @PathVariable UUID mapUuid) {
        escapeMapService.removeDismiss(principal.memberId(), mapUuid);
    }


}
