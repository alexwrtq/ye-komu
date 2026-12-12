import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { LoaderCircle, MapPin, Quote, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Avatar, CategoryIcon, Glass, ScreenTitle, Stars, TrustBadge } from "@/components/ui";
import { CATEGORIES, HELPERS, snapshotOf, VERIFY_RANK } from "@/lib/data";
import { distanceM, formatDistance } from "@/lib/location";
import { priceFor, priceLabel, uah } from "@/lib/pricing";
import { profileActions } from "@/lib/session";
import { updateOrder, useOrder, useStoreReady } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import { NotFound } from "./NotFound";

export function MatchScreen() {
  const { id } = useSearch({ from: "/match" });
  const order = useOrder(id);
  const ready = useStoreReady();
  const navigate = useNavigate();
  const [picking, setPicking] = useState<string | null>(null);
  const pickedHere = useRef(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  // Помічник прийняв заявку з іншого пристрою → автоматично на /order.
  useEffect(() => {
    if (order && order.status !== "open" && order.status !== "cancelled") {
      if (!pickedHere.current) {
        haptic.success();
        toast.success("Помічник прийняв вашу заявку");
      }
      navigate({ to: "/order", search: { id: order.id }, replace: true });
    }
    if (order?.status === "cancelled") navigate({ to: "/", replace: true });
  }, [order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!order) return ready ? <NotFound /> : <Loading />;

  async function pick(helperId: string) {
    haptic.tap();
    const h = HELPERS.find((x) => x.id === helperId)!;
    setPicking(helperId);
    pickedHere.current = true;
    try {
      await updateOrder(order!.id, {
        helper: snapshotOf(h),
        pricing: priceFor(distanceM(h.home, order!.recipient.coords) / 1000, order!.subscription),
        helperLastCoords: { ...h.home, at: new Date().toISOString() },
        status: "accepted",
        acceptedAt: new Date().toISOString(),
      });
      haptic.success();
    } catch {
      toast.error("Не вдалося призначити помічника. Спробуйте ще раз.");
      setPicking(null);
      pickedHere.current = false;
    }
  }

  async function cancel() {
    haptic.warning();
    await updateOrder(order!.id, { status: "cancelled" });
    if (order!.subscription) profileActions.refundVisit();
    toast("Заявку скасовано");
    navigate({ to: "/", replace: true });
  }

  // «Дія» / BankID — вище за фото паспорта; далі — ближчі.
  const ranked = HELPERS.map((h) => {
    const km = distanceM(h.home, order.recipient.coords) / 1000;
    return { h, km, price: priceFor(km, order.subscription) };
  }).sort((a, b) => VERIFY_RANK[a.h.verifiedVia] - VERIFY_RANK[b.h.verifiedVia] || a.km - b.km);

  return (
    <div className="grid w-full max-w-full min-w-0 gap-5 overflow-x-hidden">
      <ScreenTitle title="Оберіть помічника" subtitle="Перевірені люди поруч з вашими рідними." />

      <Glass className="flex items-center gap-3">
        <CategoryIcon category={order.category} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">
            {CATEGORIES[order.category].short} · {order.recipient.name}
          </div>
          <div className="flex items-center gap-1 truncate text-[13px] text-ink-2">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">{order.recipient.address}</span>
          </div>
        </div>
        <span className="max-w-[34%] shrink-0 text-right text-[13px] font-medium text-accent">{order.preferredTime}</span>
      </Glass>

      <div className="flex items-center gap-3 px-1" aria-live="polite">
        <span className="pulse-dot size-2.5 shrink-0 rounded-full bg-ok" />
        <p className="text-[13px] leading-snug text-ink-2">
          Заявка вже в ефірі — помічники поруч її бачать. Дочекайтеся, хто відгукнеться першим, або оберіть самі.
        </p>
      </div>

      <div className="grid min-w-0 gap-3">
        {ranked.map(({ h, km, price }) => (
          <Glass key={h.id} className="grid min-w-0 gap-3 !p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar helper={h} size={56} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[17px] font-semibold">{h.name}</div>
                <div className="truncate text-[13px] text-ink-2">{h.role}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-ink-2">
                  <Stars value={h.rating} />
                  <span>{h.visits} візитів</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {formatDistance(km * 1000)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap gap-1.5">
              <TrustBadge via={h.verifiedVia} />
            </div>

            <div className="glass-inner flex min-w-0 gap-2 p-3 text-[13px] leading-snug text-ink-2">
              <UserRound size={14} className="mt-0.5 shrink-0 text-accent" />
              <span className="min-w-0 break-words">{h.about}</span>
            </div>
            <div className="flex min-w-0 gap-2 px-1 text-[13px] leading-snug text-ink-3">
              <Quote size={14} className="mt-0.5 shrink-0" />
              <span className="min-w-0 break-words">
                {h.review.text} — {h.review.author}
              </span>
            </div>

            <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[14px] bg-wash/6 px-3 py-2">
              <span className="text-[13px] text-ink-2">
                Зона {price.zone} · {price.zoneName}
              </span>
              <span className={`text-[15px] font-bold ${price.subscription ? "text-ok-ink" : "text-ink"}`}>{priceLabel(price)}</span>
            </div>

            <button type="button" className="btn-primary w-full" disabled={!!picking} onClick={() => pick(h.id)}>
              {picking === h.id && <LoaderCircle size={18} className="animate-spin" />}
              Обрати · {price.subscription ? priceLabel(price).split(" · ")[0] : uah(price.clientPrice)}
            </button>
          </Glass>
        ))}
      </div>

      <div className="pb-2 text-center">
        {confirmCancel ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[14px] text-ink-2">Точно скасувати?</span>
            <button type="button" className="btn-ghost !min-h-10 !text-err-ink" onClick={cancel}>
              Так, скасувати
            </button>
            <button type="button" className="btn-ghost !min-h-10" onClick={() => setConfirmCancel(false)}>
              Ні
            </button>
          </div>
        ) : (
          <button type="button" className="text-[14px] font-medium text-ink-3 underline-offset-4 hover:underline" onClick={() => setConfirmCancel(true)}>
            Скасувати заявку
          </button>
        )}
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="grid place-items-center py-24 text-ink-2">
      <LoaderCircle className="animate-spin" />
    </div>
  );
}
