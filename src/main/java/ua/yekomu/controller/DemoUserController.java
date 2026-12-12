/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-05
 * STATUS: TODO
 * RESPONSIBILITIES: Expose local demo identities after seeding.
 * DEPENDENCIES: DemoUserService.
 * ACCEPTANCE CRITERIA: Current 501; future stable ID catalog.
 */
package ua.yekomu.controller;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import ua.yekomu.model.User;
import ua.yekomu.service.DemoUserService;

@RestController
public class DemoUserController {
    private final DemoUserService service;

    public DemoUserController(DemoUserService service) {
        this.service = service;
    }

    @GetMapping("/api/demo/users")
    public List<User> list() {
        return service.listUsers();
    }
}
