/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Smoke-test application startup.
 * DEPENDENCIES: All application beans.
 * ACCEPTANCE CRITERIA: Spring context loads; does not claim business behavior coverage.
 */
package ua.yekomu;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class YeKomuApplicationTest {
    @Test
    void contextLoads() {
        // The test passes only if the complete Spring application context starts successfully.
    }
}
