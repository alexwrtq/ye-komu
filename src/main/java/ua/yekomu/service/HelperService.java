/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-03
 * STATUS: TODO
 * RESPONSIBILITIES: Serve directory and eligible choices for Match.tsx.
 * DEPENDENCIES: InMemoryRepository; DemoUserService.
 * ACCEPTANCE CRITERIA: Busy helpers excluded; assignment rechecks eligibility atomically.
 */
package ua.yekomu.service;

import java.util.List;
import org.springframework.stereotype.Service;
import ua.yekomu.model.Helper;
import ua.yekomu.dto.MatchResultDto;
import ua.yekomu.repository.InMemoryRepository;
import ua.yekomu.exception.NotImplementedException;

@Service
public class HelperService {
    private final InMemoryRepository repository;
    private final DemoUserService users;

    public HelperService(InMemoryRepository repository, DemoUserService users) {
        this.repository = repository;
        this.users = users;
    }

    public List<Helper> list(String actorId) {
        // TODO BE-03: authenticated directory in stable ID order; synthetic profiles only.
        throw new NotImplementedException();
    }

    public Helper me(String actorId) {
        // TODO BE-03: require HELPER and return actor's profile.
        throw new NotImplementedException();
    }

    public List<MatchResultDto> matches(String orderId, String actorId) {
        // TODO BE-03: owning relative + OPEN order; exclude helpers busy in accepted/on_the_way/arrived.
        // Initial catalog is synthetic and pre-approved for all categories; sort by helper ID.
        // No skill/minute/district data exists in this UI. Do not reuse the old 60/30/10 formula.
        throw new NotImplementedException();
    }
}
