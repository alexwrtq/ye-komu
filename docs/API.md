<!-- OWNER: DEV 1; TASK: BE-01 / BE-05; STATUS: CONTRACT; implementation TODO.
RESPONSIBILITIES: Contract matching the imported React app; DEPENDENCIES: frontend source and Java contracts.
ACCEPTANCE CRITERIA: accurate implementation status and actionable handoff. -->
# REST API — imported application contract

Base: `http://127.0.0.1:8080/api`. JSON uses camelCase fields, **string IDs** and lower-case enums.
**All 16 mapped operations currently return 501** for valid requests. Input validation is active
and can return 400 first. All success examples and role checks below describe the target implementation.
The UI currently uses localStorage and does not call these stubs.

## Shared rules

- Public local catalog: GET /demo/users. All other routes require X-Demo-User-Id from that catalog.
- Fixed IDs: demo-relative (role relative), h-maria/h-andrii/h-sofia (role helper).
- No guest-* or tg-* ID is automatically trusted. Body identity, status and timestamp fields are not
  part of create/action inputs. Relative identity comes from the header/catalog.
- Flat object/array responses. Dates are ISO-8601 UTC. Absent state fields serialize as null.
- Orders sort createdAt descending, then ID ascending. Helpers and matches sort helper ID ascending.
- Small in-memory demo collections are unpaginated; no query parameters yet. Lists can return [].
- GETs and bodyless actions have no JSON body. Typed inputs require Content-Type: application/json.
- Unknown JSON input fields are rejected (400); malformed enums/types/null required values -> 400.
- Demo identity is not authentication. Localhost only. No real money transfer or verified Telegram auth.

## Errors

```json
{"error":{"code":"not_implemented","message":"This operation is not implemented in the foundation","details":[]}}
```

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | validation_error | field constraints; details [{field,message,code}] |
| 400 | invalid_request | malformed JSON, unknown fields/enums, type errors |
| 401 | invalid_identity | missing or unknown demo identity (TODO) |
| 403 | forbidden | role or ownership violation (TODO) |
| 404 | not_found | missing order/helper (TODO) |
| 409 | conflict | wrong state, busy helper, duplicate receipt confirmation/review (TODO) |
| 500 | internal_error | sanitized unexpected failure (TODO) |
| 501 | not_implemented | unfinished operation (implemented now) |

Resolve identity, check route role, look up resource, check ownership, then state/eligibility.
Create DTO validation happens before service identity resolution. Each endpoint can return 400,
500 or 501; protected routes can return 401/403. Order-specific routes can return 404.
All state conflicts and repeated lifecycle actions return 409. No unrestricted PATCH route.

## Types

Categories: groceries, errands, tech, company. Statuses: open, accepted, on_the_way, arrived,
done, cancelled. Roles: relative, helper. `Helper.role` is a text subtitle, not the User role.
Order DTO matches frontend/src/lib/types.ts exactly:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": null,
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "open",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": null,
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

Helper response (all metadata is synthetic):

```json
{
  "id": "h-maria",
  "name": "Марія Ткаченко",
  "role": "Студентка, волонтерка студради",
  "rating": 4.9,
  "visits": 28,
  "distanceKm": 0.6,
  "badges": [
    "Паспорт перевірено",
    "Рекомендація ВНЗ"
  ],
  "review": {
    "author": "Ірина, донька",
    "text": "Демонстраційний відгук."
  },
  "phone": "+380000000001",
  "initials": "МТ",
  "hue": "from-[#0137FC] to-[#06B6D4]"
}
```

CreateOrderDto: required category; nonblank address 5..250 characters; nonblank preferredTime
<=80 characters; required comment string <=500 (empty permitted). Identity/timestamps omitted.
AssignHelperDto: nonblank helperId <=80 characters.
ReceiptInputDto: url <=1,500,000 characters, positive amount <=999999.99 with at most 2 decimals.
Future service permits only `/demo-receipt.svg` or bounded `data:image/jpeg;base64,...`; validate
actual JPEG content and decoded size <=1 MiB. Never fetch arbitrary external URLs. Server sets uploadedAt.
ReviewInputDto: integer rating 1..5, required tags array <=3 unique allowlisted values
(Ввічливий / Все вчасно / Рідні задоволені), required comment <=500 (empty allowed).

