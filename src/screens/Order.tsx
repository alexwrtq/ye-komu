import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  CircleCheck,
  House,
  Play,
  Clock,
  Heart,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Radio,
  Receipt,
  Star,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { OrderMap } from "@/components/MapView";
import { Avatar, CategoryIcon, Glass, OrderChatSheet, ScreenTitle, Stars, Stepper, TrustBadge } from "@/components/ui";
import { CATEGORIES, REVIEW_TAGS, STATUS_LABEL, TIP_OPTIONS } from "@/lib/data";
import { priceLabel } from "@/lib/pricing";
import { profileActions } from "@/lib/session";
import { simulateMove } from "@/lib/sim";
import { canCancel, formatTime, formatUAH } from "@/lib/helpers";
import { ARRIVAL_RADIUS_M, formatDistance } from "@/lib/location";
import { updateOrder, useOrder, useStoreReady } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import type { Order } from "@/lib/types";
import { NotFound } from "./NotFound";

export function OrderScreen() {
  const { id } = useSearch({ from: "/order" });
  const order = useOrder(id);
  const ready = useStoreReady();
  const navigate = useNavigate();
  const prev = useRef<Order["status"] | null>(null);

  // Live-сповіщення про зміни від помічника.
  useEffect(() => {
    if (!order) return;
    const p = prev.current;
    prev.current = order.status;
    if (!p || p === order.status) return;
    if (order.status === "on_the_way") {
      haptic.tap();
      toast("Помічник вирушив до ваших рідних");
    }
    if (order.status === "arrived") {
      haptic.success();
      toast.success(`Помічник на місці · ${formatTime(order.arrivedAt)}`);
    }
    if (order.status === "done") {
      haptic.success();
      toast.success("Візит завершено");
    }
  }, [order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!order) {
    return ready ? (
      <NotFound />
    ) : (
      <div className="grid place-items-center py-24">
        <LoaderCircle className="animate-spin" />
      </div>
    );
  }

  if (order.status === "cancelled") {
    return (
      <Glass className="grid justify-items-center gap-3 !p-6 text-center">
        <X size={32} className="text-ink-3" />
        <div className="text-[17px] font-semibold">Заявку скасовано</div>
        <Link to="/" className="btn-primary mt-1 w-full">
          На головну
        </Link>
      </Glass>
    );
  }

  const helper = order.helper;
  const meta = CATEGORIES[order.category];

  return (
    <div className="grid gap-4">
      <ScreenTitle
        title={`${meta.short} · ${order.recipient.name}`}
        subtitle={STATUS_LABEL[order.status]}
        right={<HomeButton compact />}
      />

      {order.status === "open" ? (
        <Glass className="flex items-center gap-3 !p-4">
          <span className="pulse-dot size-2.5 shrink-0 rounded-full bg-ok" />
          <span className="flex-1 text-[14px] text-ink-2">Шукаємо помічника…</span>
          <Link to="/match" search={{ id: order.id }} className="text-[14px] font-semibold text-accent">
            Обрати
          </Link>
        </Glass>
      ) : (
        <Glass className="!p-4">
          <Stepper status={order.status} />
        </Glass>
      )}

      {helper && <HelperCard order={order} />}

      {order.status !== "open" && <ArrivalCard order={order} />}

      {meta.needsReceipt && order.status !== "open" && <PaymentCard order={order} />}
      {!meta.needsReceipt && order.status === "done" && <PaymentCard order={order} />}

      {order.status === "done" && <ReviewCard order={order} onDone={() => navigate({ to: "/" })} />}

      <Glass className="grid gap-2.5 !p-4">
        <div className="flex items-center gap-3">
          <CategoryIcon category={order.category} />
          <div className="font-semibold">{meta.title}</div>
        </div>
        <div className="flex items-start gap-2 text-[14px] text-ink-2">
          <MapPin size={15} className="mt-0.5 shrink-0" />
          <span>
            {order.recipient.address}
            {order.recipient.accessNotes ? `, ${order.recipient.accessNotes}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[14px] text-ink-2">
          <Clock size={15} className="shrink-0" /> {order.preferredTime}
        </div>
        {order.comment && <div className="glass-inner p-3 text-[14px] text-ink-2">{order.comment}</div>}
      </Glass>

      {canCancel(order) && <CancelButton order={order} onCancelled={() => navigate({ to: "/", replace: true })} />}
      {order.status === "done" && order.review && <HomeButton />}
    </div>
  );
}

/* ───────────── GPS-чек-ін ───────────── */

function ArrivalCard({ order }: { order: Order }) {
  const [simulating, setSimulating] = useState(false);
  const runSim = async () => {
    haptic.tap();
    setSimulating(true);
    await simulateMove(order);
    setSimulating(false);
  };
  const a = order.arrival;
  const verified = a && a.distanceM <= ARRIVAL_RADIUS_M;
  const helperPos = a ?? order.helperLastCoords;

  return (
    <Glass className="grid gap-3 !p-4">
      <div className="flex items-center gap-3">
        {order.arrivedAt ? (
          <>
            <span className={`grid size-11 shrink-0 place-items-center rounded-full text-white ${verified ? "bg-ok" : "bg-warn"}`}>
              {verified ? <CircleCheck size={22} /> : <TriangleAlert size={20} />}
            </span>
            <div className="flex-1">
              <div className="font-semibold">Помічник на місці · {formatTime(order.arrivedAt)}</div>
              {a ? (
                <div className={`text-[13px] ${verified ? "text-ok-ink" : "text-warn-ink"}`}>
                  📍 {verified ? "GPS підтверджено" : "GPS далеко від адреси"} (за {formatDistance(a.distanceM)} від адреси)
                </div>
              ) : (
                <div className="text-[13px] text-ink-2">Відмітка без GPS</div>
              )}
            </div>
          </>
        ) : order.status === "on_the_way" ? (
          <>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-white">
              <Navigation size={20} />
            </span>
            <div className="flex-1">
              <div className="font-semibold">Помічник у дорозі</div>
              <div className="text-[13px] text-ink-2">Щойно прийде — побачите GPS-відмітку</div>
            </div>
          </>
        ) : (
          <>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-wash/8 text-accent">
              <Radio size={20} />
            </span>
            <div className="flex-1">
              <div className="font-semibold">Очікуємо виїзду</div>
              <div className="text-[13px] text-ink-2">Live-відмітка візиту з'явиться тут</div>
            </div>
          </>
        )}
      </div>
      <OrderMap
        home={order.recipient.coords}
        homeLabel={order.recipient.name}
        helper={helperPos}
        helperName={order.helper?.name}
        arrived={!!order.arrivedAt}
      />
      {order.status === "on_the_way" && (
        <button type="button" className="btn-ghost w-full" disabled={simulating} onClick={runSim}>
          {simulating ? <LoaderCircle size={16} className="animate-spin" /> : <Play size={16} />}
          Симулювати рух до адреси (Демо)
        </button>
      )}
    </Glass>
  );
}

/* ───────────── Відшкодування + чайові ───────────── */

function PaymentCard({ order }: { order: Order }) {
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [tip, setTip] = useState<number>(100);
  const [custom, setCustom] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const r = order.receipt;
  const needsReceipt = CATEGORIES[order.category].needsReceipt;

  const tipValue = isCustom ? Math.max(0, Math.min(5000, Number(custom.replace(",", ".")) || 0)) : tip;
  const reimburse = r?.amount ?? 0;
  const service = order.pricing?.clientPrice ?? 0;
  const total = service + reimburse + tipValue;

  async function confirm() {
    setBusy(true);
    await updateOrder(order.id, { paidAt: new Date().toISOString(), tipAmount: Math.round(tipValue * 100) / 100 });
    haptic.success();
    toast.success(`Сплачено ${formatUAH(total)}`, { description: "Демо: безпечний переказ без реквізитів карток" });
    setBusy(false);
  }

  if (needsReceipt && !r) {
    return (
      <Glass className="grid gap-2 !p-4">
        <div className="flex items-center gap-2 font-semibold">
          <Receipt size={18} className="text-accent" /> Фото чека
        </div>
        <p className="text-[14px] text-ink-2">Помічник завантажить чек після покупки. Ви відшкодовуєте лише суму з чека.</p>
      </Glass>
    );
  }

  return (
    <Glass className="grid gap-3 !p-4">
      {r && (
        <>
          <div className="flex items-center gap-2 font-semibold">
            <Receipt size={18} className="text-accent" /> Відшкодування по чеку
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="h-28 w-22 shrink-0 overflow-hidden rounded-[14px] bg-white ring-1 ring-wash/15"
              aria-label="Відкрити фото чека"
            >
              <img src={r.url} alt="Фото чека" className="size-full object-cover object-top" />
            </button>
            <div className="flex flex-col justify-center">
              <div className="text-[13px] text-ink-2">Сума за чеком</div>
              <div className="font-display text-[24px] font-semibold">{formatUAH(r.amount)}</div>
              <div className="text-[12px] text-ink-3">Завантажено о {formatTime(r.uploadedAt)}</div>
            </div>
          </div>
        </>
      )}

      {order.paidAt ? (
        <>
        <div className="grid gap-1 rounded-[14px] bg-ok/15 px-3 py-2.5 text-[14px] text-ok-ink">
          <div className="flex items-center gap-2 font-medium">
            <CircleCheck size={18} /> Сплачено о {formatTime(order.paidAt)}
          </div>
          <div className="text-[13px] text-ink-2">
            Послуга {order.pricing ? priceLabel(order.pricing) : "—"}
            {r ? ` + чек ${formatUAH(r.amount)}` : ""}
            {order.tipAmount > 0 ? ` + чайові ${formatUAH(order.tipAmount)}` : ""}
          </div>
        </div>
        <HomeButton />
        </>
      ) : (
        <>
          <div className="glass-inner grid gap-2.5 p-3">
            <div className="flex items-center gap-2 font-semibold">
              <Heart size={16} className="text-pink-ink" /> Подякувати помічнику (чайові)
            </div>
            <div className="flex flex-wrap gap-2">
              {TIP_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="chip"
                  data-active={!isCustom && tip === t}
                  onClick={() => {
                    haptic.select();
                    setIsCustom(false);
                    setTip(t);
                  }}
                >
                  {t === 0 ? "Без чайових" : `+${t} ₴`}
                </button>
              ))}
              <button
                type="button"
                className="chip"
                data-active={isCustom}
                onClick={() => {
                  haptic.select();
                  setIsCustom(true);
                }}
              >
                Інша сума
              </button>
            </div>
            {isCustom && (
              <input
                className="field"
                inputMode="decimal"
                placeholder="Сума, ₴"
                value={custom}
                onChange={(e) => setCustom(e.target.value.replace(/[^\d.,]/g, ""))}
                autoFocus
              />
            )}
            <p className="text-[12px] leading-snug text-ink-3">
              100% чайових отримує помічник за якісну турботу. Готівка і реквізити карток не передаються.
            </p>
          </div>
          <div className="grid gap-1.5 rounded-[14px] bg-wash/6 p-3 text-[14px]">
            <Row label="Послуга помічника" value={order.pricing ? priceLabel(order.pricing) : "—"} hint={order.pricing ? `Зона ${order.pricing.zone} · ${order.pricing.distanceKm.toString().replace(".", ",")} км` : undefined} />
            {r && <Row label="Витрати по чеку (1:1)" value={formatUAH(reimburse)} />}
            <Row label="Чайові (100% помічнику)" value={tipValue ? formatUAH(tipValue) : "—"} />
            <div className="mt-1 flex items-center justify-between border-t border-wash/10 pt-2 font-bold">
              <span>Разом</span>
              <span>{formatUAH(total)}</span>
            </div>
          </div>
          <button type="button" className="btn-primary w-full" disabled={busy || total <= 0} onClick={confirm}>
            {busy && <LoaderCircle size={18} className="animate-spin" />}
            {total > 0 ? `Підтвердити та сплатити ${formatUAH(total)}` : "Нічого сплачувати"}
          </button>
          {order.status === "done" && <HomeButton ghost label="Пропустити зараз — на головну" />}
        </>
      )}

      {zoom &&
        r &&
        createPortal(
          <div className="fixed inset-0 z-70 grid place-items-center bg-black/85 p-6" onClick={() => setZoom(false)}>
            <img src={r.url} alt="Фото чека" className="max-h-full max-w-full rounded-[12px]" />
          </div>,
          document.body,
        )}
    </Glass>
  );
}

/* ───────────── Відгук ───────────── */

function ReviewCard({ order, onDone }: { order: Order; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const needsPayment = CATEGORIES[order.category].needsReceipt && order.receipt && !order.paidAt;

  if (order.review) {
    return (
      <Glass className="flex items-center gap-3 !p-4">
        <Star className="fill-[#FBBF24] text-[#FBBF24]" />
        <span className="text-[14px] text-ink-2">Дякуємо за відгук!</span>
      </Glass>
    );
  }

  async function submit() {
    await updateOrder(order.id, { review: { rating, tags, comment: comment.trim() } });
    haptic.success();
    toast.success("Дякуємо! Відгук допоможе іншим родинам.");
    onDone();
  }

  return (
    <Glass className="grid gap-3 !p-4">
      <div className="font-semibold">Як пройшов візит?</div>
      <div className="flex gap-1.5" role="radiogroup" aria-label="Оцінка">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} з 5`}
            onClick={() => {
              haptic.select();
              setRating(n);
            }}
            className="p-1"
          >
            <Star size={30} className={n <= rating ? "fill-[#FBBF24] text-[#FBBF24]" : "text-ink-3"} />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {REVIEW_TAGS.map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            data-active={tags.includes(t)}
            onClick={() => {
              haptic.select();
              setTags((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <textarea
        className="field min-h-[80px] resize-none"
        placeholder="Кілька слів про помічника (необов'язково)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={400}
      />
      {needsPayment && <p className="text-[13px] text-ink-3">Не забудьте підтвердити чек вище.</p>}
      <button type="button" className="btn-primary w-full" onClick={submit}>
        Надіслати відгук
      </button>
      <Link to="/" className="text-center text-[14px] font-semibold text-accent" onClick={() => haptic.tap()}>
        Пропустити відгук → На головну
      </Link>
    </Glass>
  );
}

function CancelButton({ order, onCancelled }: { order: Order; onCancelled: () => void }) {
  const [confirm, setConfirm] = useState(false);
  if (!confirm) {
    return (
      <button type="button" className="pb-2 text-[14px] font-medium text-ink-3" onClick={() => setConfirm(true)}>
        Скасувати заявку
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
      <span className="text-[14px] text-ink-2">Точно скасувати?</span>
      <button
        type="button"
        className="btn-ghost !min-h-10 !text-err-ink"
        onClick={async () => {
          haptic.warning();
          await updateOrder(order.id, { status: "cancelled" });
          if (order.subscription) profileActions.refundVisit();
          toast(order.subscription ? "Заявку скасовано, візит повернуто в підписку" : "Заявку скасовано");
          onCancelled();
        }}
      >
        Так
      </button>
      <button type="button" className="btn-ghost !min-h-10" onClick={() => setConfirm(false)}>
        Ні
      </button>
    </div>
  );
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <span className="min-w-0 text-ink-2">
        {label}
        {hint && <span className="block text-[12px] text-ink-3">{hint}</span>}
      </span>
      <span className="shrink-0 text-right font-semibold">{value}</span>
    </div>
  );
}

/** Вихід на головну в 1 дотик — у шапці заявки та під оплатою. */
function HomeButton({ compact = false, ghost = false, label = "На головну" }: { compact?: boolean; ghost?: boolean; label?: string }) {
  if (compact) {
    return (
      <Link to="/" onClick={() => haptic.tap()} className="btn-ghost !min-h-9 shrink-0 !px-3 !text-[13px]">
        <House size={15} /> На головну
      </Link>
    );
  }
  return (
    <Link to="/" onClick={() => haptic.tap()} className={`${ghost ? "text-center text-[14px] font-semibold text-accent" : "btn-ghost w-full"}`}>
      {!ghost && <House size={17} />} {label}
    </Link>
  );
}

function HelperCard({ order }: { order: Order }) {
  const h = order.helper!;
  const [chat, setChat] = useState(false);
  const fromHelper = order.chat.filter((m) => m.from === "helper").length;
  return (
    <Glass className="grid min-w-0 gap-3 !p-4">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar helper={h} size={56} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{h.name}</div>
          <div className="truncate text-[13px] text-ink-2">{h.role}</div>
          <Stars value={h.rating} />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <TrustBadge via={h.verifiedVia} />
      </div>
      {h.about && <p className="text-[13px] leading-snug text-ink-2">{h.about}</p>}
      <div className="grid grid-cols-2 gap-2">
        <a href={h.phone ? `tel:${h.phone}` : undefined} className="btn-ghost" onClick={() => haptic.tap()} aria-disabled={!h.phone}>
          <Phone size={18} /> Зателефонувати
        </a>
        <button type="button" className="btn-ghost relative" onClick={() => setChat(true)}>
          <MessageCircle size={18} /> Написати
          {fromHelper > 0 && (
            <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-sos px-1 text-[11px] font-bold text-white">
              {fromHelper}
            </span>
          )}
        </button>
      </div>
      {chat && <OrderChatSheet order={order} me="customer" onClose={() => setChat(false)} />}
    </Glass>
  );
}
