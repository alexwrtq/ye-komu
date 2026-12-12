<!-- OWNER: DEV 3; TASK: PR-02; STATUS: TODO.
RESPONSIBILITIES: Rehearse existing local demo and future server-backed demo separately; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# Demo playbook

## Local demo available now

1. Run the React app (Vite 5173 or packaged Spring JAR 8080), with Supabase env values empty.
2. Select “Я родич”; create a synthetic groceries request (fictional address), time and comment.
3. Select Maria from the helper list; the request is accepted in browser localStorage.
4. Switch to “Я помічник”, choose Maria if necessary, mark departure then arrival.
5. Use the synthetic receipt or a synthetic image and demo amount; finish the visit.
6. Switch back to the relative, confirm the demo receipt and leave a review.
7. Create another request and cancel before departure.

The same browser origin shares localStorage across tabs. Port 5173 and port 8080 have different
stores. Browser guests have generated guest-* IDs; the current local demo is not authenticated.
To reset only orders, use browser tools to remove `yekomu.orders.v2`; do not clear unrelated storage.

## Server demo — TODO after BE-06

Use explicit catalog identities: demo-relative (Олена), h-maria, h-andrii, h-sofia.
Run the same sequence using API data. A fresh Java process starts from empty orders plus fixtures.
Verify another browser/client sees updates through polling. No Supabase required.

Negative paths: missing identity 401; wrong owner 403; missing order 404; invalid form 400;
second active assignment or repeated/invalid transition 409; unavailable backend shows retry,
not local success. Confirm cancellation fails after departure. Receipt is required before completing
purchases. Review is one-time after done. No actual money moves.

## TODO PR-02

Record tested build, fixture IDs and rehearsal timing. Prepare screenshots and a pitch that clearly
separates current local interaction, implemented Java features and remaining work. Never demonstrate
real personal data or real payment credentials. Public deployment is outside this handoff.
