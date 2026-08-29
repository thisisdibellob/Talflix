package talflix.member.service;

import talflix.member.dto.AuthResponse;

sealed interface RefreshOutcome {

    record Success(AuthResponse response) implements RefreshOutcome {
    }

    record Invalid() implements RefreshOutcome {
    }

    record ReuseDetected() implements RefreshOutcome {
    }
}
