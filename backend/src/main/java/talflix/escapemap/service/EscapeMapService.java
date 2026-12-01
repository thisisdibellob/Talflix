package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.activity.service.MapActivityService;
import talflix.activity.service.MapViewDispatcher;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.DetailMapInfoResponse;
import talflix.escapemap.dto.DownloadedMapInfo;
import talflix.escapemap.dto.MemberMapInfo;
import talflix.escapemap.dto.MapReactionResponse;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.exception.EscapeMapNotFoundException;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.member.domain.Member;
import talflix.member.dto.MyPageRequest;
import talflix.member.repository.MemberRepository;

import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EscapeMapService {

    private final EscapeMapRepository escapeMapRepository;
    private final RecommendService recommendService;
    private final MapImageService mapImageService;
    private final SimpleMapInfoMapper simpleMapInfoMapper;
    private final MemberRepository memberRepository;
    private final MapActivityService mapActivityService;
    private final MapViewDispatcher mapViewDispatcher;

    public DetailMapInfoResponse getMapInfo(UUID memberId, UUID mapId) {
        EscapeMap findMap = escapeMapRepository.findByUuid(mapId)
                .orElseThrow(() ->
                        new EscapeMapNotFoundException(mapId.toString())
                );

        Member member = getMember(memberId);
        boolean isLike = member.getLikeMaps().contains(findMap.getCode());
        boolean isFavorite = member.getZzimMaps().contains(findMap.getCode());

        List<SimpleMapInfo> recommendMaps = recommendService.getRecommendMaps(findMap);
        List<String> imageUrls = mapImageService.createImageUrls(findMap.getCode());
        long downloadCount = mapActivityService.countDownloads(findMap.getId());

        DetailMapInfoResponse response = DetailMapInfoResponse.create(
                findMap,
                recommendMaps,
                imageUrls,
                isLike,
                isFavorite,
                downloadCount
        );

        // 응답을 만든 조회만 기록 (비동기로)
        mapViewDispatcher.dispatch(member.getId(), findMap.getId(), Instant.now());

        return response;
    }

    public List<SimpleMapInfo> getCreatorsMapSimpleInfo(String creator) {
        return escapeMapRepository.findByCreator(creator)
                .stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }

    public MemberMapInfo getMembersMapSimpleInfo(UUID memberId, MyPageRequest request) {
        Member member = getMember(memberId);

        List<SimpleMapInfo> likeMaps = getMapsInOrder(member.getLikeMaps());
        List<SimpleMapInfo> zzimMaps = getMapsInOrder(member.getZzimMaps());

        int maxStorageCount = member.getMaxStorageCount() == null ? 10 : member.getMaxStorageCount();
        List<UUID> uuids = request == null || request.uuids() == null
                ? List.of()
                : request.uuids().stream()
                        .filter(Objects::nonNull)
                        .map(this::parseUuid)
                        .flatMap(Optional::stream)
                        .distinct()
                        .limit(maxStorageCount)
                        .toList();

        List<DownloadedMapInfo> downloadedMaps = escapeMapRepository.findAllByUuidIn(uuids)
                .stream()
                .map(map -> new DownloadedMapInfo(
                        map.getUuid(),
                        map.getTitle(),
                        simpleMapInfoMapper.from(map)
                                .map(SimpleMapInfo::thumbnailUrl)
                                .orElse(null)
                ))
                .toList();

        return new MemberMapInfo(likeMaps, zzimMaps, downloadedMaps, maxStorageCount);
    }

    // 기기 파일명에서 온 값이라 UUID가 아닐 수 있다. 하나 때문에 요청 전체가 실패하지 않게 제외한다.
    private Optional<UUID> parseUuid(String value) {
        try {
            return Optional.of(UUID.fromString(value));
        } catch (IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    private List<SimpleMapInfo> getMapsInOrder(List<String> mapCodes) {
        if (mapCodes.isEmpty()) {
            return List.of();
        }

        Map<String, EscapeMap> mapByCode = escapeMapRepository.findAllByCodeIn(mapCodes)
                .stream()
                .collect(Collectors.toMap(
                        EscapeMap::getCode,
                        Function.identity()
                ));

        return mapCodes.stream()
                .map(mapByCode::get)
                .filter(Objects::nonNull)
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }

    @Transactional
    public MapReactionResponse like(UUID memberId, UUID mapId) {
        Member member = getMemberForUpdate(memberId);
        EscapeMap escapeMap = getEscapeMapForUpdate(mapId);

        if (member.addLike(escapeMap.getCode())) {
            escapeMap.increaseLikeCount();
        }
        mapActivityService.recordLike(member.getId(), escapeMap.getId());

        return new MapReactionResponse(true, escapeMap.getLikeCount());
    }

    @Transactional
    public MapReactionResponse unlike(UUID memberId, UUID mapId) {
        Member member = getMemberForUpdate(memberId);
        EscapeMap escapeMap = getEscapeMapForUpdate(mapId);

        if (member.removeLike(escapeMap.getCode())) {
            escapeMap.decreaseLikeCount();
        }
        mapActivityService.removeLike(member.getId(), escapeMap.getId());

        return new MapReactionResponse(false, escapeMap.getLikeCount());
    }

    @Transactional
    public MapReactionResponse zzim(UUID memberId, UUID mapId) {
        Member member = getMemberForUpdate(memberId);
        EscapeMap escapeMap = getEscapeMapForUpdate(mapId);

        if (member.addZzim(escapeMap.getCode())) {
            escapeMap.increaseFavoriteCount();
        }
        mapActivityService.recordZzim(member.getId(), escapeMap.getId());

        return new MapReactionResponse(true, escapeMap.getFavoriteCount());
    }

    @Transactional
    public MapReactionResponse removeZzim(UUID memberId, UUID mapId) {
        Member member = getMemberForUpdate(memberId);
        EscapeMap escapeMap = getEscapeMapForUpdate(mapId);

        if (member.removeZzim(escapeMap.getCode())) {
            escapeMap.decreaseFavoriteCount();
        }
        mapActivityService.removeZzim(member.getId(), escapeMap.getId());

        return new MapReactionResponse(false, escapeMap.getFavoriteCount());
    }

    /** 맵을 "관심없음"으로 표시한다. 추천에서 제외된다. */
    @Transactional
    public void dismiss(UUID memberId, UUID mapId) {
        Member member = getMemberForUpdate(memberId);
        mapActivityService.recordDismiss(member.getId(), getEscapeMapId(mapId));
    }

    @Transactional
    public void removeDismiss(UUID memberId, UUID mapId) {
        Member member = getMemberForUpdate(memberId);
        mapActivityService.removeDismiss(member.getId(), getEscapeMapId(mapId));
    }

    private Long getEscapeMapId(UUID mapId) {
        return escapeMapRepository.findByUuid(mapId)
                .map(EscapeMap::getId)
                .orElseThrow(() -> new EscapeMapNotFoundException(mapId.toString()));
    }

    private EscapeMap getEscapeMapForUpdate(UUID mapId) {
        EscapeMap escapeMap = escapeMapRepository.findByUuidForUpdate(mapId)
                .orElseThrow(() ->
                        new EscapeMapNotFoundException(mapId.toString())
                );
        return escapeMap;
    }

    private Member getMemberForUpdate(UUID memberId) {
        return memberRepository.findByIdForUpdate(memberId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "로그인이 필요합니다."
                ));
    }

    private Member getMember(UUID memberId) {
        return memberRepository.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "로그인이 필요합니다."
                ));
    }


    public List<SimpleMapInfo> getQualityMapSimpleInfo(Quality quality) {
        return escapeMapRepository.findByQuality(quality)
                .stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }

    public List<SimpleMapInfo> getDifficultyMapSimpleInfo(Difficulty difficulty) {
        return escapeMapRepository.findByDifficulty(difficulty)
                .stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }

    public List<SimpleMapInfo> getPlaytimeMapSimpleInfo(Playtime playtime) {
        return escapeMapRepository.findByPlaytime(playtime)
                .stream()
                .map(simpleMapInfoMapper::from)
                .flatMap(Optional::stream)
                .toList();
    }
}
