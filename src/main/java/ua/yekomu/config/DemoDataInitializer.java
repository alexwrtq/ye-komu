/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-02
 * STATUS: TODO
 * RESPONSIBILITIES: Seed matching synthetic identities and profiles.
 * DEPENDENCIES: Repository; frontend/src/lib/data.ts.
 * ACCEPTANCE CRITERIA: Same h-* IDs; exactly one demo relative; no hidden seed failures.
 */
package ua.yekomu.config;

import java.util.List;
import org.springframework.stereotype.Component;
import ua.yekomu.model.Role;
import ua.yekomu.model.User;
import ua.yekomu.repository.InMemoryRepository;

@Component
public class DemoDataInitializer {
    public static final List<User> DEMO_USERS = List.of(
            new User("demo-relative", "Олена Коваленко", Role.RELATIVE),
            new User("h-maria", "Марія Ткаченко", Role.HELPER),
            new User("h-andrii", "Андрій Мельник", Role.HELPER),
            new User("h-sofia", "Софія Бондар", Role.HELPER));

    private final InMemoryRepository repository;

    public DemoDataInitializer(InMemoryRepository repository) {
        this.repository = repository;
    }

    // TODO BE-02: implement ApplicationRunner after CRUD; seed these identities and helpers
    // matching frontend/src/lib/data.ts. Start with no orders. No real people or addresses.
    // This component deliberately performs NO repository calls while storage remains a stub.
}
