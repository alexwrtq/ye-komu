import { useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { BadgeCheck, ChevronDown, Clock, LoaderCircle, MapPin, Phone, Plus, ShieldCheck, Tag, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AddressPinPicker, type PickedAddress } from "@/components/app/AddressPinPicker";
import { Glass, ScreenTitle } from "@/components/ui";
import { CATEGORIES, CATEGORY_ORDER, TIME_OPTIONS } from "@/lib/data";
import { SUBSCRIPTION } from "@/lib/pricing";
import { hasSubscriptionVisit, profileActions, useProfile } from "@/lib/session";
import { createOrder } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import type { Category } from "@/lib/types";

export function CreateScreen() {
  const navigate = useNavigate();
  const { category: preset } = useSearch({ from: "/create" });
  const p = useProfile();
  const [recipientId, setRecipientId] = useState(p.selectedRecipientId ?? p.recipients[0]?.id ?? null);
  const [category, setCategory] = useState<Category | null>(preset && preset in CATEGORIES ? (preset as Category) : null);
  const [time, setTime] = useState(TIME_OPTIONS[0]);
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editAddr, setEditAddr] = useState(false);
  const [picked, setPicked] = useState<PickedAddress | null>(null);

  const recipient = p.recipients.find((r) => r.id === recipientId) ?? null;
  const addrOk = !editAddr || !picked || picked.inCity;
  const valid = !!category && !!recipient && addrOk;
  const sub = hasSubscriptionVisit(p);

  function addTag(t: string) {
    haptic.select();
    setComment((c) => {
      if (c.includes(t)) return c;
      return c.trim() ? `${c.trim().replace(/[.;,]$/, "")}; ${t}` : t;
    });
  }

  async function submit() {
    setTried(true);
    if (!valid) {
      haptic.warning();
      document.querySelector("[data-first-error]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    try {
      let r = recipient!;
      if (editAddr && picked) {
        r = { ...r, address: picked.address, accessNotes: picked.accessNotes, coords: picked.coords };
        profileActions.saveRecipient(r);
      }
      profileActions.selectRecipient(r.id);
      const subscription = profileActions.consumeVisit();
      const order = await createOrder({
        ordererId: p.user.id,
        customer: { name: p.customer.displayName, origin: p.customer.originLocation },
        recipient: r,
        category: category!,
        preferredTime: time,
        comment: comment.trim(),
        subscription,
      });
      haptic.success();
      if (subscription) toast.success("Візит списано з підписки «Спокій»");
      navigate({ to: "/match", search: { id: order.id }, replace: true });
    } catch (e) {
      toast.error("Не вдалося створити заявку. Перевірте з'єднання.");
      console.error(e);
      setBusy(false);
    }
  }

  return (
    // pb-36 — фіксована кнопка внизу не перекриває «Коли зручно»
    <div className="grid min-w-0 gap-5 pb-36">
      <ScreenTitle title="Нова заявка" subtitle="Адреса і контакти підставляться автоматично." />

      {/* Для кого */}
      <section className="grid min-w-0 gap-2.5">
        <h2 className="section-label px-1">Для кого заявка?</h2>
        <div className="flex flex-wrap gap-2">
          {p.recipients.map((r) => (
            <button
              key={r.id}
              type="button"
              className="chip"
              data-active={recipientId === r.id}
              onClick={() => {
                haptic.select();
                setRecipientId(r.id);
                setEditAddr(false);
              }}
            >
              <UserRound size={14} /> <span className="truncate">{r.name}</span>
            </button>
          ))}
          <Link to="/recipient" search={{ id: "" }} className="chip">
            <Plus size={14} /> Додати
          </Link>
        </div>
        {recipient ? (
          <Glass className="grid gap-2 !p-3.5 text-[14px]">
            {!editAddr && (
              <>
                <div className="flex items-start gap-2 text-ink">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-accent" />
                  <span className="min-w-0 break-words">
                    {recipient.address}
                    {recipient.accessNotes && <span className="text-ink-2">, {recipient.accessNotes}</span>}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-ink-2">
                  <Phone size={15} className="shrink-0 text-accent" /> {recipient.phone || "телефон не вказано"}
                </div>
                {recipient.careNotes && <div className="text-[13px] text-warn-ink">{recipient.careNotes}</div>}
              </>
            )}
            <button
              type="button"
              className="flex items-center gap-1.5 text-[13px] font-semibold text-accent"
              onClick={() => setEditAddr((e) => !e)}
              aria-expanded={editAddr}
            >
              <MapPin size={14} /> {editAddr ? "Сховати карту" : "Уточнити адресу на карті"}
              <ChevronDown size={14} className={`transition-transform ${editAddr ? "rotate-180" : ""}`} />
            </button>
            {editAddr && (
              <div data-first-error={tried && picked && !picked.inCity ? "" : undefined}>
                <AddressPinPicker
                  initial={{ address: recipient.address, accessNotes: recipient.accessNotes, coords: recipient.coords }}
                  showErrors={tried}
                  onChange={setPicked}
                />
              </div>
            )}
          </Glass>
        ) : (
          tried && <p className="px-1 text-[13px] text-err-ink" data-first-error>Додайте отримувача допомоги</p>
        )}
      </section>

      {/* Що потрібно — 8 послуг */}
      <section className="grid min-w-0 gap-2.5">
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
                className={`glass flex min-h-[120px] min-w-0 flex-col items-start gap-2 !rounded-[22px] p-3.5 text-left transition-all ${on ? "is-selected" : ""}`}
              >
                <span className={`grid size-10 place-items-center rounded-[12px] ${on ? "bg-brand text-white" : "bg-wash/8 text-accent"}`}>
                  <Icon size={20} />
                </span>
                <span className="text-[15px] leading-tight font-semibold break-words">{title}</span>
                <span className="text-[12px] leading-snug text-ink-2">{hint}</span>
              </button>
            );
          })}
        </div>
        {tried && !category && (
          <p className="px-1 text-[13px] text-err-ink" data-first-error>
            Оберіть, чим допомогти
          </p>
        )}
        {category && (
          <div className="grid gap-2">
            <span className="section-label flex items-center gap-1.5 px-1">
              <Tag size={12} /> Швидкі задачі — додадуться в коментар
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES[category].tags.map((t) => (
                <button key={t} type="button" className="chip !min-h-9 !text-[13px]" data-active={comment.includes(t)} onClick={() => addTag(t)}>
                  + {t}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <Glass className="grid gap-4 !p-4">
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
            placeholder="Що саме купити чи зробити"
            maxLength={500}
          />
        </label>
      </Glass>

      {sub ? (
        <div className="flex gap-3 rounded-[20px] border border-brand/30 bg-brand/10 p-4">
          <BadgeCheck size={22} className="mt-0.5 shrink-0 text-accent" />
          <p className="text-[13px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Підписка «{SUBSCRIPTION.name}».</span> Візит до 3,5 км — 0 ₴, спишеться 1 з{" "}
            {p.subscription.visitsLeft} візитів. Далі — лише прозора доплата за дальній виїзд.
          </p>
        </div>
      ) : (
        <div className="flex gap-3 rounded-[20px] border border-ok/30 bg-ok/10 p-4">
          <ShieldCheck size={22} className="mt-0.5 shrink-0 text-ok-ink" />
          <p className="text-[13px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Прозора ціна від 160 ₴.</span> Покупки — 1:1 по фото чека без націнки, чайові —
            100% помічнику. Без готівки і доступу до карток.
          </p>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] px-4 pt-3 pb-[calc(1rem+var(--safe-bottom))] [background:linear-gradient(to_top,var(--color-canvas)_55%,transparent)]">
        <button type="button" className="btn-primary w-full" disabled={busy} onClick={submit}>
          {busy && <LoaderCircle size={20} className="animate-spin" />}
          Знайти перевіреного помічника
        </button>
      </div>
    </div>
  );
}
