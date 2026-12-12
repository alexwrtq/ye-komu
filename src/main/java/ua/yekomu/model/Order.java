/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Immutable order state; transition and timestamp invariants are TODO in OrderService.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.model;

import java.time.Instant;
import java.util.Objects;

public record Order(String id, String ordererId, String ordererName, String helperId,
                    HelpCategory category, String address, String preferredTime, String comment,
                    OrderStatus status, Instant createdAt, Instant acceptedAt, Instant arrivedAt,
                    Instant completedAt, Receipt receipt, Instant paidAt, Review review) {
    public Order {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(ordererId, "ordererId");
        Objects.requireNonNull(ordererName, "ordererName");
        Objects.requireNonNull(category, "category");
        Objects.requireNonNull(status, "status");
        Objects.requireNonNull(createdAt, "createdAt");
        Objects.requireNonNull(comment, "comment");
        if (address == null || address.isBlank() || address.length() < 5 || address.length() > 250) {
            throw new IllegalArgumentException("Address must contain 5 to 250 characters");
        }
        if (preferredTime == null || preferredTime.isBlank() || preferredTime.length() > 80) {
            throw new IllegalArgumentException("Preferred time must contain 1 to 80 characters");
        }
        if (comment.length() > 500) {
            throw new IllegalArgumentException("Comment exceeds 500 characters");
        }
    }
}
