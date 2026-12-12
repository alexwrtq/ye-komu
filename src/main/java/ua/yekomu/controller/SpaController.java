/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Support direct reloads of known React routes without intercepting /api.
 * DEPENDENCIES: frontend/dist/index.html; Maven frontend profile.
 * ACCEPTANCE CRITERIA: SPA routes forward to index; missing APIs and assets are not forwarded.
 */
package ua.yekomu.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {
    @GetMapping({"/create", "/match", "/order", "/helper"})
    public String page() {
        return "forward:/index.html";
    }
}
