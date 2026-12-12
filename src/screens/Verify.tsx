import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck,
  CircleAlert,
  CircleCheck,
  Hourglass,
  Landmark,
  LoaderCircle,
  LocateFixed,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { PhotoSlot } from "@/components/PhotoSlot";
import { Glass, ScreenTitle, Sheet, TrustBadge } from "@/components/ui";
import { DEMO_DOC_PHOTO, DEMO_SELFIE_PHOTO } from "@/lib/data";
import { getPosition, LocationError, openLocationSettings, SOURCE_LABEL } from "@/lib/location";
import { profileActions, useProfile } from "@/lib/session";
import { haptic } from "@/lib/telegram";
import type { VerifyMethod } from "@/lib/types";
import { Toggle } from "./Profile";

type Field = "identity" | "selfie" | "phone" | "about" | "gps";
const ORDER: Field[] = ["identity", "selfie", "phone", "about", "gps"];

const MSG: Record<Field, string> = {
  identity: "Обов'язково: пройдіть перевірку через Дію/BankID або зробіть фото документа з камери",
  selfie: "Обов'язково: зробіть селфі з камери",
  phone: "Введіть коректний номер телефону",
  about: "Напишіть кілька слів про себе (мін. 15 символів)",
  gps: "Увімкніть GPS-службу місцезнаходження",
};

