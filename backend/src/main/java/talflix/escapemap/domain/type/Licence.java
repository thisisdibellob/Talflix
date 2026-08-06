package talflix.escapemap.domain.type;

public enum Licence {
    FREE,
    PERMITTED, // 문서상 허용
    ALLOWED, // 개인적 허가
    NONEXISTENCE, // 출처가 삭제된 문서
    BLANK, // 아무런 설명 없음
    NOT_ADS, // 공유 가능하지만 상업적 이용 금지
    NOT_PERMITTED, // 문서상 거부 의사
    RIGHT_RESERVED, // 권리 표시됨
}
