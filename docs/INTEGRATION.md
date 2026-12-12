<!-- OWNER: DEV 1; TASK: BE-06; STATUS: TODO.
RESPONSIBILITIES: Exact migration map from current mutations to typed server commands; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# Frontend-to-Java integration map

Do this after BE-02 through BE-05. Today the UI still uses its existing localStorage implementation.
Do not replace the working store with calls to 501 stubs. Keep local demo explicitly selectable.
The transport functions already exist in frontend/src/lib/api.ts and must be wired deliberately.

| Current caller | Current operation | Future client/action |
| --- | --- | --- |
| Create.tsx | createOrder with ordererId/ordererName | api.createOrder: category/address/preferredTime/comment only |
| Home.tsx | useOrders() | api.getOrders() role-scoped cache |
| Match.tsx | static HELPERS | api.getMatches(id); use helper and reasons |
| Match.tsx | updateOrder helperId/status/acceptedAt | api.assignHelper(id, helperId) |
| Helper.tsx take | updateOrder helperId/status/acceptedAt | api.acceptOrder(id); server uses actor identity |
| Helper.tsx depart | updateOrder status:on_the_way | api.depart(id) |
| Helper.tsx arrive | updateOrder status/arrivedAt | api.arrive(id) |
| Helper.tsx complete | updateOrder status/completedAt | api.complete(id) |
| Helper.tsx receipt | uploadReceiptImage then receipt patch | compress locally, api.submitReceipt(id, {url, amount}) |
| Match.tsx / Order.tsx cancel | status:cancelled patch | api.cancel(id) |
| Order.tsx receipt confirmation | paidAt patch | api.confirmDemoPayment(id) |
| Order.tsx review | review patch | api.submitReview(id, review) |
| Helper.tsx identity/profile | static data + localStorage | demo selector -> api.getMyHelperProfile() |
| Helper.tsx test order button | fake ordererId demo-iryna | local mode only; server mode requires relative actor |

## Identity

In server mode, load GET /api/demo/users and explicitly select a known ID. Store it under
sessionStorage key yeKomu.demoUserId. Construct createApi(id) on each identity selection. Clear
old cache and reload; never silently default to a relative or reuse another role's data.
Local mode keeps its existing guest/session behavior. Telegram initDataUnsafe is UI display only.

## Server store acceptance

1. Preserve useOrders/useOrder/useStoreReady API where practical; introduce an explicit error state.
2. Initial load, refresh, reconnect and identity-change handling cannot leave an endless spinner.
3. Only update cached state after successful persistence, or implement a real rollback.
4. 400 shows field errors, 401 selects identity, 403 explains permission, 404 shows not found,
   409 refreshes state, 501 says implementation is pending. Network failure is not success.
5. Commands do not send IDs for the actor, names, timestamps or arbitrary status patches.
6. For cross-client demo updates use a simple cancellable polling interval before adding sockets.
7. Do not load all orders across identities or mix local/cloud/server cache keys.
8. Demo receipt: /demo-receipt.svg or compressed JPEG data URL; no external URL fetch on the server.
9. Payment confirmation remains explicitly simulated; no financial action is performed.

## Team decisions already fixed for this handoff

- Existing React stack stays; no rewrite to vanilla JS.
- No new coordinator screen; DEV 3 owns the relative journey and pitch.
- Original cloud integration is preserved but is not the Java implementation target.
- Existing source CSS is preserved; visual polish can adjust accents after team agreement.
- Telegram deployment/authentication and actual payments are outside the prepared Java scope.
