package talflix.search.domain;

public record SimpleCreatorInfo(
        String creator,
        String thumbnailUrl
) {

    public static SimpleCreatorInfo from(String creator, String thumbnailUrl) {
        return new SimpleCreatorInfo(
                creator,
                thumbnailUrl
        );
    }
}
