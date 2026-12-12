import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  BadgeCheck,
  Ambulance,
  MessagesSquare,
  Moon,
  Sun,
  Check,
  Copy,
  MapPin,
  Navigation,
  Phone,
  Send,
  ShieldCheck,
  Siren,
  Star,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import type { ChatMessage, Order, VerifyMethod } from "@/lib/types";
import { haptic, openTgLink } from "@/lib/telegram";
import { CATEGORIES, SUPPORT, VERIFY_BADGE } from "@/lib/data";
import { sendChat } from "@/lib/store";
import { formatTime } from "@/lib/helpers";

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
    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
      <Star size={size} className="fill-[#FBBF24] text-[#FBBF24]" />
      {value.toFixed(1).replace(".", ",")}
    </span>
  );
}

export function Avatar({
  helper,
  size = 48,
}: {
  helper: { initials: string; hue: string; photoUrl?: string | null; name?: string };
  size?: number;
}) {
  const [broken, setBroken] = useState(false);
  if (helper.photoUrl && !broken) {
    return (
      <img
        src={helper.photoUrl}
        alt={helper.name ?? ""}
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className="shrink-0 rounded-full bg-wash/8 object-cover ring-2 ring-wash/10"
        style={{ width: size, height: size }}
      />
    );
  }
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

/** Бейдж способу верифікації: Дія / BankID — найвищий рівень довіри. */
export function TrustBadge({ via }: { via: VerifyMethod }) {
  const top = via === "diia" || via === "bankid";
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
        top ? "bg-brand text-white" : "bg-ok/15 text-ok-ink"
      }`}
    >
      {top ? <ShieldCheck size={13} className="shrink-0" /> : <BadgeCheck size={13} className="shrink-0" />}
      <span className="truncate">{VERIFY_BADGE[via]}</span>
    </span>
  );
}

export function VerifiedBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-ok/15 px-2.5 py-1 text-[12px] font-medium text-ok-ink">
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
            <span className={`text-[13px] font-semibold ${done ? "text-ink" : "text-ink-3"}`}>{label}</span>
            {i < STEPS.length - 1 && (
              <span className={`h-[2px] flex-1 rounded-full ${i < idx ? "bg-brand" : "bg-wash/12"}`} />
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

export function SosSheet({ order }: { order: Order | null }) {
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
  const coords = order?.helperLastCoords ?? order?.arrival ?? null;
  const coordText = coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : null;
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      haptic.success();
      toast.success("Скопійовано");
    } catch {
      toast.error("Не вдалося скопіювати");
    }
  };

  return createPortal(
    <>
      <div className="sheet-backdrop" onClick={close} />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sos-title">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-wash/20" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 id="sos-title" className="font-display text-[20px] font-semibold">
              Потрібна допомога?
            </h2>
            <p className="mt-1 text-[15px] text-ink-2">Зберігайте спокій. Оберіть, що зробити зараз.</p>
          </div>
          <button type="button" onClick={close} className="grid size-9 place-items-center rounded-full bg-wash/10" aria-label="Закрити">
            <X size={18} />
          </button>
        </div>

        {order && (
          <div className="glass-inner mb-3 grid gap-2 p-3 text-[13px]">
            <div className="flex items-start gap-2">
              <MapPin size={15} className="mt-0.5 shrink-0 text-accent" />
              <div className="flex-1">
                <div className="text-ink-3">Адреса отримувача · {order.recipient.name}</div>
                <div className="font-medium text-ink">
                  {order.recipient.address}
                  {order.recipient.accessNotes ? `, ${order.recipient.accessNotes}` : ""}
                </div>
              </div>
              <button type="button" onClick={() => copy(order.recipient.address)} className="grid size-8 place-items-center rounded-full bg-wash/8" aria-label="Скопіювати адресу">
                <Copy size={14} />
              </button>
            </div>
            {coordText && (
              <div className="flex items-start gap-2">
                <Navigation size={15} className="mt-0.5 shrink-0 text-accent" />
                <div className="flex-1">
                  <div className="text-ink-3">Останні GPS-координати помічника</div>
                  <div className="font-mono font-medium text-ink">{coordText}</div>
                </div>
                <button type="button" onClick={() => copy(coordText)} className="grid size-8 place-items-center rounded-full bg-wash/8" aria-label="Скопіювати координати">
                  <Copy size={14} />
                </button>
              </div>
            )}
          </div>
        )}

        <div className="grid gap-2.5">
          <a href="tel:112" className="flex items-center gap-3 rounded-[18px] bg-sos px-4 py-3.5 font-semibold text-white">
            <Siren size={20} />
            <span className="flex-1">Подзвонити 112</span>
            <span className="text-[13px] font-medium text-white/85">Єдиний номер</span>
          </a>
          <a href="tel:103" className="glass-inner flex items-center gap-3 px-4 py-3.5 font-semibold">
            <Ambulance size={20} className="text-err-ink" />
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
              const where = order ? ` Адреса: ${order.recipient.address}.` : "";
              const gps = coordText ? ` GPS помічника: ${coordText}.` : "";
              const text = `⚠️ Сигнал із «Є кому»: під час візиту помічника потрібна ваша увага.${where}${gps} Будь ласка, зателефонуйте мені якнайшвидше.`;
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
    </>,
    document.body,
  );
}

/* ───────────── Тема ───────────── */

export function ThemeToggle({ theme, onToggle }: { theme: "dark" | "light"; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic.select();
        onToggle();
      }}
      className="grid size-9 shrink-0 place-items-center rounded-full bg-wash/8 text-ink"
      aria-label={theme === "dark" ? "Увімкнути світлу тему" : "Увімкнути темну тему"}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

/* ───────────── Шторка (база) ───────────── */

export function Sheet({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  return createPortal(
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-wash/20" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-[20px] font-semibold">{title}</h2>
            {subtitle && <p className="mt-1 text-[15px] text-ink-2">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full bg-wash/10" aria-label="Закрити">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </>,
    document.body,
  );
}

/* ───────────── Підтримка 24/7 ───────────── */

const SUPPORT_FAQ: Array<[string, string]> = [
  ["Як перевіряють помічників?", "Кожен проходить «Дію» або BankID чи фото паспорта з живої камери, плюс селфі. Помічники з Дією/BankID — першими в списку."],
  ["Скільки коштує візит?", "Від 160 ₴ залежно від відстані (4 зони). Покупки — 1:1 по фото чека, чайові — 100% помічнику. З підпискою «Спокій» до 3,5 км — 0 ₴."],
  ["Помічник запізнюється", "Бачу вашу заявку. Зв'язуюся з помічником — відповім тут протягом 2 хвилин. Якщо ситуація термінова, натисніть SOS."],
  ["Як скасувати заявку?", "Відкрийте заявку → «Скасувати заявку». Поки помічник не вирушив — безкоштовно, візит підписки повертається."],
];

export function SupportSheet({ onClose }: { onClose: () => void }) {
  const [chat, setChat] = useState(false);
  return (
    <Sheet title="Підтримка «Є кому» 24/7" subtitle="Координатор на зв'язку цілодобово" onClose={onClose}>
      {chat ? (
        <SupportChat />
      ) : (
        <div className="grid gap-2.5">
          <button
            type="button"
            onClick={() => {
              haptic.tap();
              setChat(true);
            }}
            className="btn-primary w-full"
          >
            <MessagesSquare size={19} /> Живий чат з координатором
          </button>
          <a href={`tel:${SUPPORT.phone}`} className="btn-ghost w-full" onClick={() => haptic.tap()}>
            <Phone size={18} /> Зателефонувати координатору
          </a>
          <p className="mt-1 text-center text-[12px] text-ink-3">{SUPPORT.phoneLabel}</p>
        </div>
      )}
    </Sheet>
  );
}

function SupportChat() {
  const [msgs, setMsgs] = useState<Array<{ me: boolean; text: string }>>([
    { me: false, text: "Вітаю! Я координатор «Є кому». Чим допомогти?" },
  ]);
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, typing]);

  function ask(q: string, a?: string) {
    if (!q.trim()) return;
    haptic.tap();
    setMsgs((m) => [...m, { me: true, text: q.trim() }]);
    setText("");
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { me: false, text: a ?? "Дякую! Передала питання черговому координатору — відповімо тут за кілька хвилин." }]);
    }, 900);
  }

  return (
    <div className="grid gap-3">
      <div className="glass-inner grid max-h-[40dvh] gap-2 overflow-y-auto p-3">
        {msgs.map((m, i) => (
          <Bubble key={i} mine={m.me} text={m.text} />
        ))}
        {typing && <div className="text-[12px] text-ink-3">Координатор друкує…</div>}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-2">
        {SUPPORT_FAQ.map(([q, a]) => (
          <button key={q} type="button" className="chip !min-h-9 !text-[13px]" onClick={() => ask(q, a)}>
            {q}
          </button>
        ))}
      </div>
      <ChatInput value={text} onChange={setText} onSend={() => ask(text)} />
      <a href={SUPPORT.telegram} target="_blank" rel="noreferrer" className="text-center text-[13px] font-semibold text-accent">
        Написати в Telegram @yekomu_support
      </a>
    </div>
  );
}

function Bubble({ mine, text, at }: { mine: boolean; text: string; at?: string }) {
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[82%] rounded-[16px] px-3 py-2 text-[14px] leading-snug ${
          mine ? "rounded-br-[6px] bg-brand text-white" : "rounded-bl-[6px] bg-wash/10 text-ink"
        }`}
      >
        {text}
        {at && <div className={`mt-0.5 text-right text-[10px] ${mine ? "text-white/70" : "text-ink-3"}`}>{formatTime(at)}</div>}
      </div>
    </div>
  );
}

