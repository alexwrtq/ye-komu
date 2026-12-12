/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Accept form fields only; orderer identity and timestamps are server-owned.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import ua.yekomu.model.HelpCategory;

public record CreateOrderDto(
        @NotNull HelpCategory category,
        @NotBlank @Size(min = 5, max = 250) String address,
        @NotBlank @Size(max = 80) String preferredTime,
        @NotNull @Size(max = 500) String comment) {}
