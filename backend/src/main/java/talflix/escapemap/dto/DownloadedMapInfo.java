package talflix.escapemap.dto;

// thumbnailUrl is null when the thumbnail cannot be created; the map itself must stay in the list.
public record DownloadedMapInfo(
        String code,
        String title,
        String thumbnailUrl
) {

}
