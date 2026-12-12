/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Preserve helper directory fields; role is a display subtitle, not an authorization role.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.model;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

public record Helper(String id, String name, String role, BigDecimal rating, int visits,
                     BigDecimal distanceKm, List<String> badges, Testimonial review,
                     String phone, String initials, String hue) {
    public Helper {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(name, "name");
        badges = List.copyOf(badges);
    }

    public record Testimonial(String author, String text) {}
}
