/**
 * OWNER: DEV 3 — Product / request flow
 * TASK: FE-03
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish request, matching and order flow; connect approved API actions.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Clock, LoaderCircle, MapPin, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Glass, ScreenTitle } from "@/components/ui";
import { CATEGORIES, CATEGORY_ORDER, TIME_OPTIONS } from "@/lib/data";
import { displayName, useSession } from "@/lib/session";
import { createOrder } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import type { Category } from "@/lib/types";

export function CreateScreen() {
  const navigate = useNavigate();
  const { user } = useSession();
  const [category, setCategory] = useState<Category | null>(null);
  const [address, setAddress] = useState("");
  const [time, setTime] = useState(TIME_OPTIONS[0]);
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);

  const addressOk = address.trim().length >= 5;
  const valid = !!category && addressOk;

  async function submit() {
    setTried(true);
    if (!valid) {
      haptic.warning();
      return;
    }
    setBusy(true);
    try {
      const order = await createOrder({
        ordererId: user.id,
        ordererName: displayName(user),
        category: category!,
        address: address.trim(),
        preferredTime: time,
        comment: comment.trim(),
      });
      haptic.success();
      navigate({ to: "/match", search: { id: order.id } });
    } catch (e) {
      toast.error("Не вдалося створити заявку. Перевірте з'єднання.");
      console.error(e);
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <ScreenTitle title="Нова заявка" subtitle="Розкажіть, чим допомогти вашій рідній людині." />

      <section className="grid gap-2.5">
        <h2 className="section-label px-1">Що потрібно</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {CATEGORY_ORDER.map((c) => {
            const { title, hint, icon: Icon } = CATEGORIES[c];
            const on = category === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  haptic.tap();
                  setCategory(c);
                }}
                aria-pressed={on}
                className={`glass flex min-h-[132px] flex-col items-start gap-2 !rounded-[22px] p-3.5 text-left transition-all ${
                  on ? "!bg-[color-mix(in_oklab,#0137fc_38%,transparent)] ring-2 ring-accent" : ""
                }`}
              >
                <span
                  className={`grid size-10 place-items-center rounded-[12px] ${on ? "bg-brand text-white" : "bg-white/8 text-accent"}`}
                >
                  <Icon size={20} />
                </span>
                <span className="text-[15px] leading-tight font-semibold">{title}</span>
                <span className="text-[12px] leading-snug text-ink-2">{hint}</span>
              </button>
            );
          })}
        </div>
        {tried && !category && <p className="px-1 text-[13px] text-[#FCA5A5]">Оберіть, чим допомогти</p>}
      </section>

      <Glass className="grid gap-4 !p-4">
        <label className="grid gap-2">
          <span className="section-label flex items-center gap-1.5">
            <MapPin size={13} /> Адреса рідної людини
          </span>
          <input
            className="field"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="м. Житомир, вул. Київська, 45, кв. 12"
            autoComplete="street-address"
            aria-invalid={tried && !addressOk}
          />
          {tried && !addressOk && <span className="text-[13px] text-[#FCA5A5]">Вкажіть адресу</span>}
        </label>

        <div className="grid gap-2">
          <span className="section-label flex items-center gap-1.5">
            <Clock size={13} /> Коли зручно
          </span>
          <div className="flex flex-wrap gap-2">
            {TIME_OPTIONS.map((t) => (
              <button
                key={t}
                type="button"
                className="chip"
                data-active={time === t}
                onClick={() => {
                  haptic.select();
                  setTime(t);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <label className="grid gap-2">
          <span className="section-label">Коментар для помічника</span>
          <textarea
            className="field min-h-[96px] resize-none"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Купити хліб, молоко та ліки в аптеці. Подзвонити в домофон"
            maxLength={500}
          />
        </label>
      </Glass>

      <div className="flex gap-3 rounded-[20px] border border-ok/30 bg-ok/10 p-4">
        <ShieldCheck size={22} className="mt-0.5 shrink-0 text-[#6EE7B7]" />
        <p className="text-[13px] leading-relaxed text-ink-2">
          <span className="font-semibold text-white">Без готівки і без карток.</span> Помічник купує за свої
          кошти, а ви відшкодовуєте суму лише після фото чека. Доступу до грошей, карток і документів рідних
          помічник не має.
        </p>
      </div>

      <button type="button" className="btn-primary sticky bottom-[calc(1rem+var(--safe-bottom))] w-full" disabled={busy} onClick={submit}>
        {busy ? <LoaderCircle size={20} className="animate-spin" /> : null}
        Знайти перевіреного помічника
      </button>
    </div>
  );
}
