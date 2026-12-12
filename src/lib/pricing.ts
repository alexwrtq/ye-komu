import type { Pricing } from "./types";

/**
 * Зональні тарифи за GPS-дистанцією помічник → отримувач (гаверсинус).
 *  • Покупки по чеку відшкодовуються 1:1, без націнки.
 *  • Чайові — 100% помічнику.
 *  • Підписка «Спокій за батьків»: 499 ₴/міс, 3 візити.
 *    Зони 1–2 (≤ 3,5 км) — 0 ₴ для замовника (помічник отримує повну виплату).
 *    Зони 3–4 — списується візит + прозора доплата за дальній виїзд (+45 / +95 ₴).
 */

export const ZONES = [
  { zone: 1, name: "Поруч", maxKm: 1.5, client: 160, helper: 120, surcharge: 0 },
  { zone: 2, name: "Середня дистанція", maxKm: 3.5, client: 195, helper: 150, surcharge: 0 },
  { zone: 3, name: "Інший район", maxKm: 6, client: 240, helper: 185, surcharge: 45 },
  { zone: 4, name: "Передмістя", maxKm: Infinity, client: 290, helper: 225, surcharge: 95 },
] as const;

export const SUBSCRIPTION = { name: "Спокій за батьків", price: 499, visits: 3, radiusKm: 3.5 } as const;

export function zoneFor(distanceKm: number) {
  return ZONES.find((z) => distanceKm <= z.maxKm) ?? ZONES[3];
}

export function priceFor(distanceKm: number, subscription: boolean): Pricing {
  const z = zoneFor(distanceKm);
  const base = {
    zone: z.zone,
    zoneName: z.name,
    distanceKm: Math.round(distanceKm * 10) / 10,
    helperPayout: z.helper,
    subscription,
  };
  if (!subscription) {
    return { ...base, clientPrice: z.client, platformFee: z.client - z.helper, surcharge: 0 };
  }
  // Підписка покриває послугу; поза 3,5 км — лише прозора доплата за дальній виїзд.
  return { ...base, clientPrice: z.surcharge, platformFee: 0, surcharge: z.surcharge };
}

export const uah = (n: number) => `${Math.round(n).toLocaleString("uk-UA")} ₴`;

/** Підпис ціни для карток: «160 ₴» або «0 ₴ · Підписка «Спокій»». */
export function priceLabel(p: Pricing) {
  if (!p.subscription) return uah(p.clientPrice);
  return p.surcharge ? `${uah(p.surcharge)} доплата · Підписка «Спокій»` : `0 ₴ · Підписка «Спокій»`;
}
