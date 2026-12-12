import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CATEGORIES } from "./data";
import type { Category, ChatMessage, Order, Receipt, Review } from "./types";

/**
 * Dual-mode шар даних.
 *  • cloud — Supabase (таблиця orders + Realtime postgres_changes + Storage «receipts»),
 *    вмикається, якщо задані VITE_SUPABASE_URL і VITE_SUPABASE_ANON_KEY.
 *  • local — localStorage + подія `storage` (синхронізація вкладок одного браузера).
 *    Працює за замовчуванням і як фолбек, якщо Supabase недоступний.
 */

const LS_KEY = "yekomu.orders.v4";
const BUCKET = "receipts";

const SB_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

type Mode = "cloud" | "local";

let mode: Mode = SB_URL && SB_KEY ? "cloud" : "local";
let sb: SupabaseClient | null = null;
let orders: Order[] = [];
let ready = false;
let started = false;
let boot: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const sortDesc = (list: Order[]) =>
  [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/* ───────────── local mode ───────────── */

function readLocal(): Order[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    const list = raw ? (JSON.parse(raw) as Order[]) : [];
    return list.filter((o) => o && o.recipient && o.category in CATEGORIES);
  } catch {
    return [];
  }
}
function writeLocal(list: Order[]) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn("[store] localStorage write failed", e);
  }
}

function startLocal() {
  orders = sortDesc(readLocal());
  ready = true;
  window.addEventListener("storage", (e) => {
    if (e.key === LS_KEY) {
      orders = sortDesc(readLocal());
      emit();
    }
  });
  emit();
}

/* ───────────── cloud mode ───────────── */

type Row = {
  id: string;
  orderer_id: string;
  orderer_name: string;
  customer: Order["customer"] | null;
  recipient: Order["recipient"] | null;
  helper: Order["helper"];
  helper_id: string | null;
  category: Category;
  address: string;
  preferred_time: string;
  comment: string | null;
  status: Order["status"];
  created_at: string;
  accepted_at: string | null;
  arrived_at: string | null;
  arrival: Order["arrival"];
  helper_last_coords: Order["helperLastCoords"];
  completed_at: string | null;
  receipt_url: string | null;
  receipt_amount: number | string | null;
  receipt_uploaded_at: string | null;
  tip_amount: number | string | null;
  subscription: boolean | null;
  pricing: Order["pricing"];
  chat: ChatMessage[] | null;
  paid_at: string | null;
  rating: number | null;
  review_tags: string[] | null;
  review_comment: string | null;
};

function fromRow(r: Row): Order | null {
  if (!r.recipient || !(r.category in CATEGORIES)) return null; // старі рядки пропускаємо
  return {
    id: r.id,
    ordererId: r.orderer_id,
    customer: r.customer ?? { name: r.orderer_name, origin: "" },
    recipient: r.recipient,
    helper: r.helper,
    category: r.category,
    preferredTime: r.preferred_time,
    comment: r.comment ?? "",
    status: r.status,
    createdAt: r.created_at,
    acceptedAt: r.accepted_at,
    arrivedAt: r.arrived_at,
    arrival: r.arrival,
    helperLastCoords: r.helper_last_coords,
    completedAt: r.completed_at,
    receipt: r.receipt_url
      ? {
          url: r.receipt_url,
          amount: Number(r.receipt_amount ?? 0),
          uploadedAt: r.receipt_uploaded_at ?? r.created_at,
        }
      : null,
    tipAmount: Number(r.tip_amount ?? 0),
    subscription: !!r.subscription,
    pricing: r.pricing ?? null,
    chat: r.chat ?? [],
    paidAt: r.paid_at,
    review: r.rating
      ? { rating: r.rating, tags: r.review_tags ?? [], comment: r.review_comment ?? "" }
      : null,
  };
}

function toRow(p: Partial<Order>): Partial<Row> {
  const r: Partial<Row> = {};
  if ("id" in p) r.id = p.id;
  if ("ordererId" in p) r.orderer_id = p.ordererId;
  if ("customer" in p) {
    r.customer = p.customer ?? null;
    r.orderer_name = p.customer?.name ?? "";
  }
  if ("recipient" in p) {
    r.recipient = p.recipient ?? null;
    r.address = p.recipient?.address ?? "";
  }
  if ("helper" in p) {
    r.helper = p.helper ?? null;
    r.helper_id = p.helper?.id ?? null;
  }
  if ("category" in p) r.category = p.category;
  if ("preferredTime" in p) r.preferred_time = p.preferredTime;
  if ("comment" in p) r.comment = p.comment;
  if ("status" in p) r.status = p.status;
  if ("createdAt" in p) r.created_at = p.createdAt;
  if ("acceptedAt" in p) r.accepted_at = p.acceptedAt ?? null;
  if ("arrivedAt" in p) r.arrived_at = p.arrivedAt ?? null;
  if ("arrival" in p) r.arrival = p.arrival ?? null;
  if ("helperLastCoords" in p) r.helper_last_coords = p.helperLastCoords ?? null;
  if ("completedAt" in p) r.completed_at = p.completedAt ?? null;
  if ("receipt" in p) {
    r.receipt_url = p.receipt?.url ?? null;
    r.receipt_amount = p.receipt?.amount ?? null;
    r.receipt_uploaded_at = p.receipt?.uploadedAt ?? null;
  }
  if ("tipAmount" in p) r.tip_amount = p.tipAmount ?? 0;
  if ("subscription" in p) r.subscription = !!p.subscription;
  if ("pricing" in p) r.pricing = p.pricing ?? null;
  if ("chat" in p) r.chat = p.chat ?? [];
  if ("paidAt" in p) r.paid_at = p.paidAt ?? null;
  if ("review" in p) {
    r.rating = p.review?.rating ?? null;
    r.review_tags = p.review?.tags ?? [];
    r.review_comment = p.review?.comment ?? null;
  }
  return r;
}

