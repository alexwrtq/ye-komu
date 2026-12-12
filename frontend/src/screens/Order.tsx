/**
 * OWNER: DEV 3 — Product / request flow
 * TASK: FE-03
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish request, matching and order flow; connect approved API actions.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import {
  CircleCheck,
  Clock,
  LoaderCircle,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Radio,
  Receipt,
  Star,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, CategoryIcon, Glass, ScreenTitle, SosButton, Stars, Stepper, VerifiedBadge } from "@/components/ui";
import { CATEGORIES, REVIEW_TAGS, STATUS_LABEL, helperById } from "@/lib/data";
import { canCancel, formatTime, formatUAH } from "@/lib/helpers";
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
    return ready ? <NotFound /> : <div className="grid place-items-center py-24"><LoaderCircle className="animate-spin" /></div>;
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

  const helper = helperById(order.helperId);
  const meta = CATEGORIES[order.category];

  return (
    <div className="grid gap-4">
      <ScreenTitle title="Ваша заявка" subtitle={STATUS_LABEL[order.status]} right={<SosButton />} />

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

      {helper && (
        <Glass className="grid gap-3 !p-4">
          <div className="flex items-center gap-3">
            <Avatar helper={helper} size={52} />
            <div className="min-w-0 flex-1">
              <div className="text-[17px] font-semibold">{helper.name}</div>
              <div className="text-[13px] text-ink-2">{helper.role}</div>
              <Stars value={helper.rating} />
            </div>
          </div>
          <VerifiedBadge>{helper.badges.join(" · ")}</VerifiedBadge>
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${helper.phone}`} className="btn-ghost" onClick={() => haptic.tap()}>
              <Phone size={18} /> Подзвонити
            </a>
            <a href={`sms:${helper.phone}`} className="btn-ghost" onClick={() => haptic.tap()}>
              <MessageCircle size={18} /> Написати
            </a>
          </div>
        </Glass>
      )}

      {/* Live-відмітка візиту */}
      {order.status !== "open" && (
        <Glass className="flex items-center gap-3 !p-4">
          {order.arrivedAt ? (
            <>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ok text-white">
                <CircleCheck size={22} />
              </span>
              <div className="flex-1">
                <div className="font-semibold">Помічник на місці</div>
                <div className="text-[13px] text-ink-2">Live-відмітка візиту о {formatTime(order.arrivedAt)}</div>
              </div>
            </>
          ) : order.status === "on_the_way" ? (
            <>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand text-white">
                <Navigation size={20} />
              </span>
              <div className="flex-1">
                <div className="font-semibold">Помічник у дорозі</div>
                <div className="text-[13px] text-ink-2">Щойно прийде — ви побачите відмітку</div>
              </div>
            </>
          ) : (
            <>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/8 text-accent">
                <Radio size={20} />
              </span>
              <div className="flex-1">
                <div className="font-semibold">Очікуємо виїзду</div>
                <div className="text-[13px] text-ink-2">Live-відмітка візиту з'явиться тут</div>
              </div>
            </>
          )}
        </Glass>
      )}

      {meta.needsReceipt && order.status !== "open" && <ReceiptCard order={order} />}

      {order.status === "done" && <ReviewCard order={order} onDone={() => navigate({ to: "/" })} />}

      {/* Деталі */}
      <Glass className="grid gap-2.5 !p-4">
        <div className="flex items-center gap-3">
          <CategoryIcon category={order.category} />
          <div className="font-semibold">{meta.title}</div>
        </div>
        <div className="flex items-start gap-2 text-[14px] text-ink-2">
          <MapPin size={15} className="mt-0.5 shrink-0" /> {order.address}
        </div>
        <div className="flex items-center gap-2 text-[14px] text-ink-2">
          <Clock size={15} className="shrink-0" /> {order.preferredTime}
        </div>
        {order.comment && <div className="glass-inner p-3 text-[14px] text-ink-2">{order.comment}</div>}
      </Glass>

      {canCancel(order) && <CancelButton order={order} onCancelled={() => navigate({ to: "/", replace: true })} />}
    </div>
  );
}

function ReceiptCard({ order }: { order: Order }) {
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);
  const r = order.receipt;

  async function confirm() {
    setBusy(true);
    await updateOrder(order.id, { paidAt: new Date().toISOString() });
    haptic.success();
    toast.success(`Переказано ${formatUAH(r!.amount)} помічнику`, { description: "Демо: безпечний P2P-переказ без реквізитів" });
    setBusy(false);
  }

  return (
    <Glass className="grid gap-3 !p-4">
      <div className="flex items-center gap-2 font-semibold">
        <Receipt size={18} className="text-accent" /> Фото чека
      </div>
      {!r ? (
        <p className="text-[14px] text-ink-2">Помічник завантажить чек після покупки. Ви оплачуєте лише суму з чека.</p>
      ) : (
        <>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setZoom(true)}
              className="h-28 w-22 shrink-0 overflow-hidden rounded-[14px] bg-white ring-1 ring-white/15"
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
          {order.paidAt ? (
            <div className="flex items-center gap-2 rounded-[14px] bg-ok/15 px-3 py-2.5 text-[14px] font-medium text-[#6EE7B7]">
              <CircleCheck size={18} /> Переказано о {formatTime(order.paidAt)}
            </div>
          ) : (
            <button type="button" className="btn-primary w-full" disabled={busy} onClick={confirm}>
              {busy && <LoaderCircle size={18} className="animate-spin" />}
              Підтвердити та переказати по чеку
            </button>
          )}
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
    <div className="flex items-center justify-center gap-2 pb-2">
      <span className="text-[14px] text-ink-2">Точно скасувати?</span>
      <button
        type="button"
        className="btn-ghost !min-h-10 !text-[#FCA5A5]"
        onClick={async () => {
          haptic.warning();
          await updateOrder(order.id, { status: "cancelled" });
          toast("Заявку скасовано");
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
