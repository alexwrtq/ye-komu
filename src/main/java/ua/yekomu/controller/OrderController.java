/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-05
 * STATUS: TODO
 * RESPONSIBILITIES: Adapt HTTP actions; currently all valid API calls return 501.
 * DEPENDENCIES: OrderService; HelperService; DTOs.
 * ACCEPTANCE CRITERIA: Correct 201/200 and 400/401/403/404/409 once implemented.
 */
package ua.yekomu.controller;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import ua.yekomu.dto.*;
import ua.yekomu.service.OrderService;
import ua.yekomu.service.HelperService;
import ua.yekomu.exception.NotImplementedException;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private final OrderService service;
    private final HelperService helpers;

    public OrderController(OrderService service, HelperService helpers) {
        this.service = service;
        this.helpers = helpers;
    }

    @GetMapping
    public List<OrderDto> list(@RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.list(actorId);
    }

    @PostMapping
    public ResponseEntity<OrderDto> create(@Valid @RequestBody CreateOrderDto input,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        // TODO BE-05: call service.create and return 201 + Location: /api/orders/{id}.
        throw new NotImplementedException();
    }

    @GetMapping("/{id}")
    public OrderDto get(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.get(id, actorId);
    }

    @GetMapping("/{id}/matches")
    public List<MatchResultDto> matches(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return helpers.matches(id, actorId);
    }

    @PostMapping("/{id}/assign")
    public OrderDto assign(@PathVariable String id,
            @Valid @RequestBody AssignHelperDto input,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.assign(id, input, actorId);
    }

    @PostMapping("/{id}/accept")
    public OrderDto accept(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.accept(id, actorId);
    }

    @PostMapping("/{id}/depart")
    public OrderDto depart(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.depart(id, actorId);
    }

    @PostMapping("/{id}/arrive")
    public OrderDto arrive(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.arrive(id, actorId);
    }

    @PostMapping("/{id}/complete")
    public OrderDto complete(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.complete(id, actorId);
    }

    @PostMapping("/{id}/cancel")
    public OrderDto cancel(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.cancel(id, actorId);
    }

    @PostMapping("/{id}/receipt")
    public OrderDto receipt(@PathVariable String id,
            @Valid @RequestBody ReceiptInputDto input,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.receipt(id, input, actorId);
    }

    @PostMapping("/{id}/payment-confirmation")
    public OrderDto confirmPayment(@PathVariable String id,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.confirmPayment(id, actorId);
    }

    @PostMapping("/{id}/review")
    public OrderDto review(@PathVariable String id,
            @Valid @RequestBody ReviewInputDto input,
            @RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.review(id, input, actorId);
    }
}
