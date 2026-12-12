import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  Clock,
  LayoutGrid,
  MessageCircle,
  Phone,
  Wallet,
  Inbox,
  Info,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Plus,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, CategoryIcon, Glass, Sheet, Stars, SupportSheet } from "@/components/ui";
import { CATEGORIES, CATEGORY_ORDER, CITY, HELPERS, QUICK_CATEGORIES, STATUS_LABEL, SUPPORT, TIME_OPTIONS, VERIFY_RANK } from "@/lib/data";
import { priceFor, uah } from "@/lib/pricing";
import { HELPER_ACTIVE, isCustomerActive, timeAgo } from "@/lib/helpers";
import { distanceM, formatDistance, SOURCE_LABEL } from "@/lib/location";
import { firstName, isHelperReady, profileActions, selfHelperSnapshot, useProfile } from "@/lib/session";
import { createOrder, updateOrder, useOrders } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import { useMyPosition } from "@/lib/useMyPosition";
import type { Order } from "@/lib/types";
import { TRUST } from "./Welcome";

export function HomeScreen() {
  const { role } = useProfile();
  return role === "helper" ? <HelperHome /> : <CustomerHome />;
}

/* ═════════════ Замовник ═════════════ */

function CustomerHome() {
  const p = useProfile();
  const navigate = useNavigate();
  const orders = useOrders();
  const [aboutOpen, setAboutOpen] = useState(false);
  const [support, setSupport] = useState<null | "chat">(null);
  const [catalog, setCatalog] = useState(false);
  const active = orders.filter((o) => o.ordererId === p.user.id && isCustomerActive(o));
  const selected = p.recipients.find((r) => r.id === p.selectedRecipientId) ?? p.recipients[0];

  const create = (category?: string) => {
    haptic.tap();
    navigate({ to: "/create", search: { category: category ?? "" } });
  };

  return (
    // pb-28 — дві кнопки підтримки внизу ніколи не ховаються під Tab Bar
    <div className="grid min-w-0 gap-5 pb-28">
      {/* Персоналізація */}
      <div className="grid gap-2.5 px-1">
        <p className="text-[17px]">
          Вітаємо, <span className="font-semibold">{firstName(p)}</span>
          {p.customer.originLocation && <span className="text-ink-2"> · {p.customer.originLocation}</span>}
        </p>
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Для кого">
          <span className="self-center text-[13px] text-ink-3">Для:</span>
          {p.recipients.map((r) => (
            <button
              key={r.id}
              type="button"
              role="radio"
              aria-checked={selected?.id === r.id}
              className="chip shrink-0"
              data-active={selected?.id === r.id}
              onClick={() => {
                haptic.select();
                profileActions.selectRecipient(r.id);
              }}
            >
              <UserRound size={14} /> {r.name}
            </button>
          ))}
          <Link to="/recipient" search={{ id: "" }} className="chip shrink-0" aria-label="Додати отримувача">
            <Plus size={14} />
          </Link>
        </div>
      </div>

      {/* Компактна плашка про сервіс */}
      <Glass className="!p-3.5">
        <button type="button" className="flex w-full items-center gap-3 text-left" onClick={() => setAboutOpen((o) => !o)} aria-expanded={aboutOpen}>
          <Info size={18} className="shrink-0 text-accent" />
          <span className="flex-1 text-[14px] leading-snug text-ink-2">
            Перевірені помічники в {CITY === "Житомир" ? "Житомирі" : CITY}. Оплата лише по фото чека.
          </span>
          <ChevronDown size={18} className={`shrink-0 text-ink-3 transition-transform ${aboutOpen ? "rotate-180" : ""}`} />
        </button>
        {aboutOpen && (
          <div className="mt-3 grid gap-2">
            {TRUST.map(({ icon: Icon, title, text }) => (
              <div key={title} className="glass-inner flex items-center gap-3 p-3">
                <Icon size={18} className="shrink-0 text-ok-ink" />
                <div>
                  <div className="text-[14px] font-semibold">{title}</div>
                  <div className="text-[12px] text-ink-2">{text}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Glass>

      {/* Створити + швидкі категорії */}
      <section className="grid gap-3">
        <button type="button" className="btn-primary w-full" onClick={() => create()}>
          <Plus size={20} strokeWidth={2.5} /> Створити заявку
        </button>
        <div className="grid grid-cols-4 gap-2">
          {QUICK_CATEGORIES.map((c) => {
            const { short, icon: Icon } = CATEGORIES[c];
            return (
              <button
                key={c}
                type="button"
                onClick={() => create(c)}
                className="glass-inner flex min-w-0 flex-col items-center gap-1.5 !rounded-[18px] px-1 py-3 text-center"
              >
                <span className="grid size-10 place-items-center rounded-[12px] bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
                  <Icon size={20} />
                </span>
                <span className="w-full text-[12px] leading-tight font-medium text-ink-2">{short}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              haptic.tap();
              setCatalog(true);
            }}
            className="glass-inner flex min-w-0 flex-col items-center gap-1.5 !rounded-[18px] !border-2 !border-accent px-1 py-3 text-center"
          >
            <span className="grid size-10 place-items-center rounded-[12px] bg-accent/15 text-accent">
              <LayoutGrid size={20} />
            </span>
            <span className="w-full text-[12px] leading-tight font-semibold text-accent">Усі послуги</span>
          </button>
        </div>
      </section>
      {catalog && (
        <Sheet title="Усі послуги" subtitle="8 видів допомоги для ваших рідних" onClose={() => setCatalog(false)}>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORY_ORDER.map((c) => {
              const { title, icon: Icon } = CATEGORIES[c];
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCatalog(false);
                    create(c);
                  }}
                  className="glass-inner flex min-h-[64px] min-w-0 items-center gap-2.5 p-3 text-left"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-brand text-white">
                    <Icon size={19} />
                  </span>
                  <span className="min-w-0 text-[13px] leading-tight font-semibold">{title}</span>
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {/* Активні */}
      {active.length > 0 && (
        <section className="grid gap-2.5">
          <h2 className="section-label px-1">Активні заявки</h2>
          {active.map((o) => (
            <ActiveOrderRow key={o.id} order={o} />
          ))}
        </section>
      )}

      {/* Помічники поруч — компактний горизонтальний ряд (повні картки — на /match) */}
      <section className="grid min-w-0 gap-2.5">
        <h2 className="section-label px-1">Перевірені помічники поруч</h2>
        <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" aria-label="Перевірені помічники поруч">
          {[...HELPERS]
            .map((h) => ({ h, km: selected ? distanceM(h.home, selected.coords) / 1000 : null }))
            .sort((a, b) => VERIFY_RANK[a.h.verifiedVia] - VERIFY_RANK[b.h.verifiedVia] || (a.km ?? 0) - (b.km ?? 0))
            .map(({ h, km }) => (
              <div key={h.id} className="glass grid h-[76px] w-[200px] shrink-0 snap-start content-center gap-1 !rounded-[20px] px-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Avatar helper={h} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] leading-tight font-semibold">{shortName(h.name)}</div>
                    <div className="flex items-center gap-2 text-[12px] text-ink-2">
                      <Stars value={h.rating} size={12} />
                      {km !== null && <span className="truncate">{formatDistance(km * 1000)}</span>}
                    </div>
                  </div>
                </div>
                <span
                  className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    h.verifiedVia === "photo" ? "bg-ok/15 text-ok-ink" : "bg-brand text-white"
                  }`}
                >
                  ✓ {h.verifiedVia === "diia" ? "Дія" : h.verifiedVia === "bankid" ? "BankID" : "Паспорт + селфі"}
                </span>
              </div>
            ))}
        </div>
      </section>

      {/* Підтримка — дві великі кнопки внизу */}
      <section className="grid gap-2.5">
        <a
          href={`tel:${SUPPORT.phone}`}
          onClick={() => haptic.tap()}
          className="btn-primary min-h-[60px] w-full !justify-start !rounded-[20px] !px-4 text-left"
        >
          <Phone size={24} className="shrink-0" />
          <span className="grid">
            <span className="text-[16px] font-bold tracking-wide">ПІДТРИМКА ПО ТЕЛЕФОНУ</span>
            <span className="text-[13px] font-medium text-white/85">Швидкий дзвінок координатору</span>
          </span>
        </a>
        <button
          type="button"
          onClick={() => {
            haptic.tap();
            setSupport("chat");
          }}
          className="flex min-h-[60px] w-full items-center gap-2 rounded-[20px] bg-ink px-4 text-left text-canvas shadow-lg transition-transform active:scale-[0.98]"
        >
          <MessageCircle size={24} className="shrink-0" />
          <span className="grid">
            <span className="text-[16px] font-bold tracking-wide">ПІДТРИМКА В ЧАТІ</span>
            <span className="text-[13px] font-medium opacity-80">Живий чат з координатором 24/7</span>
          </span>
        </button>
      </section>
      {support && <SupportSheet startInChat onClose={() => setSupport(null)} />}
    </div>
  );
}

/** «Марія Ткаченко» → «Марія Т.» */
const shortName = (n: string) => {
  const [first, last] = n.split(" ");
  return last ? `${first} ${last[0]}.` : first!;
};

export function ActiveOrderRow({ order: o }: { order: Order }) {
  const to = o.status === "open" ? "/match" : "/order";
  const badge =
    o.status === "done" && o.receipt && !o.paidAt
      ? "Чек очікує"
      : o.status === "done" && !o.review
        ? "Залиште відгук"
        : STATUS_LABEL[o.status];
  return (
    <Link to={to} search={{ id: o.id }} onClick={() => haptic.tap()}>
      <Glass className="flex items-center gap-3">
        <CategoryIcon category={o.category} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">
            {CATEGORIES[o.category].short} · {o.recipient.name}
          </div>
          <div className="truncate text-[13px] text-ink-2">
            {o.helper ? `${o.helper.name} · ` : ""}
            {o.preferredTime}
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
            o.status === "arrived" || o.status === "done" ? "bg-ok/18 text-ok-ink" : "bg-accent/15 text-accent"
          }`}
        >
          {badge}
        </span>
        <ChevronRight size={18} className="shrink-0 text-ink-3" />
      </Glass>
    </Link>
  );
}

/* ═════════════ Помічник ═════════════ */

function HelperHome() {
  const p = useProfile();
  const navigate = useNavigate();
  const orders = useOrders();
  const ready = isHelperReady(p.verification);
  const { pos, error, loading, refresh } = useMyPosition(p.verification.locationEnabled);
  const me = selfHelperSnapshot(p);
  const job = orders.find((o) => o.helper?.id === me.id && HELPER_ACTIVE.includes(o.status));
  const feed = orders
    .filter((o) => o.status === "open")
    .map((o) => ({ o, d: pos ? distanceM(pos, o.recipient.coords) : null }))
    .sort((a, b) => (a.d ?? 0) - (b.d ?? 0));

  async function take(o: Order) {
    if (!ready) {
      haptic.warning();
      toast("Спершу завершіть верифікацію та увімкніть геолокацію");
      navigate({ to: "/verify" });
      return;
    }
    if (job) {
      toast("Спершу завершіть поточний візит");
      navigate({ to: "/orders" });
      return;
    }
    haptic.tap();
    try {
      const km = pos ? distanceM(pos, o.recipient.coords) / 1000 : 1;
      await updateOrder(o.id, {
        helper: me,
        pricing: priceFor(km, o.subscription),
        status: "accepted",
        acceptedAt: new Date().toISOString(),
        helperLastCoords: pos ? { lat: pos.lat, lng: pos.lng, at: new Date().toISOString() } : null,
      });
      haptic.success();
      toast.success("Заявку прийнято. Замовник уже бачить вас.");
      navigate({ to: "/orders" });
    } catch {
      toast.error("Не вдалося прийняти заявку");
    }
  }

  async function createTestOrder() {
    haptic.tap();
    const r = p.recipients[0];
    await createOrder({
      ordererId: "demo-iryna",
      customer: { name: "Ірина Савчук", origin: "Краків, Польща" },
      recipient: r,
      category: "groceries",
      preferredTime: TIME_OPTIONS[0],
      comment: "Купити хліб, молоко та ліки в аптеці.",
      subscription: false,
    });
    toast("Тестову заявку створено");
  }

  return (
    <div className="grid gap-5">
      <div className="px-1">
        <h1 className="font-display text-[22px] font-semibold">Привіт, {firstName(p)}</h1>
        <p className="mt-1 text-[15px] text-ink-2">Заявки від родин у {CITY === "Житомир" ? "Житомирі" : CITY}</p>
      </div>

      {/* Статус верифікації та GPS */}
      <Glass className="grid gap-2 !p-3.5">
        <div className="flex items-center gap-3">
          {p.verification.status === "approved" ? (
            <BadgeCheck size={22} className="shrink-0 text-ok-ink" />
          ) : (
            <ShieldAlert size={22} className="shrink-0 text-warn-ink" />
          )}
          <div className="flex-1">
            <div className="text-[15px] font-semibold">
              {p.verification.status === "approved"
                ? "Верифікований помічник"
                : p.verification.status === "pending"
                  ? "Документи на перевірці"
                  : "Верифікацію не пройдено"}
            </div>
            {!ready && <div className="text-[13px] text-ink-2">Без неї брати заявки не можна</div>}
          </div>
          {!ready && (
            <Link to="/verify" className="btn-ghost !min-h-9 !px-3 !text-[13px]">
              Пройти
            </Link>
          )}
        </div>
        <div className="glass-inner flex items-center gap-3 p-2.5">
          <LocateFixed size={18} className={`shrink-0 ${pos ? "text-ok-ink" : "text-ink-3"}`} />
          <div className="min-w-0 flex-1 text-[13px]">
            {!p.verification.locationEnabled ? (
              <span className="text-ink-2">Геолокацію вимкнено</span>
            ) : loading ? (
              <span className="text-ink-2">Визначаємо місце…</span>
            ) : pos ? (
              <span className="text-ink-2">
                GPS активний · {SOURCE_LABEL[pos.source]}
                {pos.accuracy ? ` · ±${Math.round(pos.accuracy)} м` : ""}
              </span>
            ) : (
              <span className="text-err-ink">{error?.message ?? "Немає координат"}</span>
            )}
          </div>
          {p.verification.locationEnabled && (
            <button type="button" className="text-[13px] font-semibold text-accent" onClick={() => refresh()} disabled={loading}>
              {loading ? <LoaderCircle size={14} className="animate-spin" /> : "Оновити"}
            </button>
          )}
        </div>
      </Glass>

      {job && (
        <Link to="/orders">
          <Glass className="flex items-center gap-3 !bg-brand/15">
            <CategoryIcon category={job.category} />
            <div className="flex-1">
              <div className="font-semibold">У вас активний візит</div>
              <div className="text-[13px] text-ink-2">
                {job.recipient.name} · {STATUS_LABEL[job.status]}
              </div>
            </div>
            <ChevronRight size={18} className="text-ink-2" />
          </Glass>
        </Link>
      )}

      <section className="grid gap-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="section-label">Відкриті заявки · {feed.length}</h2>
          <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
            <span className="pulse-dot size-2 rounded-full bg-ok" /> наживо
          </span>
        </div>

        {feed.length === 0 ? (
          <Glass className="grid justify-items-center gap-3 !p-6 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-wash/8 text-accent">
              <Inbox size={26} />
            </span>
            <div className="text-[17px] font-semibold">Поки що нових заявок немає</div>
            <p className="text-[14px] text-ink-2">Щойно родина створить заявку — вона з'явиться тут миттєво.</p>
            <button type="button" className="btn-primary mt-1 w-full" onClick={createTestOrder}>
              <Plus size={18} /> Створити тестову заявку
            </button>
          </Glass>
        ) : (
          feed.map(({ o, d }) => (
            <Glass key={o.id} className="grid gap-3 !p-4">
              <div className="flex items-start gap-3">
                <CategoryIcon category={o.category} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{CATEGORIES[o.category].title}</div>
                  <div className="text-[13px] text-ink-2">{timeAgo(o.createdAt)}</div>
                </div>
                {d !== null && (
                  <span className="shrink-0 rounded-full bg-accent/15 px-2.5 py-1 text-[12px] font-semibold text-accent">
                    {formatDistance(d)} від вас
                  </span>
                )}
              </div>
              <PartiesBlock order={o} />
              <div className="flex items-center gap-2 text-[14px] text-ink-2">
                <Clock size={15} className="shrink-0" /> {o.preferredTime}
              </div>
              {d !== null && (
                <div className="flex items-center gap-2 rounded-[14px] bg-ok/12 px-3 py-2 text-[14px] font-semibold text-ok-ink">
                  <Wallet size={16} className="shrink-0" />
                  Ваш дохід: {uah(priceFor(d / 1000, o.subscription).helperPayout)} + 100% чайових
                </div>
              )}
              {o.comment && <div className="glass-inner p-3 text-[14px] text-ink-2">{o.comment}</div>}
              <button type="button" className="btn-primary w-full" onClick={() => take(o)}>
                Беру заявку
              </button>
            </Glass>
          ))
        )}
      </section>
    </div>
  );
}

/** Явне розділення: хто замовив і кому потрібна допомога. */
export function PartiesBlock({ order: o, showCall = false }: { order: Order; showCall?: boolean }) {
  return (
    <div className="glass-inner grid gap-2.5 p-3 text-[14px]">
      <div className="flex items-start gap-2">
        <span className="w-[86px] shrink-0 text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Замовник</span>
        <span className="text-ink">
          {o.customer.name}
          {o.customer.origin && <span className="text-ink-2"> · {o.customer.origin}</span>}
        </span>
      </div>
      <div className="flex items-start gap-2">
        <span className="w-[86px] shrink-0 text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Отримувач</span>
        <div className="grid gap-0.5">
          <span className="font-semibold text-ink">{o.recipient.name}</span>
          <span className="flex items-start gap-1 text-ink-2">
            <MapPin size={13} className="mt-1 shrink-0" />
            {o.recipient.address}
            {o.recipient.accessNotes ? `, ${o.recipient.accessNotes}` : ""}
          </span>
          {o.recipient.careNotes && <span className="text-[13px] text-warn-ink">{o.recipient.careNotes}</span>}
        </div>
      </div>
      {showCall && o.recipient.phone && (
        <a href={`tel:${o.recipient.phone}`} className="btn-ghost !min-h-10 w-full" onClick={() => haptic.tap()}>
          Подзвонити отримувачу
        </a>
      )}
    </div>
  );
}
