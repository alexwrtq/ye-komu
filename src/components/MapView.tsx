import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { distanceM, formatDistance } from "@/lib/location";
import type { LatLng } from "@/lib/types";

/**
 * Карта на Leaflet + растрові тайли OpenStreetMap (без WebGL — стабільно у WebView Telegram).
 * Світла тема — оригінальні тайли OSM, темна — ті самі тайли з CSS-фільтром (--map-filter).
 * Leaflet і його CSS вантажаться лише на клієнті при першому показі карти.
 */

let leafletP: Promise<typeof Leaflet> | null = null;
export function loadLeaflet() {
  leafletP ??= Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]).then(([m]) => m.default ?? m);
  return leafletP;
}

export const OSM_TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/** Пішки містом ≈ 90 м/хв → «~7 хв». */
export const etaMin = (m: number) => Math.max(1, Math.round(m / 90));

const HOME_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M12 3 2 12h3v9h5v-6h4v6h5v-9h3z"/></svg>';
const HELPER_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8z"/></svg>';

export function OrderMap({
  home,
  homeLabel,
  helper,
  helperName,
  arrived = false,
  height = 240,
}: {
  home: LatLng;
  homeLabel: string;
  helper: LatLng | null;
  helperName?: string;
  arrived?: boolean;
  height?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);
  const helperMarker = useRef<Leaflet.Marker | null>(null);
  const shown = useRef<LatLng | null>(null);
  const anim = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  // Ініціалізація карти (лише клієнт).
  useEffect(() => {
    let disposed = false;
    loadLeaflet()
      .then((L) => {
        if (disposed || !box.current) return;
        LRef.current = L;
        const map = L.map(box.current, { zoomControl: false, attributionControl: true, fadeAnimation: false, zoomAnimation: false, markerZoomAnimation: false }).setView([home.lat, home.lng], 15);
        L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTR, subdomains: "abc" })
          .on("tileerror", () => setFailed(true))
          .on("tileload", () => setFailed(false))
          .addTo(map);
        L.marker([home.lat, home.lng], {
          icon: L.divIcon({ className: "", html: `<div class="map-pin map-pin--home">${HOME_SVG}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }),
          keyboard: false,
        })
          .bindTooltip(homeLabel, { direction: "top", offset: [0, -16], className: "map-label" })
          .addTo(map);
        mapRef.current = map;
        // Контейнер міг змінити розмір після монтування (анімація, згорнута секція).
        setTimeout(() => {
          if (mapRef.current === map) map.invalidateSize({ animate: false });
        }, 150);
        setReady(true);
      })
      .catch((e) => {
        console.warn("[map]", e);
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      if (anim.current) cancelAnimationFrame(anim.current);
      mapRef.current?.remove();
      mapRef.current = null;
      helperMarker.current = null;
      shown.current = null;
    };
  }, [home.lat, home.lng, homeLabel]);

  // Маркер помічника: плавний твін між оновленнями координат + підпис «Ім'я · 650 м · ~7 хв».
  useEffect(() => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;
    if (!helper) {
      helperMarker.current?.remove();
      helperMarker.current = null;
      shown.current = null;
      return;
    }
    const label = (p: LatLng) => {
      const d = distanceM(p, home);
      const who = helperName?.split(" ")[0] ?? "Помічник";
      return arrived || d < 60 ? `${who} · на місці` : `${who} · ${formatDistance(d)} · ~${etaMin(d)} хв`;
    };

    if (!helperMarker.current) {
      helperMarker.current = L.marker([helper.lat, helper.lng], {
        icon: L.divIcon({ className: "", html: `<div class="map-pin map-pin--helper">${HELPER_SVG}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }),
        keyboard: false,
        zIndexOffset: 500,
      })
        .bindTooltip(label(helper), { permanent: true, direction: "top", offset: [0, -18], className: "map-label" })
        .addTo(map);
      shown.current = helper;
      map.fitBounds(L.latLngBounds([home.lat, home.lng], [helper.lat, helper.lng]), { padding: [48, 48], maxZoom: 16, animate: false });
      return;
    }

    const from = shown.current ?? helper;
    const to = helper;
    if (anim.current) cancelAnimationFrame(anim.current);
    const t0 = performance.now();
    const dur = 900;
    const step = (now: number) => {
      if (mapRef.current !== map) return; // карту вже знято
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const p = { lat: from.lat + (to.lat - from.lat) * e, lng: from.lng + (to.lng - from.lng) * e };
      helperMarker.current?.setLatLng([p.lat, p.lng]).setTooltipContent(label(p));
      shown.current = p;
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [ready, helper?.lat, helper?.lng, arrived, helperName]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="map-box" style={{ height, width: "100%" }}>
      <div ref={box} style={{ height: "100%", width: "100%" }} />
      {failed && (
        <div className="pointer-events-none absolute inset-x-2 bottom-2 z-[500] rounded-[10px] bg-sheet/90 px-3 py-1.5 text-center text-[12px] text-ink-2">
          Тайли карти недоступні — перевірте інтернет
        </div>
      )}
    </div>
  );
}
