package talflix.activity.repository;

/** 맵을 다운로드한 회원 수와, 그중 좋아요를 누른 회원 수. */
public record MapLikeRateCount(Long mapId, long downloaders, long likers) {
}