function Section({ n, title, done, children }: { n: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <Glass className="grid min-w-0 gap-3 !p-4">
      <div className="flex items-center gap-3">
        <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white ${done ? "bg-ok" : "bg-brand"}`}>
          {done ? <CircleCheck size={16} /> : n}
        </span>
        <span className="font-semibold">{title}</span>
      </div>
      {children}
    </Glass>
  );
}

function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-[13px] font-medium text-err-ink" role="alert">
      <CircleAlert size={15} className="mt-0.5 shrink-0" /> {children}
    </p>
  );
}

export function VerifyScreen() {
  const p = useProfile();
  const v = p.verification;
  const navigate = useNavigate();
  const [mode, setMode] = useState<"eid" | "photo">(v.method === "photo" ? "photo" : "eid");
  const [phone, setPhone] = useState(v.phone);
  const [about, setAbout] = useState(v.about);
  const [eidFlow, setEidFlow] = useState<"diia" | "bankid" | null>(null);
  const [locBusy, setLocBusy] = useState(false);
  const [locNote, setLocNote] = useState<string | null>(null);
  const [locDenied, setLocDenied] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const refs: Record<Field, React.RefObject<HTMLElement | null>> = {
    identity: useRef<HTMLElement>(null),
    selfie: useRef<HTMLElement>(null),
    phone: useRef<HTMLElement>(null),
    about: useRef<HTMLElement>(null),
    gps: useRef<HTMLElement>(null),
  };

  const eidDone = (v.method === "diia" || v.method === "bankid") && !!v.eidConfirmedAt;
  const identityDone = eidDone || (v.method === "photo" && !!v.docPhoto);
  const phoneOk = phone.replace(/\D/g, "").length >= 10;
  const aboutOk = about.trim().length >= 15;

  const clearErr = (f: Field) => setErrors((e) => (e[f] ? { ...e, [f]: undefined } : e));

  async function enableLocation() {
    setLocBusy(true);
    setLocDenied(false);
    try {
      const pos = await getPosition();
      profileActions.updateVerification({ locationEnabled: true });
      setLocNote(`Отримано через ${SOURCE_LABEL[pos.source]}${pos.accuracy ? ` · ±${Math.round(pos.accuracy)} м` : ""}`);
      clearErr("gps");
      haptic.success();
    } catch (e) {
      haptic.warning();
      setLocDenied(e instanceof LocationError && e.reason === "denied");
      setLocNote(e instanceof Error ? e.message : "Геолокація недоступна");
    } finally {
      setLocBusy(false);
    }
  }

  function submit() {
    const next: Partial<Record<Field, string>> = {};
    if (!identityDone) next.identity = MSG.identity;
    if (!v.selfiePhoto) next.selfie = MSG.selfie;
    if (!phoneOk) next.phone = MSG.phone;
    if (!aboutOk) next.about = MSG.about;
    if (!v.locationEnabled) next.gps = MSG.gps;
    setErrors(next);

    const first = ORDER.find((f) => next[f]);
    if (first) {
      haptic.warning();
      const el = refs[first].current;
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => el?.focus({ preventScroll: true }), 350);
      return;
    }

    const eid = v.method === "diia" || v.method === "bankid";
    profileActions.updateVerification({
      phone: phone.trim(),
      about: about.trim(),
      status: eid ? "approved" : "pending",
      submittedAt: new Date().toISOString(),
      approvedAt: eid ? new Date().toISOString() : null,
    });
    haptic.success();
    if (eid) {
      profileActions.setRole("helper");
      toast.success(`✅ Реєстрацію завершено — ${v.method === "diia" ? "підтверджено через Дію" : "підтверджено через BankID"}`);
      navigate({ to: "/", replace: true });
    } else {
      toast.success("Дані надіслано на перевірку");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function approveDemo() {
    profileActions.updateVerification({ status: "approved", approvedAt: new Date().toISOString() });
    profileActions.setRole("helper");
    haptic.success();
    toast.success("✅ Ви — верифікований помічник");
    navigate({ to: "/", replace: true });
  }

  function confirmEid(method: Exclude<VerifyMethod, "photo">) {
    profileActions.updateVerification({ method, eidConfirmedAt: new Date().toISOString() });
    clearErr("identity");
    haptic.success();
    toast.success(method === "diia" ? "Особу підтверджено через Дію" : "Особу підтверджено через BankID НБУ");
    setEidFlow(null);
  }

  if (v.status === "approved") {
    return (
      <div className="grid gap-5">
        <ScreenTitle title="Верифікація помічника" />
        <Glass className="grid justify-items-center gap-3 !p-6 text-center">
          <BadgeCheck size={40} className="text-ok-ink" />
          <div className="text-[18px] font-semibold">✅ Верифікований помічник</div>
          <TrustBadge via={v.method ?? "photo"} />
          <p className="text-[14px] text-ink-2">
            тел. {v.phone}
            <br />
            Геолокація {v.locationEnabled ? "увімкнена" : "вимкнена — увімкніть у профілі"}
          </p>
          <button type="button" className="btn-primary w-full" onClick={() => navigate({ to: "/" })}>
            До заявок поруч
          </button>
        </Glass>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4">
      <ScreenTitle title="Реєстрація помічника" subtitle="Родини довіряють вам найрідніших — тому перевіряємо кожного." />

      {v.status === "pending" && (
        <Glass className="grid gap-3 !bg-warn/15 !p-4">
          <div className="flex items-center gap-3">
            <Hourglass size={22} className="shrink-0 text-warn-ink" />
            <div>
              <div className="font-semibold">На перевірці</div>
              <div className="text-[13px] text-ink-2">Фото документа перевіряємо до 24 годин. У демо можна схвалити одразу.</div>
            </div>
          </div>
          <button type="button" className="btn-primary w-full" onClick={approveDemo}>
            Завершити демо-перевірку (Схвалити)
          </button>
        </Glass>
      )}

      {/* 1. Особа */}
      <Section n={1} title="Підтвердження особи" done={identityDone}>
        <div className="grid grid-cols-2 gap-1 rounded-full bg-wash/8 p-1" role="tablist">
          {(
            [
              ["eid", "Дія / BankID"],
              ["photo", "Фото паспорта"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`h-10 min-w-0 truncate rounded-full px-2 text-[14px] font-semibold ${mode === m ? "bg-brand text-white" : "text-ink-2"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "eid" ? (
          <div
            ref={refs.identity as React.RefObject<HTMLDivElement>}
            tabIndex={-1}
            className={`glass-inner grid gap-2.5 p-3 outline-none ${errors.identity ? "has-error" : ""}`}
          >
            <div className="flex items-center gap-2 text-[13px] font-semibold text-accent">
              <ShieldCheck size={15} /> Пріоритетний спосіб · ви будете вище в списку
            </div>
            {eidDone ? (
              <div className="flex flex-wrap items-center gap-2">
                <TrustBadge via={v.method!} />
              </div>
            ) : (
              <>
                <button type="button" className="btn-primary w-full" onClick={() => setEidFlow("diia")}>
                  <Smartphone size={18} /> Підтвердити через Дія.Підпис
                </button>
                <button type="button" className="btn-ghost w-full" onClick={() => setEidFlow("bankid")}>
                  <Landmark size={18} /> Підтвердити через BankID НБУ
                </button>
              </>
            )}
            {errors.identity && <ErrorText>{errors.identity}</ErrorText>}
          </div>
        ) : (
          <PhotoSlot
            ref={refs.identity as React.RefObject<HTMLDivElement>}
            label="Паспорт / ID-картка"
            hint="Сфотографуйте розворот з фото живою камерою"
            value={v.docPhoto}
            demoUrl={DEMO_DOC_PHOTO}
            facing="environment"
            error={errors.identity}
            onChange={(url) => {
              profileActions.updateVerification({ docPhoto: url, method: "photo" });
              clearErr("identity");
            }}
          />
        )}

        <PhotoSlot
          ref={refs.selfie as React.RefObject<HTMLDivElement>}
          label="Селфі"
          hint="Обличчя добре видно, без окулярів і маски. Стане вашим фото в профілі."
          value={v.selfiePhoto}
          demoUrl={DEMO_SELFIE_PHOTO}
          facing="user"
          error={errors.selfie}
          onChange={(url, avatar) => {
            profileActions.updateVerification({ selfiePhoto: url, avatar });
            clearErr("selfie");
          }}
        />
      </Section>

      {/* 2. Про себе */}
      <Section n={2} title="Контакти та про себе" done={phoneOk && aboutOk}>
        <label className="grid gap-1.5">
          <span className="section-label">Ваш телефон</span>
          <input
            ref={refs.phone as React.RefObject<HTMLInputElement>}
            className="field"
            type="tel"
            inputMode="tel"
            value={phone}
            aria-invalid={!!errors.phone}
            onChange={(e) => {
              setPhone(e.target.value);
              clearErr("phone");
            }}
            onBlur={() => profileActions.updateVerification({ phone: phone.trim() })}
            placeholder="+380 67 123 45 67"
          />
          {errors.phone && <ErrorText>{errors.phone}</ErrorText>}
        </label>
        <label className="grid gap-1.5">
          <span className="section-label">Кілька слів про себе</span>
          <textarea
            ref={refs.about as React.RefObject<HTMLTextAreaElement>}
            className="field min-h-[96px] resize-none"
            value={about}
            maxLength={300}
            aria-invalid={!!errors.about}
            onChange={(e) => {
              setAbout(e.target.value);
              if (e.target.value.trim().length >= 15) clearErr("about");
            }}
            onBlur={() => profileActions.updateVerification({ about: about.trim() })}
            placeholder="Наприклад: живу поруч на Київській, медична освіта, спокійно та уважно допомагаю літнім людям"
          />
          <span className="text-right text-[12px] text-ink-3">{about.trim().length}/15+</span>
          {errors.about && <ErrorText>{errors.about}</ErrorText>}
        </label>
      </Section>

      {/* 3. GPS */}
      <Section n={3} title="Служба геолокації" done={v.locationEnabled}>
        <p className="text-[13px] leading-relaxed text-ink-2">
          Геолокація потрібна лише під час візиту: родина бачить, що ви прийшли саме за адресою (GPS-чек-ін), а координати
          допомагають у разі SOS. Поза візитами ми їх не відстежуємо.
        </p>
        <div ref={refs.gps as React.RefObject<HTMLDivElement>} tabIndex={-1} className={`grid gap-2 rounded-[16px] outline-none ${errors.gps ? "has-error p-2" : ""}`}>
          {v.locationEnabled ? (
            <div className="flex items-center gap-2 text-[14px] text-ok-ink">
              <LocateFixed size={16} /> Геолокацію увімкнено{locNote ? ` · ${locNote}` : ""}
            </div>
          ) : (
            <>
              <button type="button" className="btn-primary w-full" onClick={enableLocation} disabled={locBusy}>
                {locBusy ? <LoaderCircle size={18} className="animate-spin" /> : <LocateFixed size={18} />}
                Увімкнути геолокацію
              </button>
              {locNote && <p className="text-[13px] text-err-ink">{locNote}</p>}
              {locDenied && (
                <button
                  type="button"
                  className="text-left text-[13px] font-semibold text-accent"
                  onClick={() => openLocationSettings() || toast("Дозвольте геолокацію в налаштуваннях браузера")}
                >
                  Відкрити налаштування доступу
                </button>
              )}
            </>
          )}
          {errors.gps && <ErrorText>{errors.gps}</ErrorText>}
        </div>
        <div className="glass-inner flex items-center gap-3 p-3">
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold">Демо-GPS (Житомир)</div>
            <div className="text-[12px] text-ink-2">Якщо GPS недоступний на сцені</div>
          </div>
          <Toggle
            checked={p.demoGps}
            label="Демо-GPS"
            onChange={(on) => {
              profileActions.setDemoGps(on);
              if (on) setTimeout(() => void enableLocation(), 0);
            }}
          />
        </div>
      </Section>

      {v.status !== "pending" && (
        <button type="button" className="btn-primary w-full" onClick={submit}>
          <ShieldCheck size={18} /> Завершити реєстрацію
        </button>
      )}

      {eidFlow && <EidSheet kind={eidFlow} onClose={() => setEidFlow(null)} onConfirm={() => confirmEid(eidFlow)} />}
    </div>
  );
}

