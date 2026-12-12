/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Define the imported application contract.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.dto;

import java.util.List;
import java.util.ArrayList;
import java.util.Collections;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReviewInputDto(
        @NotNull @Min(1) @Max(5) Integer rating,
        @NotNull @Size(max = 3) List<@NotBlank @Size(max = 50) String> tags,
        @NotNull @Size(max = 500) String comment) {
    public ReviewInputDto {
        if (tags != null) {
            tags = Collections.unmodifiableList(new ArrayList<>(tags));
        }
    }
}
