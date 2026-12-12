/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Define the imported application contract.
 * DEPENDENCIES: frontend/src/lib/types.ts; docs/API.md.
 * ACCEPTANCE CRITERIA: JSON shape matches the frontend; immutable collections.
 */
package ua.yekomu.dto;

import java.time.Instant;
import ua.yekomu.model.HelpCategory;
import ua.yekomu.model.OrderStatus;
import ua.yekomu.model.Receipt;
import ua.yekomu.model.Review;

public record OrderDto(String id, String ordererId, String ordererName, String helperId,
                       HelpCategory category, String address, String preferredTime, String comment,
                       OrderStatus status, Instant createdAt, Instant acceptedAt, Instant arrivedAt,
                       Instant completedAt, Receipt receipt, Instant paidAt, Review review) {}
