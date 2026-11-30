package talflix.activity.repository;

/** 기간 안에 맵에 활동한 회원 수. */
public record MapActivityCount(Long mapId, long memberCount) {
}
