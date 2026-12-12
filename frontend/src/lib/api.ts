/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: READY transport; TODO wire to store after Java behavior exists
 * RESPONSIBILITIES: typed API boundary; explicit demo identity; meaningful failures.
 * DEPENDENCIES: types.ts; docs/API.md; Spring controllers.
 * ACCEPTANCE CRITERIA: no silent local fallback; no client-owned lifecycle timestamps.
 */
import type { Category, Helper, Order, Receipt, Review, Role } from "./types";

export interface DemoUser { id: string; name: string; role: Role }
export interface CreateOrderInput {
  category: Category;
  address: string;
  preferredTime: string;
  comment: string;
}
export interface MatchResult { helper: Helper; reasons: string[] }
export interface FieldError { field: string; message: string; code: string }

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, method: string, actorId?: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (actorId) headers["X-Demo-User-Id"] = actorId;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code ?? "http_error",
      payload?.error?.message ?? "Не вдалося виконати запит.",
      payload?.error?.details ?? [],
    );
  }
  if (payload === null) throw new ApiError(response.status, "invalid_response", "Некоректна відповідь сервера.");
  return payload as T;
}

export const getDemoUsers = () => request<DemoUser[]>("/demo/users", "GET");

/** Localhost only. Pass a catalog ID explicitly; do not pass Telegram initDataUnsafe or guest-* IDs.
 * TODO BE-06: use a demo selector + sessionStorage('yeKomu.demoUserId') when wiring the server store.
 * Create a new client on identity change and clear/reload the previous user's cached orders.
 */
export function createApi(actorId: string) {
  if (!actorId.trim()) throw new ApiError(401, "invalid_identity", "Оберіть демонстраційного користувача.");
  const get = <T>(path: string) => request<T>(path, "GET", actorId);
  const post = <T>(path: string, body?: unknown) => request<T>(path, "POST", actorId, body);
  const orderPath = (id: string) => `/orders/${encodeURIComponent(id)}`;
  const action = (id: string, name: string, body?: unknown) => post<Order>(`${orderPath(id)}/${name}`, body);

  return {
    getHelpers: () => get<Helper[]>("/helpers"),
    getMyHelperProfile: () => get<Helper>("/helpers/me"),
    getOrders: () => get<Order[]>("/orders"),
    getOrder: (id: string) => get<Order>(orderPath(id)),
    createOrder: (input: CreateOrderInput) => post<Order>("/orders", input),
    getMatches: (id: string) => get<MatchResult[]>(`${orderPath(id)}/matches`),
    assignHelper: (id: string, helperId: string) => action(id, "assign", { helperId }),
    acceptOrder: (id: string) => action(id, "accept"),
    depart: (id: string) => action(id, "depart"),
    arrive: (id: string) => action(id, "arrive"),
    complete: (id: string) => action(id, "complete"),
    cancel: (id: string) => action(id, "cancel"),
    submitReceipt: (id: string, receipt: Pick<Receipt, "url" | "amount">) => action(id, "receipt", receipt),
    confirmDemoPayment: (id: string) => action(id, "payment-confirmation"),
    submitReview: (id: string, review: Review) => action(id, "review", review),
  };
}
