/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Define the imported application contract.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;

public record Receipt(String url, BigDecimal amount, Instant uploadedAt) {
    public Receipt {
        Objects.requireNonNull(url, "url");
        Objects.requireNonNull(amount, "amount");
        Objects.requireNonNull(uploadedAt, "uploadedAt");
        if (amount.signum() <= 0 || amount.scale() > 2) {
            throw new IllegalArgumentException("Receipt amount must be positive with at most two decimal places");
        }
    }
}
