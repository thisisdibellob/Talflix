package talflix.csvupload.domain;

import java.util.List;

public record EscapeMapValidationResult(
        EscapeMapSeed seed,
        List<String> errors
) {
    public static EscapeMapValidationResult valid(EscapeMapSeed seed) {
        return new EscapeMapValidationResult(seed, List.of());
    }

    public static EscapeMapValidationResult invalid(List<String> errors) {
        return new EscapeMapValidationResult(null, List.copyOf(errors));
    }

    public boolean isValid() {
        return seed != null && errors.isEmpty();
    }
}
