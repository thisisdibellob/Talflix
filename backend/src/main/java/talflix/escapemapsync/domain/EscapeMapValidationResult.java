package talflix.escapemapsync.domain;

import java.util.List;

// unavailable: 이용불가로 표시된 행인지. 코드가 비어 있어도 이용불가 행으로 분류한다(unavailableCode는 null)
public record EscapeMapValidationResult(
        EscapeMapSeed seed,
        List<String> errors,
        boolean unavailable,
        String unavailableCode
) {
    public static EscapeMapValidationResult valid(EscapeMapSeed seed) {
        return new EscapeMapValidationResult(seed, List.of(), false, null);
    }

    public static EscapeMapValidationResult invalid(List<String> errors) {
        return new EscapeMapValidationResult(null, List.copyOf(errors), false, null);
    }

    public static EscapeMapValidationResult unavailable(String code) {
        return new EscapeMapValidationResult(null, List.of("이용불가로 제외됨"), true, code);
    }

    public boolean isValid() {
        return seed != null && errors.isEmpty();
    }

    public boolean isUnavailable() {
        return unavailable;
    }
}
