/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Define the imported application contract.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AssignHelperDto(@NotBlank @Size(max = 80) String helperId) {}
