import type { Order } from "./types";

export const ACTIVE_STATUSES: Order["status"][] = ["open", "accepted", "on_the_way", "arrived"];

/** Активна заявка замовника: ще в роботі, або виконана, але без відгуку. */
export function isCustomerActive(o: Order) {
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

export function timeAgo(iso: string) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 1) return "щойно";
  if (min < 60) return `${min} хв тому`;
  const h = Math.round(min / 60);
  return `${h} год тому`;
}

export const HELPER_ACTIVE: Order["status"][] = ["accepted", "on_the_way", "arrived"];
