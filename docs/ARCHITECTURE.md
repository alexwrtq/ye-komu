<!-- OWNER: DEV 1; TASK: BE-01; STATUS: READY.
RESPONSIBILITIES: Architecture of imported UI and target backend; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# Architecture

## Present system

The original React application is preserved under frontend/. Its screens call store.ts, which
uses localStorage by default and optional Supabase if configured. The Java server is a compiling
contract foundation; valid API requests return 501. No Java repository data is seeded yet.
The new api.ts implements HTTP transport but is not used by screens/store, preventing an unfinished
backend from breaking the working demo.

Development: Vite on loopback 5173 proxies /api to Spring on loopback 8080. Packaged mode:
Vite assets are copied into static classpath resources by the Maven frontend profile; Spring serves
one JAR. SPA forwarding only handles the four known page routes, not API paths or missing assets.

## Target architecture

Screens -> server-backed store adapter -> typed api.ts -> controller -> service -> collection repository.
Keep frontend types.ts and docs/API.md synchronized with Java response contracts. Runtime models use
immutable records; map fields must never be exposed. Lists return defensive snapshots. Helpers have
stable h-* IDs, orders receive UUID strings, relative identity comes from the demo catalog.

The imported Helper.role is a display subtitle. Authorization uses User.role (relative/helper).
Coordinator dashboards, beneficiaries, duration/district matching and the old /api/requests resource
are not part of the current app. The previous scaffold is retained in docs/archive.

## Server-owned lifecycle (TODO BE-04)

open -> accepted -> on_the_way -> arrived -> done.
open/accepted -> cancelled, by owning relative only. done/cancelled are terminal for lifecycle.
Relative assignment and helper self-acceptance are separate actions. Require one active assignment
per helper across accepted, on_the_way and arrived. Use ONE shared lock for checking and writing all
orders, including profile availability checks if added later. Per-request locks are insufficient.
Inject a Clock when implementing timestamps so tests remain deterministic.

For groceries/errands, receipt is required before completion. Receipt may be submitted in arrived
by the assigned helper; it cannot change after paidAt. Confirming receipt is a demo payment acknowledgement
by the relative in arrived/done, never a transfer. Review is one-time by the relative after done.
These post-visit actions may update receipt/payment/review data without reopening a terminal lifecycle.

## Matching (TODO BE-03)

Current UI offers three synthetic helpers. Initial target: exclude active helpers, return remaining
catalog entries in stable ID order with Ukrainian reasons. Catalog entries are pre-approved demo fixtures,
not evidence of real verification. Future skills/time/district scoring requires adding actual inputs
first; no fabricated 60/30/10 score from fields the current form does not contain.

## Integration and consistency (TODO BE-06)

Keep local demo and server mode explicit. Server mode must not silently fall back on errors.
Convert each Partial<Order> mutation into the corresponding command; never expose unrestricted PATCH.
Use server-returned Order as the cache source of truth, refreshing from server after 409.
Use polling initially for cross-client updates; cancel obsolete requests and clear cached orders on
identity changes. Supabase Realtime does not apply to the Java path.

## Identity and storage

Demo X-Demo-User-Id is localhost-only. Fixed catalog: demo-relative, h-maria, h-andrii, h-sofia.
Server uses catalog name/role, not browser guest IDs or submitted names. Browser guest-* identities remain
valid only in the existing local demo. Future real Telegram authentication is a separate scoped task.
No database or durable server storage. All Java state is lost on restart; localStorage demo state survives
browser reload separately. Never present the two stores as synchronized.
