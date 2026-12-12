<!-- OWNER: DEV 1; TASK: BE-01; STATUS: READY.
RESPONSIBILITIES: Team entry point and truthful run instructions; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# Є кому — working UI + Java backend foundation

The application from `ye-komu.zip` is imported into **frontend/**. It already has Ukrainian
React screens for relatives and helpers: create -> choose/accept -> depart -> arrive ->
receipt -> complete -> demo payment confirmation -> review.

**Current status:** the UI runs on its original browser localStorage store. Java has aligned
models, DTOs, service/repository TODOs and **16 mapped API operations returning 501**.
`frontend/src/lib/api.ts` provides a typed HTTP client but is deliberately not connected to
`store.ts` yet. Backend business logic is assigned to the team, not implemented in this handoff.

## Layout

```text
frontend/                 imported React/TypeScript app, original license and reference docs
  src/screens/            Home, Create, Match, Order, Helper, NotFound
  src/components/         shared UI
  src/lib/                original local/cloud store, session, types + future Spring API client
src/main/java/ua/yekomu/  Java contracts, stubs, API errors, SPA forwarding
src/main/resources/      application.yml and unbundled-server entry page
src/test/java/ua/yekomu/  startup/infrastructure tests and business-test TODOs
scripts/package-app.sh   React build + Spring single-JAR packaging
docs/                    current API, task plan, architecture, product, demo and import audit
docs/archive/            preserved previous foundation
```

The authoritative integration docs are here at the repository root, not the original
frontend/README*.md (those describe the pre-integration app and optional cloud deployment).

## Development

Prerequisites: JDK 21 and Node/npm compatible with the imported lockfile (verified versions
will be recorded under verification below). No database needed. macOS Java selection:

```sh
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
./mvnw spring-boot:run
```

In another terminal, from the repository root:

```sh
npm --prefix frontend ci --ignore-scripts --no-audit --no-fund
npm --prefix frontend run dev
```

Open http://127.0.0.1:5173 . Vite proxies `/api` to http://127.0.0.1:8080 . The existing UI
currently makes no Spring API calls, so its local demo also works without starting Java.
Leave Supabase variables empty; no .env file is needed. The external Telegram SDK and fonts
may require internet, but the browser demo does not require bot credentials or a database.

## One process / one JAR

```sh
export JAVA_HOME="$(/usr/libexec/java_home -v 21)"
./scripts/package-app.sh
java -jar target/ye-komu-0.0.1-SNAPSHOT.jar
```

Open http://127.0.0.1:8080 . Stop with Ctrl+C. This serves the same React demo and the stub API
from one Spring process. Direct `/create`, `/match`, `/order` and `/helper` reloads are supported.

Without the script (including Windows with JAVA_HOME set): run `npm --prefix frontend run build`
then `./mvnw -Pfrontend clean verify` (`mvnw.cmd` on Windows). Run npm ci first on a fresh checkout.
The frontend profile expects an existing frontend/dist build. A plain Maven build excludes React
and serves a small startup instruction page; use clean when switching build profiles.

## Team handoff

| Owner | Files | Implementation order |
| --- | --- | --- |
| DEV 1 | Java/tests/build; frontend/src/lib/*; technical docs | storage + demo identity -> helpers/matches -> lifecycle/receipt/review -> HTTP -> store integration |
| DEV 2 | components, styles, Home, Helper, NotFound, main, assets | shared UI/accessibility -> helper states -> responsive and error-state polish |
| DEV 3 | Create, Match, Order, PRODUCT, DEMO | product rules -> create/matching -> receipt/review/cancel -> end-to-end rehearsal |

See [tasks](docs/TASKS.md), [API](docs/API.md), [migration map](docs/INTEGRATION.md),
[architecture](docs/ARCHITECTURE.md), and [source audit](docs/APP_AUDIT.md).

## Boundaries

Local demo only: spoofable identities, synthetic profiles/addresses, no real payments or verification.
Original Supabase schema, Telegram webhook and Vercel settings remain preserved as source reference;
none is enabled, executed or deployed. The current Java target stays in-memory. No production auth,
real-time infrastructure or payment gateway is implied by the UI. Preserve the original
[frontend license](frontend/LICENSE). No git history/node_modules from the ZIP was imported.

## Verification of this handoff

- Node 26.0.0 / npm 11.12.1: npm ci and TypeScript/Vite production build succeeded.
- JDK 21: package-app.sh completed with BUILD SUCCESS, 21 infrastructure/startup checks,
  zero failures/errors/skips. Business implementation and business tests remain TODO.
- Packaged JAR started on loopback 8080; the React home screen rendered in Chrome.
- A full interactive create-to-review browser rehearsal was not completed: browser automation
  timed out during interaction. The demo script remains a team acceptance task.
- npm cache access and Mockito JVM attachment required execution outside the sandbox.
- The original UI behavior was retained; no Supabase, Telegram webhook or deployment was enabled.
