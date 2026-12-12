/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Demo receipt input; TODO service allowlists /demo-receipt.svg or bounded JPEG data URL.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.dto;

import java.math.BigDecimal;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ReceiptInputDto(
        @NotBlank @Size(max = 1_500_000) String url,
        @NotNull @DecimalMin("0.01") @Digits(integer = 6, fraction = 2) BigDecimal amount) {}
