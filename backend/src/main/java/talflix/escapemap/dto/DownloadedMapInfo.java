package talflix.escapemap.dto;

import java.util.UUID;

// thumbnailUrl is null when the thumbnail cannot be created; the map itself must stay in the list.
public record DownloadedMapInfo(
        UUID uuid,
        String title,
        String thumbnailUrl
) {

}