## Endpoint definitions

### GET /demo/users

Public local catalog. No header. 200 User[].

Request body: none.

Target response example:

```json
[
  {
    "id": "demo-relative",
    "name": "Олена Коваленко",
    "role": "relative"
  },
  {
    "id": "h-maria",
    "name": "Марія Ткаченко",
    "role": "helper"
  },
  {
    "id": "h-andrii",
    "name": "Андрій Мельник",
    "role": "helper"
  },
  {
    "id": "h-sofia",
    "name": "Софія Бондар",
    "role": "helper"
  }
]
```

### GET /helpers

Any recognized actor. 200 Helper[].

Request body: none.

Target response example:

```json
[
  {
    "id": "h-maria",
    "name": "Марія Ткаченко",
    "role": "Студентка, волонтерка студради",
    "rating": 4.9,
    "visits": 28,
    "distanceKm": 0.6,
    "badges": [
      "Паспорт перевірено",
      "Рекомендація ВНЗ"
    ],
    "review": {
      "author": "Ірина, донька",
      "text": "Демонстраційний відгук."
    },
    "phone": "+380000000001",
    "initials": "МТ",
    "hue": "from-[#0137FC] to-[#06B6D4]"
  }
]
```

### GET /helpers/me

Helper only (example X-Demo-User-Id: h-maria); missing profile 404. 200 Helper.

Request body: none.

Target response example:

```json
{
  "id": "h-maria",
  "name": "Марія Ткаченко",
  "role": "Студентка, волонтерка студради",
  "rating": 4.9,
  "visits": 28,
  "distanceKm": 0.6,
  "badges": [
    "Паспорт перевірено",
    "Рекомендація ВНЗ"
  ],
  "review": {
    "author": "Ірина, донька",
    "text": "Демонстраційний відгук."
  },
  "phone": "+380000000001",
  "initials": "МТ",
  "hue": "from-[#0137FC] to-[#06B6D4]"
}
```

### GET /orders

Any recognized actor. Relative sees only own orders; helper sees open orders and own assignments/history. 200 Order[].

Request body: none.

Target response example:

```json
[
  {
    "id": "11111111-1111-4111-8111-111111111111",
    "ordererId": "demo-relative",
    "ordererName": "Олена Коваленко",
    "helperId": null,
    "category": "groceries",
    "address": "Демонстраційна адреса, 1",
    "preferredTime": "Завтра вранці",
    "comment": "Продукти за списком",
    "status": "open",
    "createdAt": "2026-12-11T10:00:00Z",
    "acceptedAt": null,
    "arrivedAt": null,
    "completedAt": null,
    "receipt": null,
    "paidAt": null,
    "review": null
  }
]
```

### POST /orders

Relative only (X-Demo-User-Id: demo-relative). 201 Order plus Location: /api/orders/{id}. Generate UUID and actor fields on server.

Request body:

```json
{
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком"
}
```

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": null,
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "open",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": null,
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### GET /orders/{id}

Same visibility as list. Missing -> 404; hidden -> 403. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": null,
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "open",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": null,
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### GET /orders/{id}/matches

Owning relative only; must be open, otherwise 409. Exclude helpers busy in accepted/on_the_way/arrived. Stable helper ID order, Ukrainian reasons; no old district/time score. 200 MatchResult[].

Request body: none.

Target response example:

```json
[
  {
    "helper": {
      "id": "h-maria",
      "name": "Марія Ткаченко",
      "role": "Студентка, волонтерка студради",
      "rating": 4.9,
      "visits": 28,
      "distanceKm": 0.6,
      "badges": [
        "Паспорт перевірено",
        "Рекомендація ВНЗ"
      ],
      "review": {
        "author": "Ірина, донька",
        "text": "Демонстраційний відгук."
      },
      "phone": "+380000000001",
      "initials": "МТ",
      "hue": "from-[#0137FC] to-[#06B6D4]"
    },
    "reasons": [
      "Демонстраційний помічник не має активного візиту."
    ]
  }
]
```

