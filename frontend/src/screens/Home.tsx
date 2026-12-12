/**
 * OWNER: DEV 2 — Frontend / UI
 * TASK: FE-02
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish existing components, accessibility and helper/home screens.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { Link, useNavigate } from "@tanstack/react-router";
import { Ban, ChevronRight, FileCheck2, MapPin, Plus, Radio, Receipt } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Avatar, CategoryIcon, Glass, Stars, VerifiedBadge } from "@/components/ui";
import { CATEGORIES, CITY, HELPERS, STATUS_LABEL, helperById } from "@/lib/data";
import { isRelativeActive } from "@/lib/helpers";
import { displayName, useSession } from "@/lib/session";
import { getMode, useOrders } from "@/lib/store";
import { haptic } from "@/lib/telegram";

const TRUST = [
  { icon: FileCheck2, title: "Перевірка документів", text: "Паспорт і рекомендація від ВНЗ, фонду чи громади" },
  { icon: Receipt, title: "Оплата лише по фото чека", text: "Без готівки наперед і без доступу до карток" },
  { icon: Radio, title: "Live-відмітка візиту", text: "Бачите, коли помічник вирушив і прийшов" },
];

export function HomeScreen() {
  const { user } = useSession();
  const navigate = useNavigate();
  const orders = useOrders();
  const active = orders.filter((o) => o.ordererId === user.id && isRelativeActive(o));

  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between px-1">
        <p className="text-[15px] text-ink-2">
          Вітаємо, <span className="font-semibold text-white">{user.firstName}</span>
        </p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/6 px-2.5 py-1 text-[12px] text-ink-2 ring-1 ring-white/10">
          <span className={`size-1.5 rounded-full ${getMode() === "cloud" ? "bg-ok" : "bg-accent"}`} />
          {getMode() === "cloud" ? "Онлайн-синхронізація" : "Демо-режим"}
        </span>
      </div>

      {/* Hero */}
      <Glass className="!p-5">
        <div className="flex items-center gap-3">
          <BrandMark size={60} />
          <div>
            <div className="font-display text-[22px] font-bold tracking-tight">Є кому</div>
            <div className="flex items-center gap-1 text-[13px] text-ink-2">
              <MapPin size={13} /> Пілот: {CITY}
            </div>
          </div>
        </div>
        <h1 className="font-display mt-5 text-[25px] leading-[1.2] font-semibold tracking-tight">
          Нема кому допомогти батькам? Та ні —{" "}
          <span className="text-accent">є кому.</span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          Перевірені помічники поруч з вашими рідними: продукти, аптека, техніка чи просто компанія. Завжди
          знайдеться, кому допомогти.
        </p>
        <button
          type="button"
          className="btn-primary mt-5 w-full"
          onClick={() => {
            haptic.tap();
            navigate({ to: "/create" });
          }}
        >
          <Plus size={20} strokeWidth={2.5} /> Створити заявку
        </button>
      </Glass>

      {/* Active orders */}
      {active.length > 0 && (
        <section className="grid gap-2.5">
          <h2 className="section-label px-1">Активні заявки</h2>
          {active.map((o) => {
            const helper = helperById(o.helperId);
            const to = o.status === "open" ? "/match" : "/order";
            return (
              <Link key={o.id} to={to} search={{ id: o.id }} onClick={() => haptic.tap()}>
                <Glass className="flex items-center gap-3">
                  <CategoryIcon category={o.category} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{CATEGORIES[o.category].title}</div>
                    <div className="truncate text-[13px] text-ink-2">
                      {helper ? `${helper.name} · ` : ""}
                      {o.preferredTime}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                      o.status === "arrived" || o.status === "done"
                        ? "bg-ok/18 text-[#6EE7B7]"
                        : "bg-accent/15 text-accent"
                    }`}
                  >
                    {o.status === "done" && o.receipt && !o.paidAt ? "Чек очікує" : STATUS_LABEL[o.status]}
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-ink-3" />
                </Glass>
              </Link>
            );
          })}
        </section>
      )}

      {/* Trust */}
      <section className="grid gap-2.5">
        <h2 className="section-label px-1">Чому це безпечно</h2>
        <Glass className="grid gap-2">
          {TRUST.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass-inner flex items-center gap-3 p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-ok/15 text-[#6EE7B7]">
                <Icon size={20} />
              </span>
              <div>
                <div className="text-[15px] font-semibold">{title}</div>
                <div className="text-[13px] leading-snug text-ink-2">{text}</div>
              </div>
            </div>
          ))}
        </Glass>
      </section>

      {/* Helpers */}
      <section className="grid gap-2.5">
        <h2 className="section-label px-1">Перевірені помічники · {CITY}</h2>
        <Glass className="grid gap-2">
          {HELPERS.map((h) => (
            <div key={h.id} className="glass-inner flex items-center gap-3 p-3">
              <Avatar helper={h} size={44} />
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{h.name}</div>
                <div className="truncate text-[13px] text-ink-2">{h.role}</div>
              </div>
              <div className="text-right">
                <Stars value={h.rating} />
                <div className="text-[12px] text-ink-2">{h.visits} візитів</div>
              </div>
            </div>
          ))}
          <div className="px-1 pt-1">
            <VerifiedBadge>Усі пройшли перевірку документів</VerifiedBadge>
          </div>
        </Glass>
      </section>

      {/* Scope */}
      <Glass className="!p-4">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <Ban size={18} className="text-[#FCA5A5]" /> Чого ми не робимо
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
          Медична допомога та догляд, готівка наперед, банківські картки, фінансові застосунки й документи
          рідних — поза межами сервісу. Так ми захищаємо і вас, і помічників.
        </p>
      </Glass>

      <p className="pb-2 text-center text-[12px] text-ink-3">
        {displayName(user)} · Є кому · kood/Garage48 Hackathon 2026
      </p>
    </div>
  );
}
