import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck,
  ChevronRight,
  HeartHandshake,
  Moon,
  Sun,
  Info,
  LocateFixed,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Glass, ScreenTitle } from "@/components/ui";
import { SUBSCRIPTION, ZONES, uah } from "@/lib/pricing";
import { setTheme, useTheme } from "@/lib/theme";
import { openLocationSettings, SOURCE_LABEL } from "@/lib/location";
import { initialsOf, isHelperReady, profileActions, useProfile } from "@/lib/session";
import { haptic } from "@/lib/telegram";
import { useMyPosition } from "@/lib/useMyPosition";
import type { Role } from "@/lib/types";

export function ProfileScreen() {
  const p = useProfile();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(p.customer.displayName);
  const [origin, setOrigin] = useState(p.customer.originLocation);
  const [confirmReset, setConfirmReset] = useState(false);

  function switchRole(r: Role) {
    if (r === p.role) return;
    haptic.select();
    profileActions.setRole(r);
    if (r === "helper" && !isHelperReady(p.verification)) {
      toast("Щоб брати заявки, пройдіть верифікацію помічника");
      navigate({ to: "/verify" });
    } else {
      toast.success(r === "helper" ? "Режим помічника" : "Режим замовника");
    }
  }

  return (
    <div className="grid gap-5">
      <ScreenTitle title="Профіль" />

      {/* Користувач */}
      <Glass className="grid gap-3 !p-4">
        <div className="flex items-center gap-3">
          {p.user.photoUrl ? (
            <img src={p.user.photoUrl} alt="" className="size-14 rounded-full object-cover" />
          ) : (
            <div className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-[#0137FC] to-[#06B6D4] text-[18px] font-semibold">
              {initialsOf(p.customer.displayName) || <UserRound />}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-semibold">{p.customer.displayName}</div>
            <div className="truncate text-[13px] text-ink-2">{p.customer.originLocation || "Місто не вказано"}</div>
          </div>
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className="grid size-9 place-items-center rounded-full bg-wash/8"
            aria-label="Редагувати профіль"
          >
            <Pencil size={16} />
          </button>
        </div>
        {editing && (
          <div className="grid gap-2">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ім'я" />
            <input className="field" value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="Місто / країна: Варшава, Польща" />
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => {
                profileActions.updateCustomer({ displayName: name.trim() || p.customer.displayName, originLocation: origin.trim() });
                setEditing(false);
                toast.success("Збережено");
              }}
            >
              Зберегти
            </button>
          </div>
        )}
      </Glass>

      {/* Режим */}
      <section className="grid gap-2.5">
        <h2 className="section-label px-1">Режим додатку</h2>
        <div className="glass grid grid-cols-2 gap-1 !rounded-full p-1" role="tablist">
          {(
            [
              ["customer", "Я замовник"],
              ["helper", "Я помічник"],
            ] as const
          ).map(([r, label]) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={p.role === r}
              onClick={() => switchRole(r)}
              className={`h-11 rounded-full text-[15px] font-semibold transition-all ${
                p.role === r ? "bg-brand text-white shadow-[0_4px_14px_-4px_rgba(1,55,252,0.9)]" : "text-ink-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <ThemeSection />

      {p.role === "customer" ? (
        <>
          <SubscriptionSection />
          <RecipientsSection />
        </>
      ) : (
        <HelperSection />
      )}

      <Glass className="grid gap-1 !p-2">
        <Link to="/welcome" search={{ about: true }} className="flex items-center gap-3 rounded-[16px] px-3 py-3">
          <Info size={18} className="text-accent" />
          <span className="flex-1 font-medium">Про сервіс «Є кому»</span>
          <ChevronRight size={18} className="text-ink-3" />
        </Link>
        {confirmReset ? (
          <div className="flex items-center gap-2 px-3 py-2">
            <span className="flex-1 text-[14px] text-ink-2">Скинути все і почати онбординг?</span>
            <button type="button" className="btn-ghost !min-h-9 !px-3 !text-err-ink" onClick={() => profileActions.resetAll()}>
              Так
            </button>
            <button type="button" className="btn-ghost !min-h-9 !px-3" onClick={() => setConfirmReset(false)}>
              Ні
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="flex items-center gap-3 rounded-[16px] px-3 py-3 text-left">
            <RotateCcw size={18} className="text-err-ink" />
            <span className="flex-1 font-medium">Скинути демо-дані</span>
          </button>
        )}
      </Glass>
    </div>
  );
}

function RecipientsSection() {
  const p = useProfile();
  return (
    <section className="grid gap-2.5">
      <h2 className="section-label px-1">Мої рідні (отримувачі допомоги)</h2>
      <Glass className="grid gap-2">
        {p.recipients.map((r) => (
          <Link key={r.id} to="/recipient" search={{ id: r.id }} className="glass-inner flex items-center gap-3 p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-wash/8 text-accent">
              <UserRound size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-semibold">
                {r.name} <span className="text-[13px] font-normal text-ink-3">· {r.relation}</span>
              </div>
              <div className="truncate text-[13px] text-ink-2">{r.address}</div>
            </div>
            <ChevronRight size={18} className="shrink-0 text-ink-3" />
          </Link>
        ))}
        <Link to="/recipient" search={{ id: "" }} className="btn-ghost w-full">
          <Plus size={16} /> Додати отримувача
        </Link>
      </Glass>
    </section>
  );
}

function HelperSection() {
  const p = useProfile();
  const v = p.verification;
  const { pos, error, loading, refresh } = useMyPosition(v.locationEnabled);

  return (
    <section className="grid gap-2.5">
      <h2 className="section-label px-1">Верифікація та геолокація</h2>
      <Glass className="grid gap-2.5 !p-3.5">
        <Link to="/verify" className="glass-inner flex items-center gap-3 p-3">
          {v.status === "approved" ? (
            <BadgeCheck size={22} className="text-ok-ink" />
          ) : (
            <ShieldAlert size={22} className="text-warn-ink" />
          )}
          <div className="flex-1">
            <div className="font-semibold">
              {v.status === "approved" ? "✅ Верифікований помічник" : v.status === "pending" ? "На перевірці" : "Не верифіковано"}
            </div>
            <div className="text-[13px] text-ink-2">
              {v.method === "diia" ? "Дія ✓" : v.method === "bankid" ? "BankID ✓" : `Документ ${v.docPhoto ? "✓" : "—"}`} · Селфі{" "}
              {v.selfiePhoto ? "✓" : "—"} · Про себе {v.about ? "✓" : "—"}
            </div>
          </div>
          <ChevronRight size={18} className="text-ink-3" />
        </Link>

        <div className="glass-inner grid gap-2 p-3">
          <div className="flex items-center gap-3">
            <LocateFixed size={20} className={v.locationEnabled ? "text-ok-ink" : "text-ink-3"} />
            <div className="flex-1">
              <div className="font-semibold">Служба геолокації</div>
              <div className="text-[13px] text-ink-2">
                {!v.locationEnabled
                  ? "Вимкнено"
                  : loading
                    ? "Визначаємо місце…"
                    : pos
                      ? `Активна · ${SOURCE_LABEL[pos.source]}${pos.accuracy ? ` · ±${Math.round(pos.accuracy)} м` : ""}`
                      : (error?.message ?? "Немає координат")}
              </div>
            </div>
            <Toggle
              checked={v.locationEnabled}
              label="Служба геолокації"
              onChange={async (on) => {
                profileActions.updateVerification({ locationEnabled: on });
                if (on) {
                  const got = await refresh();
                  if (!got) toast("Не вдалося отримати координати — можна увімкнути демо-GPS");
                }
              }}
            />
          </div>
          {error?.reason === "denied" && (
            <button type="button" className="text-left text-[13px] font-semibold text-accent" onClick={() => openLocationSettings() || toast("Дозвольте геолокацію в налаштуваннях браузера")}>
              Відкрити налаштування доступу
            </button>
          )}
        </div>

        <div className="glass-inner flex items-center gap-3 p-3">
          <div className="flex-1">
            <div className="font-semibold">Демо-GPS (Житомир)</div>
            <div className="text-[13px] text-ink-2">Імітує прибуття до адреси отримувача — для презентації</div>
          </div>
          <Toggle
            checked={p.demoGps}
            label="Демо-GPS"
            onChange={(on) => {
              profileActions.setDemoGps(on);
              setTimeout(() => void refresh(), 0);
            }}
          />
        </div>
      </Glass>
    </section>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        haptic.select();
        onChange(!checked);
      }}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-ok" : "bg-wash/15"}`}
    >
      <span className={`absolute top-0.5 size-6 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

function ThemeSection() {
  const theme = useTheme();
  return (
    <section className="grid gap-2.5">
      <h2 className="section-label px-1">Тема оформлення</h2>
      <div className="glass grid grid-cols-2 gap-1 !rounded-full p-1" role="radiogroup" aria-label="Тема оформлення">
        {(
          [
            ["dark", "Темна", Moon],
            ["light", "Світла", Sun],
          ] as const
        ).map(([t, label, Icon]) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            onClick={() => {
              haptic.select();
              setTheme(t);
            }}
            className={`flex h-11 items-center justify-center gap-2 rounded-full text-[15px] font-semibold transition-all ${
              theme === t ? "bg-brand text-white shadow-[0_4px_14px_-4px_rgba(1,55,252,0.9)]" : "text-ink-2"
            }`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>
    </section>
  );
}

function SubscriptionSection() {
  const { subscription: sub } = useProfile();
  return (
    <section className="grid gap-2.5">
      <h2 className="section-label px-1">Підписка</h2>
      <Glass className="grid gap-3 !p-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-brand text-white">
            <HeartHandshake size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">«{SUBSCRIPTION.name}»</div>
            <div className="text-[13px] leading-snug text-ink-2">
              {uah(SUBSCRIPTION.price)}/міс · {SUBSCRIPTION.visits} візити. До 3,5 км — 0 ₴, далі — доплата +45 / +95 ₴ помічнику.
            </div>
          </div>
        </div>
        {sub.active ? (
          <>
            <div className="flex items-center justify-between rounded-[14px] bg-ok/12 px-3 py-2.5">
              <span className="text-[14px] font-semibold text-ok-ink">
                Залишилось {sub.visitsLeft} з {SUBSCRIPTION.visits} візитів
              </span>
              <span className="flex gap-1" aria-hidden>
                {Array.from({ length: SUBSCRIPTION.visits }, (_, i) => (
                  <span key={i} className={`size-2.5 rounded-full ${i < sub.visitsLeft ? "bg-ok" : "bg-wash/20"}`} />
                ))}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className="btn-ghost !min-h-11 !text-[14px]"
                onClick={() => {
                  profileActions.activateSubscription();
                  toast.success("Пакет поповнено (демо)");
                }}
              >
                Поповнити
              </button>
              <button
                type="button"
                className="btn-ghost !min-h-11 !text-[14px] !text-err-ink"
                onClick={() => {
                  profileActions.cancelSubscription();
                  toast("Підписку вимкнено");
                }}
              >
                Вимкнути
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => {
              haptic.success();
              profileActions.activateSubscription();
              toast.success("Демо-підписку «Спокій за батьків» підключено");
            }}
          >
            Підключити за {uah(SUBSCRIPTION.price)}/міс (демо)
          </button>
        )}
        <details className="text-[13px] text-ink-2">
          <summary className="cursor-pointer font-semibold text-accent">Тарифи без підписки</summary>
          <div className="mt-2 grid gap-1">
            {ZONES.map((z) => (
              <div key={z.zone} className="flex justify-between gap-2">
                <span>
                  Зона {z.zone} · {z.name} ({z.zone === 4 ? "> 6 км" : `до ${String(z.maxKm).replace(".", ",")} км`})
                </span>
                <span className="shrink-0 font-semibold text-ink">{uah(z.client)}</span>
              </div>
            ))}
            <div className="mt-1 text-[12px] text-ink-3">Покупки — 1:1 по чеку без націнки. Чайові — 100% помічнику.</div>
          </div>
        </details>
      </Glass>
    </section>
  );
}