### POST /orders/{id}/assign

Owning relative chooses idle helper. Require open; atomic eligibility check. Missing helper 404; busy or non-open 409. 200 Order.

Request body:

```json
{
  "helperId": "h-maria"
}
```

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "accepted",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/accept

Helper accepts for self; open -> accepted. Never take helperId from body. Concurrent assignment guarded by shared lock; busy -> 409. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "accepted",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/depart

Assigned helper only. accepted -> on_the_way. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "on_the_way",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/arrive

Assigned helper only. on_the_way -> arrived; set server arrivedAt. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "arrived",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": "2026-12-11T10:15:00Z",
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/receipt

Assigned helper only in arrived; groceries/errands only. Can replace before paidAt; after confirmation or completion -> 409. Validate demo image and amount; server uploadedAt. 200 Order.

Request body:

```json
{
  "url": "/demo-receipt.svg",
  "amount": 287.4
}
```

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "arrived",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": "2026-12-11T10:15:00Z",
  "completedAt": null,
  "receipt": {
    "url": "/demo-receipt.svg",
    "amount": 287.4,
    "uploadedAt": "2026-12-11T10:30:00Z"
  },
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/complete

Assigned helper only. arrived -> done; groceries/errands require receipt (409 if absent). Server completedAt. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "done",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": "2026-12-11T10:15:00Z",
  "completedAt": "2026-12-11T10:40:00Z",
  "receipt": {
    "url": "/demo-receipt.svg",
    "amount": 287.4,
    "uploadedAt": "2026-12-11T10:30:00Z"
  },
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/cancel

Owning relative only. open/accepted -> cancelled; no cancellation after departure. Retain assignee/history if present. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "cancelled",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": null,
  "completedAt": null,
  "receipt": null,
  "paidAt": null,
  "review": null
}
```

### POST /orders/{id}/payment-confirmation

Owning relative only in arrived/done, requires receipt. One-time paidAt acknowledgment; repeated -> 409. No money transfer. 200 Order.

Request body: none.

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "done",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": "2026-12-11T10:15:00Z",
  "completedAt": "2026-12-11T10:40:00Z",
  "receipt": {
    "url": "/demo-receipt.svg",
    "amount": 287.4,
    "uploadedAt": "2026-12-11T10:30:00Z"
  },
  "paidAt": "2026-12-11T10:45:00Z",
  "review": null
}
```

### POST /orders/{id}/review

Owning relative after done; one review. Duplicate -> 409; invalid tags/rating -> 400. 200 Order.

Request body:

```json
{
  "rating": 5,
  "tags": [
    "Ввічливий"
  ],
  "comment": "Дякую!"
}
```

Target response example:

```json
{
  "id": "11111111-1111-4111-8111-111111111111",
  "ordererId": "demo-relative",
  "ordererName": "Олена Коваленко",
  "helperId": "h-maria",
  "category": "groceries",
  "address": "Демонстраційна адреса, 1",
  "preferredTime": "Завтра вранці",
  "comment": "Продукти за списком",
  "status": "done",
  "createdAt": "2026-12-11T10:00:00Z",
  "acceptedAt": "2026-12-11T10:01:00Z",
  "arrivedAt": "2026-12-11T10:15:00Z",
  "completedAt": "2026-12-11T10:40:00Z",
  "receipt": {
    "url": "/demo-receipt.svg",
    "amount": 287.4,
    "uploadedAt": "2026-12-11T10:30:00Z"
  },
  "paidAt": null,
  "review": {
    "rating": 5,
    "tags": [
      "Ввічливий"
    ],
    "comment": "Дякую!"
  }
}
```

## Frontend migration

See INTEGRATION.md for exact screen-to-action mapping. The current store supplies client timestamps
and permits Partial<Order>; the server API intentionally does neither. Map each call explicitly.
Current smoke call:

```sh
curl -i http://127.0.0.1:8080/api/orders -H 'X-Demo-User-Id: demo-relative'
```

Expected today: 501, not an empty successful list. An unconfigured backend is never a successful
server-mode action. The old /api/requests and /api/dashboard contract has been archived.
