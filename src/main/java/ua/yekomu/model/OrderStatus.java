/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Define the imported application contract.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.model;

import java.util.Locale;
import com.fasterxml.jackson.annotation.JsonValue;

public enum OrderStatus {
    OPEN, ACCEPTED, ON_THE_WAY, ARRIVED, DONE, CANCELLED;

    @JsonValue
    public String value() {
        return name().toLowerCase(Locale.ROOT);
    }
}
