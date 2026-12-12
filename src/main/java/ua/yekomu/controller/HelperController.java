/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-05
 * STATUS: TODO
 * RESPONSIBILITIES: Expose helpers after service implementation.
 * DEPENDENCIES: HelperService.
 * ACCEPTANCE CRITERIA: Current 501; future role and identity checks.
 */
package ua.yekomu.controller;

import java.util.List;
import org.springframework.web.bind.annotation.*;
import ua.yekomu.model.Helper;
import ua.yekomu.service.HelperService;

@RestController
@RequestMapping("/api/helpers")
public class HelperController {
    private final HelperService service;

    public HelperController(HelperService service) {
        this.service = service;
    }

    @GetMapping
    public List<Helper> list(@RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.list(actorId);
    }

    @GetMapping("/me")
    public Helper me(@RequestHeader(value = "X-Demo-User-Id", required = false) String actorId) {
        return service.me(actorId);
    }
}
