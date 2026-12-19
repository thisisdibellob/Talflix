package talflix.escapemap.domain.type;

public enum Licence {
    FREE,
    ALLOWED, // 개인적 허가
    PERMITTED, // 문서상 허용
    NONEXISTENCE, // 출처가 삭제된 문서
    BLANK, // 아무런 설명 없음
    NOT_FILE,  // 파일 공유는 안 되지만 링크 공유는 가능
    NOT_ADS, // 공유 가능하지만 상업적 이용 금지
    NOT_PERMITTED, // 문서상 거부 의사
    RIGHT_RESERVED; // 권리 표시됨

    public boolean isDownloadable(ClientPlatform platform) {
        if (platform == ClientPlatform.IOS) {
            return this == FREE || this == ALLOWED || this == PERMITTED;
        }
        return true;
    }
}