/** Демо-сценарій «Дія.Підпис» / BankID НБУ у 2 дотики. */
function EidSheet({ kind, onClose, onConfirm }: { kind: "diia" | "bankid"; onClose: () => void; onConfirm: () => void }) {
  const [stage, setStage] = useState<"start" | "waiting">("start");
  const isDiia = kind === "diia";
  return (
    <Sheet
      title={isDiia ? "Дія.Підпис" : "BankID НБУ"}
      subtitle={isDiia ? "Підтвердження особи через застосунок «Дія»" : "Підтвердження особи через ваш банк"}
      onClose={onClose}
    >
      {stage === "start" ? (
        <div className="grid gap-3">
          <div className="glass-inner grid gap-1.5 p-3 text-[14px] text-ink-2">
            <span>«Є кому» отримає лише: ПІБ, дату народження та підтвердження, що документ дійсний.</span>
            <span className="text-[12px] text-ink-3">Демо-режим: справжній запит не надсилається.</span>
          </div>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => {
              haptic.tap();
              setStage("waiting");
            }}
          >
            {isDiia ? "Надіслати запит у «Дію»" : "Обрати банк і увійти"}
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="glass-inner flex items-center gap-3 p-3 text-[14px]">
            <LoaderCircle size={18} className="shrink-0 animate-spin text-accent" />
            {isDiia ? "Запит у «Дії» — підтвердьте підписання у застосунку" : "Очікуємо підтвердження від банку"}
          </div>
          <button type="button" className="btn-primary w-full" onClick={onConfirm}>
            <BadgeCheck size={18} /> Підтвердити (демо)
          </button>
        </div>
      )}
    </Sheet>
  );
}
