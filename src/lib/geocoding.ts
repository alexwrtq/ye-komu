import { ZHYTOMYR_BOUNDS, ZHYTOMYR_CENTER } from "./data";
import type { LatLng } from "./types";

/**
 * Геокодинг адрес Житомира:
 *  • автопідказки — Photon (komoot), зміщені до центру Житомира;
 *  • зворотний геокодинг булавки — Nominatim (accept-language=uk);
 *  • офлайн-кеш 15 вулиць — працює без мережі (координати орієнтовні, ±200 м).
 * Nominatim: не частіше 1 запиту/с — у пікері виклик дебаунситься.
 */

export interface AddressHit extends LatLng {
  street: string;
  house: string;
  label: string;
  source: "offline" | "photon" | "nominatim";
}

const OFFLINE_STREETS: Array<[string, number, number]> = [
  ["вул. Київська", 50.256, 28.67],
  ["вул. Велика Бердичівська", 50.248, 28.664],
  ["вул. Михайлівська", 50.2545, 28.661],
  ["просп. Миру", 50.266, 28.684],
  ["вул. Перемоги", 50.262, 28.672],
  ["майдан Корольова", 50.254, 28.658],
  ["вул. Чуднівська", 50.252, 28.64],
  ["вул. Вітрука", 50.285, 28.63],
  ["вул. Покровська", 50.26, 28.65],
  ["вул. Хлібна", 50.258, 28.655],
  ["вул. Небесної Сотні", 50.256, 28.664],
  ["вул. Шевченка", 50.26, 28.662],
  ["вул. Пушкінська", 50.258, 28.667],
  ["просп. Незалежності", 50.24, 28.69],
  ["вул. Святослава Ріхтера", 50.266, 28.663],
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/(вулиця|вул\.?|проспект|просп\.?|майдан|пл\.?|площа)\s*/g, "")
    .replace(/[^a-zа-яіїєґ'0-9 ]/gi, "")
    .trim();

/** Розбирає «Київська 45» → вулиця + номер будинку. */
function splitHouse(q: string) {
  const m = q.match(/^(.*?)[,\s]+(\d+[а-яa-z]?(?:\/\d+)?)\s*$/i);
  return m ? { street: m[1]!.trim(), house: m[2]! } : { street: q.trim(), house: "" };
}

export function offlineSuggest(q: string): AddressHit[] {
  const { street, house } = splitHouse(q);
  const n = norm(street);
  if (n.length < 2) return [];
  return OFFLINE_STREETS.filter(([name]) => norm(name).includes(n))
    .slice(0, 5)
    .map(([name, lat, lng]) => ({
      lat,
      lng,
      street: name,
      house,
      label: `${name}${house ? `, ${house}` : ""}`,
      source: "offline" as const,
    }));
}

async function fetchJson<T>(url: string, ms = 5000): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: { name?: string; street?: string; housenumber?: string; city?: string; type?: string };
}

export async function suggest(q: string): Promise<AddressHit[]> {
  const offline = offlineSuggest(q);
  if (q.trim().length < 3) return offline;
  try {
    const url =
      `https://photon.komoot.io/api/?q=${encodeURIComponent(`${q} Житомир`)}` +
      `&lat=${ZHYTOMYR_CENTER.lat}&lon=${ZHYTOMYR_CENTER.lng}&limit=5`;
    const data = await fetchJson<{ features: PhotonFeature[] }>(url);
    const online = data.features
      .map((f): AddressHit => {
        const [lng, lat] = f.geometry.coordinates;
        const p = f.properties;
        const street = p.street ?? p.name ?? "";
        const house = p.housenumber ?? "";
        return { lat, lng, street, house, label: [street, house].filter(Boolean).join(", "), source: "photon" };
      })
      .filter((h) => h.street && isInZhytomyr(h));
    // офлайн-збіги лишаються першими — вони точно в межах міста
    const seen = new Set(offline.map((h) => h.label));
    return [...offline, ...online.filter((h) => !seen.has(h.label))].slice(0, 6);
  } catch {
    return offline;
  }
}

interface NominatimReverse {
  address?: { road?: string; pedestrian?: string; house_number?: string; city?: string; town?: string };
}

/** Найближча вулиця/будинок під булавкою. null — якщо мережа недоступна. */
export async function reverse(at: LatLng): Promise<{ street: string; house: string } | null> {
  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=uk` +
      `&lat=${at.lat.toFixed(6)}&lon=${at.lng.toFixed(6)}`;
    const data = await fetchJson<NominatimReverse>(url);
    const road = data.address?.road ?? data.address?.pedestrian ?? "";
    if (!road) return null;
    return { street: road, house: data.address?.house_number ?? "" };
  } catch {
    // офлайн: найближча вулиця з кешу
    let best = OFFLINE_STREETS[0]!;
    let bestD = Infinity;
    for (const s of OFFLINE_STREETS) {
      const d = (s[1] - at.lat) ** 2 + (s[2] - at.lng) ** 2;
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return bestD < 0.00012 ? { street: best[0], house: "" } : null;
  }
}

export function isInZhytomyr(p: LatLng) {
  const b = ZHYTOMYR_BOUNDS;
  return p.lat >= b.south && p.lat <= b.north && p.lng >= b.west && p.lng <= b.east;
}

/** «вул. Київська» + «45» → «м. Житомир, вул. Київська, 45». */
export function formatAddress(street: string, house: string) {
  const st = street.trim();
  return `м. Житомир, ${st}${house.trim() ? `, ${house.trim()}` : ""}`;
}

/** Зворотне до formatAddress — для редагування збереженої адреси. */
export function parseAddress(address: string): { street: string; house: string; apt: string } {
  const rest = address.replace(/^м\.\s*Житомир,?\s*/i, "");
  const parts = rest.split(",").map((x) => x.trim()).filter(Boolean);
  const aptIdx = parts.findIndex((p) => /^(кв|під|домофон)/i.test(p));
  const apt = aptIdx >= 0 ? parts.splice(aptIdx).join(", ") : "";
  const house = parts.length > 1 && /^\d/.test(parts[parts.length - 1]!) ? parts.pop()! : "";
  return { street: parts.join(", "), house, apt };
}
