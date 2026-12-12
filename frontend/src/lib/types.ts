/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Integrate server data while preserving the local demo.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
export type Category = "groceries" | "errands" | "tech" | "company";

/**
 * open        — заявку створено, помічника ще немає
 * accepted    — помічника призначено (родич обрав або помічник взяв)
 * on_the_way  — помічник вирушив
 * arrived     — «Помічник на місці» (arrivedAt)
 * done        — візит завершено
 * cancelled   — скасовано родичем до виїзду
 */
export type OrderStatus = "open" | "accepted" | "on_the_way" | "arrived" | "done" | "cancelled";

export type Role = "relative" | "helper";

export interface Receipt {
  url: string;
  amount: number;
  uploadedAt: string;
}

export interface Review {
  rating: number;
  tags: string[];
  comment: string;
}

export interface Order {
  id: string;
  ordererId: string;
  ordererName: string;
  helperId: string | null;
  category: Category;
  address: string;
  preferredTime: string;
  comment: string;
  status: OrderStatus;
  createdAt: string;
  acceptedAt: string | null;
  arrivedAt: string | null;
  completedAt: string | null;
  receipt: Receipt | null;
  paidAt: string | null;
  review: Review | null;
}

export interface Helper {
  id: string;
  name: string;
  role: string;
  rating: number;
  visits: number;
  distanceKm: number;
  badges: string[];
  review: { author: string; text: string };
  phone: string;
  initials: string;
  hue: string;
}

export interface TgUser {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
}
