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
import { useNavigate, useSearch } from "@tanstack/react-router";
import { LoaderCircle, MapPin, Quote } from "lucide-react";
import { toast } from "sonner";
import { Avatar, CategoryIcon, Glass, ScreenTitle, Stars, VerifiedBadge } from "@/components/ui";
import { CATEGORIES, HELPERS } from "@/lib/data";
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
    setPicking(helperId);
    pickedHere.current = true;
    try {
      await updateOrder(order!.id, { helperId, status: "accepted", acceptedAt: new Date().toISOString() });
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
    toast("Заявку скасовано");
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="grid gap-5">
      <ScreenTitle title="Оберіть помічника" subtitle="Перевірені люди поруч з вашими рідними." />

      <Glass className="flex items-center gap-3">
        <CategoryIcon category={order.category} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{CATEGORIES[order.category].title}</div>
          <div className="flex items-center gap-1 truncate text-[13px] text-ink-2">
            <MapPin size={12} className="shrink-0" />
            <span className="truncate">{order.address}</span>
          </div>
        </div>
        <span className="shrink-0 text-[13px] font-medium text-accent">{order.preferredTime}</span>
      </Glass>

      <div className="flex items-center gap-3 px-1" aria-live="polite">
        <span className="pulse-dot size-2.5 shrink-0 rounded-full bg-ok" />
        <p className="text-[13px] leading-snug text-ink-2">
          Заявка вже в ефірі. Оберіть помічника самі — або дочекайтеся, хто з них відгукнеться першим.
        </p>
      </div>

      <div className="grid gap-3">
        {HELPERS.map((h) => (
          <Glass key={h.id} className="grid gap-3 !p-4">
            <div className="flex items-center gap-3">
              <Avatar helper={h} size={52} />
              <div className="min-w-0 flex-1">
                <div className="text-[17px] font-semibold">{h.name}</div>
                <div className="text-[13px] text-ink-2">{h.role}</div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-[13px] text-ink-2">
              <Stars value={h.rating} />
              <span>{h.visits} візитів</span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {h.distanceKm.toString().replace(".", ",")} км
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {h.badges.map((b) => (
                <VerifiedBadge key={b}>{b}</VerifiedBadge>
              ))}
            </div>

            <div className="glass-inner flex gap-2 p-3 text-[13px] leading-snug text-ink-2">
              <Quote size={14} className="mt-0.5 shrink-0 text-accent" />
              <span>
                {h.review.text} <span className="text-ink-3">— {h.review.author}</span>
              </span>
            </div>

            <button type="button" className="btn-primary w-full" disabled={!!picking} onClick={() => pick(h.id)}>
              {picking === h.id && <LoaderCircle size={18} className="animate-spin" />}
              Обрати помічника
            </button>
          </Glass>
        ))}
      </div>

      <div className="pb-2 text-center">
        {confirmCancel ? (
          <div className="flex items-center justify-center gap-2">
            <span className="text-[14px] text-ink-2">Точно скасувати?</span>
            <button type="button" className="btn-ghost !min-h-10 !text-[#FCA5A5]" onClick={cancel}>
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
