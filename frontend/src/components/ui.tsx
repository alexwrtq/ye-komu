/**
 * OWNER: DEV 2 — Frontend / UI
 * TASK: FE-02
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish existing components, accessibility and helper/home screens.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useSyncExternalStore, type ReactNode } from "react";
import {
  BadgeCheck,
  Ambulance,
  Check,
  Phone,
  Send,
  ShieldCheck,
  Siren,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Helper, Order } from "@/lib/types";
import { haptic, openTgLink } from "@/lib/telegram";
import { CATEGORIES } from "@/lib/data";

/* ───────────── primitives ───────────── */

export function Glass({
  children,
  className = "",
  dense = false,
}: {
  children: ReactNode;
  className?: string;
  dense?: boolean;
}) {
  return <div className={`glass ${dense ? "glass--dense" : ""} p-3 ${className}`}>{children}</div>;
}

export function ScreenTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3 px-1">
      <div>
        <h1 className="font-display text-[22px] leading-tight font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-white">
      <Star size={size} className="fill-[#FBBF24] text-[#FBBF24]" />
      {value.toFixed(1).replace(".", ",")}
    </span>
  );
}

export function Avatar({ helper, size = 48 }: { helper: Helper; size?: number }) {
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br ${helper.hue} font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]`}
      style={{ width: size, height: size, fontSize: size * 0.34 }}
      aria-hidden
    >
      {helper.initials}
    </div>
  );
}

export function VerifiedBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_oklab,#10b981_16%,transparent)] px-2.5 py-1 text-[12px] font-medium text-[#6EE7B7]">
      <BadgeCheck size={13} />
      {children}
    </span>
  );
}

export function CategoryIcon({ category, size = 20 }: { category: Order["category"]; size?: number }) {
  const Icon = CATEGORIES[category].icon;
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-[14px] bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
      <Icon size={size} />
    </span>
  );
}

/* ───────────── stepper ───────────── */

const STEPS = ["Прийнято", "В дорозі", "Виконано"];

export function Stepper({ status }: { status: Order["status"] }) {
  const idx = status === "accepted" ? 0 : status === "on_the_way" || status === "arrived" ? 1 : status === "done" ? 2 : -1;
  return (
    <ol className="flex items-center gap-2" aria-label="Етапи візиту">
      {STEPS.map((label, i) => {
        const done = i <= idx;
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors ${
                done ? "bg-brand text-white" : "glass-inner text-ink-3"
              }`}
            >
              {done ? <Check size={14} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`text-[13px] font-semibold ${done ? "text-white" : "text-ink-3"}`}>{label}</span>
            {i < STEPS.length - 1 && (
              <span className={`h-[2px] flex-1 rounded-full ${i < idx ? "bg-brand" : "bg-white/12"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* ───────────── SOS ───────────── */

let sosOpen = false;
const sosListeners = new Set<() => void>();
const setSos = (v: boolean) => {
  sosOpen = v;
  sosListeners.forEach((l) => l());
};

export function SosButton() {
  return (
    <button
      type="button"
      className="btn-sos shrink-0"
      onClick={() => {
        haptic.warning();
        setSos(true);
      }}
      aria-label="SOS — екстрена допомога"
    >
      <Siren size={15} />
      SOS
    </button>
  );
}

export function SosSheet() {
  const open = useSyncExternalStore(
    (cb) => {
      sosListeners.add(cb);
      return () => sosListeners.delete(cb);
    },
    () => sosOpen,
    () => false,
  );
  if (!open) return null;
  const close = () => setSos(false);

  return (
    <>
      <div className="sheet-backdrop" onClick={close} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sos-title">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/20" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="sos-title" className="font-display text-[20px] font-semibold">
              Потрібна допомога?
            </h2>
            <p className="mt-1 text-[15px] text-ink-2">Зберігайте спокій. Оберіть, що зробити зараз.</p>
          </div>
          <button type="button" onClick={close} className="grid size-9 place-items-center rounded-full bg-white/10" aria-label="Закрити">
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-2.5">
          <a href="tel:112" className="flex items-center gap-3 rounded-[18px] bg-sos px-4 py-3.5 font-semibold text-white">
            <Siren size={20} />
            <span className="flex-1">Подзвонити 112</span>
            <span className="text-[13px] font-medium text-white/85">Єдиний номер</span>
          </a>
          <a href="tel:103" className="glass-inner flex items-center gap-3 px-4 py-3.5 font-semibold">
            <Ambulance size={20} className="text-[#FCA5A5]" />
            <span className="flex-1">Швидка допомога 103</span>
          </a>
          <button
            type="button"
            className="glass-inner flex items-center gap-3 px-4 py-3.5 text-left font-semibold"
            onClick={() => {
              haptic.success();
              toast.success("Координатор безпеки «Є кому» отримав сигнал і зв'яжеться з вами за 2 хвилини.", {
                description: "Демо-режим",
              });
              close();
            }}
          >
            <ShieldCheck size={20} className="text-accent" />
            <span className="flex-1">Координатор безпеки «Є кому»</span>
          </button>
          <button
            type="button"
            className="glass-inner flex items-center gap-3 px-4 py-3.5 text-left font-semibold"
            onClick={() => {
              const text =
                "⚠️ Сигнал із «Є кому»: під час візиту помічника потрібна ваша увага. Будь ласка, зателефонуйте мені якнайшвидше.";
              openTgLink(`https://t.me/share/url?url=${encodeURIComponent("https://t.me")}&text=${encodeURIComponent(text)}`);
              close();
            }}
          >
            <Send size={20} className="text-accent" />
            <span className="flex-1">Надіслати сигнал довіреній особі</span>
          </button>
        </div>

        <p className="mt-4 flex gap-2 text-[13px] leading-snug text-ink-3">
          <Phone size={14} className="mt-0.5 shrink-0" />
          <span>
            Немає мобільного зв'язку? Застосунок «112 Україна» працює через Wi-Fi. Житомир: резервний номер
            швидкої в Telegram / Viber — 073 477-3-103.
          </span>
        </p>
      </div>
    </>
  );
}
