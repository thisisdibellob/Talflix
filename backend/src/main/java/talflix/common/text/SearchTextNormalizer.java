package talflix.common.text;

import java.util.Locale;

public final class SearchTextNormalizer {

    private SearchTextNormalizer() {
    }

    public static String normalize(String value) {
        if (value == null) {
            return "";
        }

        String lowerCase = value.toLowerCase(Locale.ROOT);
        StringBuilder normalized = new StringBuilder(lowerCase.length());

        lowerCase.codePoints()
                .filter(codePoint -> !Character.isWhitespace(codePoint))
                .filter(codePoint -> !Character.isSpaceChar(codePoint))
                .forEach(normalized::appendCodePoint);

        return normalized.toString();
    }
}
