/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-02
 * STATUS: TODO
 * RESPONSIBILITIES: Resolve explicit localhost demo identity.
 * DEPENDENCIES: InMemoryRepository.
 * ACCEPTANCE CRITERIA: No Telegram initDataUnsafe trust; roles enforced in services.
 */
package ua.yekomu.service;

import java.util.List;
import org.springframework.stereotype.Service;
import ua.yekomu.model.User;
import ua.yekomu.repository.InMemoryRepository;
import ua.yekomu.exception.NotImplementedException;

@Service
public class DemoUserService {
    private final InMemoryRepository repository;

    public DemoUserService(InMemoryRepository repository) {
        this.repository = repository;
    }

    public List<User> listUsers() {
        // TODO BE-02: fixed relative demo-relative and helpers h-maria/h-andrii/h-sofia.
        throw new NotImplementedException();
    }

    public User resolve(String actorId) {
        // TODO BE-02: missing/unknown X-Demo-User-Id -> 401. Never trust request body identity.
        throw new NotImplementedException();
    }
}
