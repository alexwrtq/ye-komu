import { ZHYTOMYR_CENTER } from "./data";
import { getProfile } from "./session";
import { tg } from "./telegram";
import type { GeoSource, LatLng } from "./types";

/**
 * Каскад джерел координат (лише клієнт):
 *  1. Telegram.WebApp.LocationManager (Bot API 8.0+): init → isLocationAvailable → getLocation(cb)
 *  2. navigator.geolocation.getCurrentPosition
 *  3. Демо-GPS (Житомир) — перемикач у профілі, для презентації на сцені
 */

interface TgLocationData {
  latitude: number;
  longitude: number;
  horizontal_accuracy?: number | null;
}
interface TgLocationManager {
  isInited: boolean;
  isLocationAvailable: boolean;
  isAccessRequested: boolean;
  isAccessGranted: boolean;
  init(cb?: () => void): void;
  getLocation(cb: (data: TgLocationData | null) => void): void;
  openSettings(): void;
}

export interface Position extends LatLng {
  accuracy: number | null;
  source: GeoSource;
}

export class LocationError extends Error {
  constructor(
    public reason: "denied" | "unavailable" | "timeout",
    message: string,
  ) {
    super(message);
  }
}

function manager(): TgLocationManager | null {
  const wa = tg();
  if (!wa) return null;
  try {
    if (!wa.isVersionAtLeast("8.0")) return null;
  } catch {
    return null;
  }
  return (wa as unknown as { LocationManager?: TgLocationManager }).LocationManager ?? null;
}

function initManager(lm: TgLocationManager): Promise<void> {
  if (lm.isInited) return Promise.resolve();
  return new Promise((resolve) => {
    const wa = tg()!;
    const done = () => {
      wa.offEvent("locationManagerUpdated", done);
      resolve();
    };
    wa.onEvent("locationManagerUpdated", done);
    lm.init(done);
    setTimeout(done, 3000); // старі клієнти можуть не надіслати подію
  });
}

/** Невеликий зсув від цілі — щоб демо-чек-ін виглядав правдоподібно (~30–60 м). */
function demoNear(target?: LatLng): Position {
  const base = target ?? ZHYTOMYR_CENTER;
  const jitter = () => (Math.random() - 0.5) * 0.0008;
  return { lat: base.lat + jitter(), lng: base.lng + jitter(), accuracy: 15, source: "demo" };
}

function browserPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new LocationError("unavailable", "Геолокація недоступна на цьому пристрої"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, source: "browser" }),
      (e) =>
        reject(
          e.code === e.PERMISSION_DENIED
            ? new LocationError("denied", "Доступ до геолокації заборонено")
            : e.code === e.TIMEOUT
              ? new LocationError("timeout", "Не вдалося визначити місце вчасно")
              : new LocationError("unavailable", "Геолокація недоступна"),
        ),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  });
}

/**
 * Отримати поточні координати.
 * @param target — адреса отримувача (для демо-GPS ставимо помічника поруч з нею)
 */
export async function getPosition(target?: LatLng): Promise<Position> {
  if (getProfile().demoGps) return demoNear(target);

  const lm = manager();
  if (lm) {
    await initManager(lm);
    if (lm.isLocationAvailable) {
      const data = await new Promise<TgLocationData | null>((res) => lm.getLocation(res));
      if (data) {
        return {
          lat: data.latitude,
          lng: data.longitude,
          accuracy: data.horizontal_accuracy ?? null,
          source: "telegram",
        };
      }
      if (lm.isAccessRequested && !lm.isAccessGranted) {
        throw new LocationError("denied", "Доступ до геолокації в Telegram вимкнено");
      }
    }
  }
  return browserPosition();
}

/** Відкрити налаштування доступу до геолокації в Telegram (якщо користувач відмовив). */
export function openLocationSettings(): boolean {
  const lm = manager();
  if (lm?.isInited && lm.isAccessRequested && !lm.isAccessGranted) {
    lm.openSettings();
    return true;
  }
  return false;
}

/** Відстань за формулою гаверсинуса, у метрах. */
export function distanceM(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m)} м`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} км`;
}

/** Межа, в якій чек-ін вважаємо «GPS підтверджено». */
export const ARRIVAL_RADIUS_M = 250;

export const SOURCE_LABEL: Record<GeoSource, string> = {
  telegram: "Telegram",
  browser: "браузер",
  demo: "демо-GPS",
};
