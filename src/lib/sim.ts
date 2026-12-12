import { CATEGORIES, DEMO_RECEIPT_AMOUNT, DEMO_RECEIPT_URL } from "./data";
import { distanceM } from "./location";
import { updateOrder } from "./store";
import type { LatLng, Order } from "./types";

/**
 * Демо-симуляція для вбудованих помічників (Андрій, Марія, Софія).
 * Замовник обрав демо-помічника → статуси й рух на карті проходять самі:
 * прийнято → в дорозі (маркер рухається до будинку) → на місці (GPS) → чек → виконано.
 * Тайминги рахуються від acceptedAt, тож перезавантаження сторінки симуляцію не ламає.
 */

const STEP_S = { go: 5, arrive: 25, receipt: 31, done: 37 };
const busy = new Set<string>();
const manual = new Set<string>();

const lerp = (a: LatLng, b: LatLng, k: number): LatLng => ({
  lat: a.lat + (b.lat - a.lat) * k,
  lng: a.lng + (b.lng - a.lng) * k,
});

/** Точка «біля під'їзду» — ~35 м від центру будинку, щоб чек-ін виглядав реалістично. */
const doorstep = (home: LatLng): LatLng => ({ lat: home.lat + 0.00028, lng: home.lng - 0.0002 });

function arrivalPatch(o: Order): Partial<Order> {
  const at = doorstep(o.recipient.coords);
  const now = new Date().toISOString();
  return {
    status: "arrived",
    arrivedAt: now,
    arrival: { ...at, distanceM: Math.round(distanceM(at, o.recipient.coords)), source: "demo" },
    helperLastCoords: { ...at, at: now },
  };
}

export function tickDemo(orders: Order[], myId: string) {
  const now = Date.now();
  for (const o of orders) {
    if (o.ordererId !== myId || !o.helper?.demo || !o.acceptedAt || busy.has(o.id) || manual.has(o.id)) continue;
    if (!["accepted", "on_the_way", "arrived"].includes(o.status)) continue;
    const t = (now - new Date(o.acceptedAt).getTime()) / 1000;
    const needsReceipt = CATEGORIES[o.category].needsReceipt;
    let patch: Partial<Order> | null = null;

    if (o.status === "accepted" && t >= STEP_S.go) patch = { status: "on_the_way" };
    else if (o.status === "on_the_way") {
      if (t >= STEP_S.arrive) patch = arrivalPatch(o);
      else {
        // плавний рух від дому помічника до під'їзду отримувача
        const origin = startOf(o) ?? { lat: o.recipient.coords.lat - 0.006, lng: o.recipient.coords.lng - 0.004 };
        const k = Math.min(1, Math.max(0, (t - STEP_S.go) / (STEP_S.arrive - STEP_S.go)));
        const p = lerp(origin, doorstep(o.recipient.coords), k);
        patch = { helperLastCoords: { ...p, at: new Date().toISOString() } };
      }
    } else if (o.status === "arrived" && needsReceipt && !o.receipt && t >= STEP_S.receipt) {
      patch = { receipt: { url: DEMO_RECEIPT_URL, amount: DEMO_RECEIPT_AMOUNT, uploadedAt: new Date().toISOString() } };
    } else if (o.status === "arrived" && (o.receipt || !needsReceipt) && t >= STEP_S.done) {
      patch = { status: "done", completedAt: new Date().toISOString() };
    }

    if (patch) {
      busy.add(o.id);
      updateOrder(o.id, patch).finally(() => busy.delete(o.id));
    }
  }
}

/** Звідки помічник вирушив (запам'ятовуємо перші координати в дорозі). */
const origins = new Map<string, LatLng>();
function startOf(o: Order): LatLng | null {
  if (!origins.has(o.id) && o.helperLastCoords) origins.set(o.id, { lat: o.helperLastCoords.lat, lng: o.helperLastCoords.lng });
  return origins.get(o.id) ?? null;
}

/**
 * Кнопка «Симулювати рух до адреси (Демо)»: за ~7 с доводить маркер помічника до під'їзду
 * і вмикає статус «Помічник на місці». Працює для будь-якої заявки в дорозі.
 */
export async function simulateMove(o: Order, onStep?: (k: number) => void) {
  if (manual.has(o.id)) return;
  manual.add(o.id);
  try {
    const from: LatLng = o.helperLastCoords ?? {
      lat: o.recipient.coords.lat - 0.006,
      lng: o.recipient.coords.lng - 0.004,
    };
    const to = doorstep(o.recipient.coords);
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      await new Promise((r) => setTimeout(r, 850));
      const p = lerp(from, to, i / steps);
      await updateOrder(o.id, { helperLastCoords: { ...p, at: new Date().toISOString() } });
      onStep?.(i / steps);
    }
    await updateOrder(o.id, arrivalPatch(o));
  } finally {
    manual.delete(o.id);
  }
}
