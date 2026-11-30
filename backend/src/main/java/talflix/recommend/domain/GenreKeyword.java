package talflix.recommend.domain;

import talflix.escapemap.domain.type.Genre;

import java.util.Map;
import java.util.Optional;

/** 검색어를 장르로 바꾸는 사전. "공포", "점프맵", "퍼즐 탈출맵"처럼 장르만 적은 검색어를 찾는다. */
final class GenreKeyword {

    private static final Map<String, Genre> GENRES = Map.ofEntries(
            Map.entry("점프", Genre.JUMP),
            Map.entry("jump", Genre.JUMP),
            Map.entry("파쿠르", Genre.JUMP),
            Map.entry("미로", Genre.MAZE),
            Map.entry("maze", Genre.MAZE),
            Map.entry("플랫포머", Genre.PLATFORMER),
            Map.entry("플래포머", Genre.PLATFORMER),
            Map.entry("platformer", Genre.PLATFORMER),
            Map.entry("스토리", Genre.STORY),
            Map.entry("story", Genre.STORY),
            Map.entry("퍼즐", Genre.PUZZLE),
            Map.entry("puzzle", Genre.PUZZLE),
            Map.entry("액션", Genre.ACTION),
            Map.entry("action", Genre.ACTION),
            Map.entry("모험", Genre.ADVENTURE),
            Map.entry("어드벤쳐", Genre.ADVENTURE),
            Map.entry("어드벤처", Genre.ADVENTURE),
            Map.entry("adventure", Genre.ADVENTURE),
            Map.entry("드로퍼", Genre.DROPPER),
            Map.entry("dropper", Genre.DROPPER),
            Map.entry("생존", Genre.SURVIVAL),
            Map.entry("서바이벌", Genre.SURVIVAL),
            Map.entry("survival", Genre.SURVIVAL),
            Map.entry("공포", Genre.HORROR),
            Map.entry("호러", Genre.HORROR),
            Map.entry("horror", Genre.HORROR),
            Map.entry("멀티", Genre.MULTI),
            Map.entry("협동", Genre.MULTI),
            Map.entry("multi", Genre.MULTI),
            Map.entry("오픈월드", Genre.OPENWORLD),
            Map.entry("openworld", Genre.OPENWORLD)
    );

    private GenreKeyword() {
    }

    static Optional<Genre> find(String normalizedKeyword) {
        for (String suffix : new String[]{"", "탈출맵", "맵", "map"}) {
            if (normalizedKeyword.endsWith(suffix)) {
                Genre genre = GENRES.get(normalizedKeyword.substring(
                        0, normalizedKeyword.length() - suffix.length()));
                if (genre != null) {
                    return Optional.of(genre);
                }
            }
        }
        return Optional.empty();
    }
}