function ChatInput({ value, onChange, onSend }: { value: string; onChange: (v: string) => void; onSend: () => void }) {
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
    >
      <input className="field min-w-0 flex-1" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Повідомлення…" />
      <button type="submit" className="btn-primary !min-h-12 !px-4" aria-label="Надіслати" disabled={!value.trim()}>
        <Send size={18} />
      </button>
    </form>
  );
}

/* ───────────── Чат замовник ↔ помічник ───────────── */

const QUICK_CUSTOMER = ["Подзвоніть, будь ласка, в домофон", "Мама чекає, дякую!", "Візьміть, будь ласка, ще хліб", "Коли приблизно будете?"];
const QUICK_HELPER = ["Вже в дорозі 🚶", "Буду за 10 хвилин", "Я біля під'їзду", "Купив(ла) все за списком"];

export function OrderChatSheet({ order, me, onClose }: { order: Order; me: ChatMessage["from"]; onClose: () => void }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [order.chat.length]);
  const other = me === "customer" ? order.helper?.name ?? "Помічник" : order.customer.name;
  const send = (t: string) => {
    haptic.tap();
    void sendChat(order.id, me, t);
    setText("");
  };
  const tg = me === "customer" && order.helper?.tgUsername ? `https://t.me/${order.helper.tgUsername}` : null;

  return (
    <Sheet title={`Чат · ${other}`} subtitle="Повідомлення бачать обидві сторони заявки" onClose={onClose}>
      <div className="grid gap-3">
        <div className="glass-inner grid max-h-[40dvh] min-h-24 gap-2 overflow-y-auto p-3">
          {order.chat.length === 0 && <p className="text-center text-[13px] text-ink-3">Повідомлень ще немає</p>}
          {order.chat.map((m, i) => (
            <Bubble key={i} mine={m.from === me} text={m.text} at={m.at} />
          ))}
          <div ref={end} />
        </div>
        <div className="flex flex-wrap gap-2">
          {(me === "customer" ? QUICK_CUSTOMER : QUICK_HELPER).map((q) => (
            <button key={q} type="button" className="chip !min-h-9 !text-[13px]" onClick={() => send(q)}>
              {q}
            </button>
          ))}
        </div>
        <ChatInput value={text} onChange={setText} onSend={() => send(text)} />
        {tg && (
          <a href={tg} target="_blank" rel="noreferrer" className="text-center text-[13px] font-semibold text-accent">
            Відкрити чат у Telegram
          </a>
        )}
      </div>
    </Sheet>
  );
}

