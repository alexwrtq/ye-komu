/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Explainable eligible helper directory; no fabricated district/time score.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.dto;

import java.util.List;
import ua.yekomu.model.Helper;

public record MatchResultDto(Helper helper, List<String> reasons) {
    public MatchResultDto {
        reasons = List.copyOf(reasons);
    }
}
