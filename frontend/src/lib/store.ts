/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Integrate server data while preserving the local demo.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useSyncExternalStore } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, Order, Receipt, Review } from "./types";

/**
 * Dual-mode шар даних.
 *  • cloud — Supabase (таблиця orders + Realtime postgres_changes + Storage «receipts»),
 *    вмикається, якщо задані VITE_SUPABASE_URL і VITE_SUPABASE_ANON_KEY.
 *  • local — localStorage + подія `storage` (синхронізація вкладок одного браузера).
 *    Працює за замовчуванням і як фолбек, якщо Supabase недоступний.
 */

const LS_KEY = "yekomu.orders.v2";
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
    return raw ? (JSON.parse(raw) as Order[]) : [];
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
  helper_id: string | null;
  category: Category;
  address: string;
  preferred_time: string;
  comment: string | null;
  status: Order["status"];
  created_at: string;
  accepted_at: string | null;
  arrived_at: string | null;
  completed_at: string | null;
  receipt_url: string | null;
  receipt_amount: number | string | null;
  receipt_uploaded_at: string | null;
  paid_at: string | null;
  rating: number | null;
  review_tags: string[] | null;
  review_comment: string | null;
};

function fromRow(r: Row): Order {
  return {
    id: r.id,
    ordererId: r.orderer_id,
    ordererName: r.orderer_name,
    helperId: r.helper_id,
    category: r.category,
    address: r.address,
    preferredTime: r.preferred_time,
    comment: r.comment ?? "",
    status: r.status,
    createdAt: r.created_at,
    acceptedAt: r.accepted_at,
    arrivedAt: r.arrived_at,
    completedAt: r.completed_at,
    receipt: r.receipt_url
      ? {
          url: r.receipt_url,
          amount: Number(r.receipt_amount ?? 0),
          uploadedAt: r.receipt_uploaded_at ?? r.created_at,
        }
      : null,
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
  if ("ordererName" in p) r.orderer_name = p.ordererName;
  if ("helperId" in p) r.helper_id = p.helperId ?? null;
  if ("category" in p) r.category = p.category;
  if ("address" in p) r.address = p.address;
  if ("preferredTime" in p) r.preferred_time = p.preferredTime;
  if ("comment" in p) r.comment = p.comment;
  if ("status" in p) r.status = p.status;
  if ("createdAt" in p) r.created_at = p.createdAt;
  if ("acceptedAt" in p) r.accepted_at = p.acceptedAt ?? null;
  if ("arrivedAt" in p) r.arrived_at = p.arrivedAt ?? null;
  if ("completedAt" in p) r.completed_at = p.completedAt ?? null;
  if ("receipt" in p) {
    r.receipt_url = p.receipt?.url ?? null;
    r.receipt_amount = p.receipt?.amount ?? null;
    r.receipt_uploaded_at = p.receipt?.uploadedAt ?? null;
  }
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
  orders = sortDesc((data as Row[]).map(fromRow));
  ready = true;
  emit();

  sb.channel("orders-feed")
    .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
      if (payload.eventType === "DELETE") {
        const id = (payload.old as Partial<Row>).id;
        orders = orders.filter((o) => o.id !== id);
      } else {
        upsertLocalCache(fromRow(payload.new as Row));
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
  ordererName: string;
  category: Category;
  address: string;
  preferredTime: string;
  comment: string;
}

export async function createOrder(input: NewOrder): Promise<Order> {
  start();
  await boot;
  const order: Order = {
    id: crypto.randomUUID(),
    helperId: null,
    status: "open",
    createdAt: new Date().toISOString(),
    acceptedAt: null,
    arrivedAt: null,
    completedAt: null,
    receipt: null,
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

/** Стиснення фото чека (≤1000px, JPEG) — щоб влазило у localStorage і швидко вантажилось. */
async function compressImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/jpeg", 0.72),
  );
}

const blobToDataUrl = (b: Blob) =>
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
