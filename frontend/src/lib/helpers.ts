/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Integrate server data while preserving the local demo.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import type { Order } from "./types";

export const ACTIVE_STATUSES: Order["status"][] = ["open", "accepted", "on_the_way", "arrived"];

/** Активна заявка родича: ще в роботі, або виконана, але без відгуку/оплати. */
export function isRelativeActive(o: Order) {
  if (ACTIVE_STATUSES.includes(o.status)) return true;
  return o.status === "done" && !o.review;
}

export const canCancel = (o: Order) => o.status === "open" || o.status === "accepted";

export function formatTime(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" });
}

export function formatUAH(n: number) {
  return `${n.toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} грн`;
}

/** Детермінована «відстань» до адреси для демо-стрічки помічника. */
export function pseudoDistance(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return (0.3 + (h % 23) / 10).toFixed(1).replace(".", ",");
}

export function timeAgo(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "щойно";
  if (min < 60) return `${min} хв тому`;
  const h = Math.round(min / 60);
  return `${h} год тому`;
}