function upsertLocalCache(o: Order) {
  const i = orders.findIndex((x) => x.id === o.id);
  orders = sortDesc(i === -1 ? [o, ...orders] : orders.map((x) => (x.id === o.id ? o : x)));
}

async function startCloud() {
  const { createClient } = await import("@supabase/supabase-js");
  sb = createClient(SB_URL!, SB_KEY!, { auth: { persistSession: false } });
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString();
  const { data, error } = await sb
    .from("orders")
    .select("*")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.warn("[store] Supabase unavailable, falling back to localStorage:", error.message);
    mode = "local";
    sb = null;
    startLocal();
    return;
  }
  orders = sortDesc((data as Row[]).map(fromRow).filter((o): o is Order => o !== null));
  ready = true;
  emit();

  sb.channel("orders-feed")
    .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
      if (payload.eventType === "DELETE") {
        const id = (payload.old as Partial<Row>).id;
        orders = orders.filter((o) => o.id !== id);
      } else {
        const o = fromRow(payload.new as Row);
        if (o) upsertLocalCache(o);
      }
      emit();
    })
    .subscribe();
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (mode === "cloud") boot = startCloud();
  else startLocal();
}

/* ───────────── public API ───────────── */

export const getMode = () => mode;

const snapshot = () => orders;
const readySnapshot = () => ready;
const subscribe = (cb: () => void) => {
  start();
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export function useOrders(): Order[] {
  return useSyncExternalStore(subscribe, snapshot, () => []);
}
export function useStoreReady(): boolean {
  return useSyncExternalStore(subscribe, readySnapshot, () => false);
}
export function useOrder(id: string | undefined): Order | null {
  const list = useOrders();
  return id ? (list.find((o) => o.id === id) ?? null) : null;
}

export interface NewOrder {
  ordererId: string;
  customer: Order["customer"];
  recipient: Order["recipient"];
  category: Category;
  preferredTime: string;
  comment: string;
  subscription: boolean;
}

export async function createOrder(input: NewOrder): Promise<Order> {
  start();
  await boot;
  const order: Order = {
    id: crypto.randomUUID(),
    helper: null,
    status: "open",
    createdAt: new Date().toISOString(),
    acceptedAt: null,
    arrivedAt: null,
    arrival: null,
    helperLastCoords: null,
    completedAt: null,
    receipt: null,
    pricing: null,
    chat: [],
    tipAmount: 0,
    paidAt: null,
    review: null,
    ...input,
  };
  upsertLocalCache(order);
  emit();
  if (mode === "cloud" && sb) {
    const { error } = await sb.from("orders").insert(toRow(order));
    if (error) throw new Error(error.message);
  } else {
    writeLocal(orders);
  }
  return order;
}

export async function updateOrder(id: string, patch: Partial<Order>): Promise<void> {
  start();
  await boot;
  const current = orders.find((o) => o.id === id);
  if (!current) return;
  upsertLocalCache({ ...current, ...patch });
  emit();
  if (mode === "cloud" && sb) {
    const { error } = await sb.from("orders").update(toRow(patch)).eq("id", id);
    if (error) throw new Error(error.message);
  } else {
    writeLocal(orders);
  }
}

/** Додати повідомлення в чат заявки (синхронізується як і решта полів). */
export async function sendChat(id: string, from: ChatMessage["from"], text: string) {
  const o = orders.find((x) => x.id === id);
  if (!o || !text.trim()) return;
  await updateOrder(id, { chat: [...o.chat, { from, text: text.trim(), at: new Date().toISOString() }] });
}

/** Стиснення фото чека (≤1000px, JPEG) — щоб влазило у localStorage і швидко вантажилось. */
export async function compressImage(file: Blob, maxSide = 1000): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/jpeg", 0.72),
  );
}

export const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** Завантажити фото чека (або демо-чек, якщо file === null). Повертає URL. */
export async function uploadReceiptImage(orderId: string, file: File | null, demoUrl: string): Promise<string> {
  if (!file) return demoUrl;
  await boot;
  const blob = await compressImage(file);
  if (mode === "cloud" && sb) {
    const path = `${orderId}/${Date.now()}.jpg`;
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
    if (!error) return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    console.warn("[store] Storage upload failed, inlining image:", error.message);
  }
  return blobToDataUrl(blob);
}

export type { Receipt, Review };
