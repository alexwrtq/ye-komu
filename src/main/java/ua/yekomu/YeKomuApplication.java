/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01
 * STATUS: READY
 * RESPONSIBILITIES: Start the single Spring Boot process.
 * DEPENDENCIES: Spring Boot Web MVC.
 * ACCEPTANCE CRITERIA: Application context starts.
 */
package ua.yekomu;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class YeKomuApplication {
    public static void main(String[] args) {
        SpringApplication.run(YeKomuApplication.class, args);
    }
}
