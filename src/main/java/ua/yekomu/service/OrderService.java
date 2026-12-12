/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-04
 * STATUS: TODO
 * RESPONSIBILITIES: Implement lifecycle and ownership from the existing application.
 * DEPENDENCIES: Repository; DemoUserService; HelperService.
 * ACCEPTANCE CRITERIA: Six statuses; server timestamps; no arbitrary PATCH; terminal states remain terminal.
 */
package ua.yekomu.service;

import java.util.List;
import org.springframework.stereotype.Service;
import ua.yekomu.dto.*;
import ua.yekomu.repository.InMemoryRepository;
import ua.yekomu.exception.NotImplementedException;

@Service
public class OrderService {
    private final InMemoryRepository repository;
    private final DemoUserService users;
    private final HelperService helpers;

    public OrderService(InMemoryRepository repository, DemoUserService users, HelperService helpers) {
        this.repository = repository;
        this.users = users;
        this.helpers = helpers;
    }

    // TODO BE-04: shared synchronization across assign/accept/depart/arrive/complete/cancel,
    // receipt, payment confirmation and review. Read/check/write must be one atomic operation.
    // Active helper states: ACCEPTED, ON_THE_WAY, ARRIVED. Client timestamps are never accepted.

    public List<OrderDto> list(String actorId) {
        // TODO BE-04: Relative sees own orders; helper sees OPEN and their own assigned history.
        throw new NotImplementedException();
    }

    public OrderDto get(String id, String actorId) {
        // TODO BE-04: Same visibility as list; 404 missing, 403 hidden.
        throw new NotImplementedException();
    }

    public OrderDto create(CreateOrderDto input, String actorId) {
        // TODO BE-04: RELATIVE only; UUID ID, resolved actor name/id, server createdAt, status OPEN.
        throw new NotImplementedException();
    }

    public OrderDto assign(String id, AssignHelperDto input, String actorId) {
        // TODO BE-04: Owning relative selects eligible idle helper; OPEN -> ACCEPTED; set acceptedAt.
        throw new NotImplementedException();
    }

    public OrderDto accept(String id, String actorId) {
        // TODO BE-04: HELPER accepts for self; OPEN -> ACCEPTED; prevent two active assignments.
        throw new NotImplementedException();
    }

    public OrderDto depart(String id, String actorId) {
        // TODO BE-04: Assigned helper only; ACCEPTED -> ON_THE_WAY.
        throw new NotImplementedException();
    }

    public OrderDto arrive(String id, String actorId) {
        // TODO BE-04: Assigned helper only; ON_THE_WAY -> ARRIVED; set arrivedAt.
        throw new NotImplementedException();
    }

    public OrderDto complete(String id, String actorId) {
        // TODO BE-04: Assigned helper only; ARRIVED -> DONE; groceries/errands require receipt; set completedAt.
        throw new NotImplementedException();
    }

    public OrderDto cancel(String id, String actorId) {
        // TODO BE-04: Owning relative only; OPEN or ACCEPTED -> CANCELLED; no cancellation after departure.
        throw new NotImplementedException();
    }

    public OrderDto receipt(String id, ReceiptInputDto input, String actorId) {
        // TODO BE-04: Assigned helper in ARRIVED; groceries/errands only; validate URL and amount; no edits after paidAt.
        throw new NotImplementedException();
    }

    public OrderDto confirmPayment(String id, String actorId) {
        // TODO BE-04: Owning relative in ARRIVED/DONE with receipt; set paidAt; demo acknowledgement, no money transfer.
        throw new NotImplementedException();
    }

    public OrderDto review(String id, ReviewInputDto input, String actorId) {
        // TODO BE-04: Owning relative in DONE; one review; validate allowlisted tags and rating.
        throw new NotImplementedException();
    }
}
