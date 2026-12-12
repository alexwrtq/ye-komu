import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { CircleAlert, LoaderCircle, LocateFixed, MapPin, Search, TriangleAlert } from "lucide-react";
import { loadLeaflet, OSM_ATTR, OSM_TILES } from "@/components/MapView";
import { ZHYTOMYR_CENTER } from "@/lib/data";
import { formatAddress, isInZhytomyr, parseAddress, reverse, suggest, type AddressHit } from "@/lib/geocoding";
import { getPosition } from "@/lib/location";
import { haptic } from "@/lib/telegram";
import type { LatLng } from "@/lib/types";

export interface PickedAddress {
  address: string;
  accessNotes: string;
  coords: LatLng;
  inCity: boolean;
  hasHouse: boolean;
}

/**
 * Гібридний вибір адреси: пошук з автопідказками (Photon + офлайн-кеш) АБО булавка на карті.
 * Булавка нерухома в центрі — користувач рухає карту під неї; на moveend — зворотний геокодинг.
 * Номер будинку і «Квартира / Під'їзд / Домофон» — окремі поля, які завжди можна виправити.
 */
export function AddressPinPicker({
  initial,
  showErrors,
  onChange,
}: {
  initial: { address: string; accessNotes: string; coords: LatLng | null };
  showErrors: boolean;
  onChange: (v: PickedAddress) => void;
}) {
  const parsed = parseAddress(initial.address);
  const [street, setStreet] = useState(parsed.street);
  const [house, setHouse] = useState(parsed.house);
  const [apt, setApt] = useState(initial.accessNotes || parsed.apt);
  const [coords, setCoords] = useState<LatLng>(initial.coords ?? ZHYTOMYR_CENTER);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<AddressHit[]>([]);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const skipReverse = useRef(false);
  const revTimer = useRef<number | null>(null);
  const houseRef = useRef(house);
  houseRef.current = house;

  const inCity = isInZhytomyr(coords);
  const hasHouse = house.trim().length > 0;

  // Віддаємо батькові актуальне значення.
  useEffect(() => {
    onChange({ address: formatAddress(street, house), accessNotes: apt.trim(), coords, inCity, hasHouse });
  }, [street, house, apt, coords.lat, coords.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Карта з нерухомою булавкою.
  useEffect(() => {
    let disposed = false;
    loadLeaflet().then((L) => {
      if (disposed || !box.current) return;
      const map = L.map(box.current, { zoomControl: false, fadeAnimation: false, zoomAnimation: false, markerZoomAnimation: false }).setView([coords.lat, coords.lng], 16);
      L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: OSM_ATTR, subdomains: "abc" }).addTo(map);
      map.on("moveend", () => {
        const c = map.getCenter();
        const next = { lat: c.lat, lng: c.lng };
        setCoords(next);
        if (skipReverse.current) {
          skipReverse.current = false;
          return;
        }
        if (revTimer.current) clearTimeout(revTimer.current);
        // Nominatim: ≤ 1 запит/с — дебаунс
        revTimer.current = window.setTimeout(async () => {
          if (!isInZhytomyr(next)) return;
          setResolving(true);
          const r = await reverse(next);
          setResolving(false);
          if (r) {
            setStreet(r.street);
            if (r.house || !houseRef.current) setHouse(r.house);
          }
        }, 700);
      });
      mapRef.current = map;
      setTimeout(() => {
        if (mapRef.current === map) map.invalidateSize({ animate: false });
      }, 150);
    });
    return () => {
      disposed = true;
      if (revTimer.current) clearTimeout(revTimer.current);
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Автопідказки.
  useEffect(() => {
    if (query.trim().length < 2) {
      setHits([]);
      return;
    }
    let alive = true;
    const t = setTimeout(async () => {
      const r = await suggest(query);
      if (alive) setHits(r);
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);

  function pick(h: AddressHit) {
    haptic.select();
    setStreet(h.street);
    if (h.house) setHouse(h.house);
    setQuery("");
    setHits([]);
    skipReverse.current = true;
    mapRef.current?.setView([h.lat, h.lng], 17, { animate: false });
    setCoords({ lat: h.lat, lng: h.lng });
  }

  async function locateMe() {
    setLocating(true);
    try {
      const p = await getPosition();
      mapRef.current?.setView([p.lat, p.lng], 17, { animate: false });
    } catch {
      /* тихо — користувач може посунути карту вручну */
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="grid gap-3">
      {/* Пошук */}
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3" />
        <input
          className="field !pl-10"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Пошук: Київська 45"
          aria-label="Пошук адреси"
          autoComplete="off"
        />
        {hits.length > 0 && (
          <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-[700] overflow-hidden rounded-[16px] border border-wash/12 bg-sheet shadow-xl">
            {hits.map((h, i) => (
              <li key={`${h.label}-${i}`}>
                <button type="button" onClick={() => pick(h)} className="flex w-full items-center gap-2 px-3.5 py-3 text-left text-[14px] hover:bg-wash/6">
                  <MapPin size={14} className="shrink-0 text-accent" />
                  <span className="min-w-0 flex-1 truncate">{h.label}</span>
                  {h.source === "offline" && <span className="text-[11px] text-ink-3">офлайн</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Карта з булавкою */}
      <div className={`map-box ${showErrors && !inCity ? "has-error" : ""}`} style={{ height: 220, width: "100%" }}>
        <div ref={box} style={{ height: "100%", width: "100%" }} />
        <svg
          width="34"
          height="44"
          viewBox="0 0 34 44"
          className="pointer-events-none absolute top-1/2 left-1/2 z-[600] drop-shadow-lg"
          style={{ transform: "translate(-50%, -100%)" }}
          aria-hidden
        >
          <path d="M17 0C7.6 0 0 7.4 0 16.6 0 29 17 44 17 44s17-15 17-27.4C34 7.4 26.4 0 17 0Z" fill="#0137FC" />
          <circle cx="17" cy="16.5" r="6.5" fill="#fff" />
        </svg>
        <button
          type="button"
          onClick={locateMe}
          className="absolute top-2 right-2 z-[600] grid size-9 place-items-center rounded-full bg-sheet text-accent shadow-md"
          aria-label="Моє місцезнаходження"
        >
          {locating ? <LoaderCircle size={16} className="animate-spin" /> : <LocateFixed size={16} />}
        </button>
        {resolving && (
          <div className="absolute top-2 left-2 z-[600] flex items-center gap-1.5 rounded-full bg-sheet px-2.5 py-1 text-[12px] text-ink-2 shadow">
            <LoaderCircle size={12} className="animate-spin" /> Визначаємо адресу…
          </div>
        )}
      </div>
      <p className="-mt-1 text-[12px] text-ink-3">Посуньте карту так, щоб булавка стояла на будинку.</p>

      {showErrors && !inCity && (
        <p className="flex items-start gap-1.5 text-[13px] font-medium text-err-ink">
          <CircleAlert size={15} className="mt-0.5 shrink-0" /> Булавка за межами Житомира — сервіс поки працює лише в місті.
        </p>
      )}

      <label className="grid gap-1.5">
        <span className="section-label">Вулиця</span>
        <input className="field" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="вул. Київська" />
      </label>
      <div className="grid grid-cols-[110px_1fr] gap-2">
        <label className="grid min-w-0 gap-1.5">
          <span className="section-label">Номер будинку</span>
          <input
            className="field"
            value={house}
            onChange={(e) => setHouse(e.target.value)}
            placeholder="45"
          />
        </label>
        <label className="grid min-w-0 gap-1.5">
          <span className="section-label">Квартира / Під'їзд / Домофон</span>
          <input className="field" value={apt} onChange={(e) => setApt(e.target.value)} placeholder="кв. 12, 2 під'їзд, 45К" />
        </label>
      </div>
      {showErrors && !hasHouse && (
        <p className="flex items-start gap-1.5 text-[13px] text-warn-ink">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" /> Не вказано номер будинку — помічнику буде важче знайти адресу.
        </p>
      )}
    </div>
  );
}
