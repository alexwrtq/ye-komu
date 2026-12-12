<!-- OWNER: DEV 1; TASK: PLAN; STATUS: READY.
RESPONSIBILITIES: Numbered ownership and acceptance criteria for the imported app; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# Team implementation plan

Ready infrastructure is not a completed backend. Imported UI behavior runs locally; Java service methods
and repository access deliberately throw NotImplementedException. No frontend rewrite is required.

| Order / task | Owner | Files | Dependencies | Acceptance criteria |
| --- | --- | --- | --- | --- |
| 1 BE-01 Contracts/build (prepared) | DEV 1 | model/, dto/, controllers, api.ts, Vite proxy, package script | imported app | lower-case enums, string IDs, 16 routes; typed build and single JAR |
| 2 BE-02 Storage/identity/fixtures | DEV 1 | InMemoryRepository, DemoUserService, DemoDataInitializer | BE-01 | immutable snapshots; fixed identities/helpers; 401 unknown identity; no DB |
| 3 BE-03 Helpers/matches | DEV 1 | HelperService, HelperServiceTest | BE-02 | correct profile; exclude busy helpers; stable ID order; reasons; owning relative only |
| 4 BE-04 Lifecycle and receipt/review | DEV 1 | OrderService, OrderServiceTest | BE-02/03 | every transition authorized; shared lock prevents races; server timestamps; exact receipt money; terminal states |
| 5 BE-05 HTTP behavior/errors | DEV 1 | OrderController, HelperController, DemoUserController, ApiExceptionHandler, OrderControllerTest | BE-04 | 201 Location; 200 actions; 400/401/403/404/409; no arbitrary PATCH; 501 removed only where complete |
| 6 BE-06 Store integration | DEV 1 | frontend/src/lib/api.ts, store.ts, session.ts, data.ts, types.ts | BE-05 | explicit local/server modes; no silent fallback; server cache; identity selector; polling; integration map followed |
| 7 FE-01 Shared UI polish | DEV 2 | components/, styles.css, index.html, public/ | existing app | mobile layout, zoom, keyboard focus, modal focus management, consistent touch targets |
| 8 FE-02 Home/helper | DEV 2 | Home.tsx, Helper.tsx, NotFound.tsx, main.tsx | FE-01, BE-06 | empty/loading/error/409 states; action busy guards; fake metrics clearly demo; no accidental double actions |
| 9 FE-03 Relative flow | DEV 3 | Create.tsx, Match.tsx, Order.tsx | FE-01, BE-06 | server matches; validated create; retryable cancel/receipt/review; correct demo payment copy |
| 10 PR-01 Product scope | DEV 3 | PRODUCT.md | current app | relative/helper personas and six-step flow; real vs simulated claims explicit |
| 11 PR-02 Demo/pitch | DEV 3 | DEMO.md | BE-06, FE-02/03, PR-01 | full flow in local and server modes; negative paths; restart behavior; rehearsed pitch |

## Per-developer order

- DEV 1: BE-02 -> BE-03 -> BE-04 -> BE-05 -> BE-06. Add real tests with each service behavior.
- DEV 2: FE-01 -> FE-02; start visual polish now; integrate APIs after BE-06.
- DEV 3: PR-01 -> FE-03 -> PR-02; review product copy now, connect actions after BE-06.

Branch ownership remains feature/backend, feature/frontend, feature/coordinator. The last is a retained
branch label, not a requirement to build a coordinator dashboard. No branches/commits are created here.

## Backend tests that must be implemented

- Two relatives/hidden orders; unknown actor; wrong role; missing order/helper.
- Concurrent relative assign vs helper accept; two orders accepted by the same helper.
- accepted/on_the_way/arrived all block another assignment; done/cancelled release it.
- Every allowed/forbidden transition; repeat actions return 409; cancellation after departure fails.
- Server timestamp chronology; purchases need receipt; amount bounds and JPEG URL allowlist.
- Only owning relative confirms demo payment and reviews; receipt cannot change after confirmation.
- UI failure does not persist or display a false successful state; refresh handles 409.

## Existing UI polish findings

See APP_AUDIT.md for source evidence: success before storage persistence, silent quota failures,
uncaught cancellation/review/payment errors, static helper matching, pseudo-distance and demo claims.
These are explicit tasks, not a claim that the current browser demo has server-side guarantees.
