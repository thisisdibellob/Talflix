package talflix.escapemapsync.domain;

import java.util.List;

public record EscapeMapValidationResult(
        EscapeMapSeed seed,
        List<String> errors,
        String unavailableCode
) {
    public static EscapeMapValidationResult valid(EscapeMapSeed seed) {
        return new EscapeMapValidationResult(seed, List.of(), null);
    }

    public static EscapeMapValidationResult invalid(List<String> errors) {
        return new EscapeMapValidationResult(null, List.copyOf(errors), null);
    }

    public static EscapeMapValidationResult unavailable(String code) {
        return new EscapeMapValidationResult(null, List.of("이용불가로 제외됨"), code);
    }

    public boolean isValid() {
        return seed != null && errors.isEmpty();
    }

    public boolean isUnavailable() {
        return unavailableCode != null;
    }
}
