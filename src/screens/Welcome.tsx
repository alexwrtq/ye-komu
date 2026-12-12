import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { ArrowRight, ChevronLeft, Phone, FileCheck2, HandHeart, MapPin, Radio, Receipt, UsersRound } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Glass, Sheet } from "@/components/ui";
import { CITY, RELATIONS, SUPPORT } from "@/lib/data";
import { getProfile, profileActions, useProfile } from "@/lib/session";
import { haptic } from "@/lib/telegram";
import type { RecipientProfile, Role } from "@/lib/types";

export const TRUST = [
  { icon: FileCheck2, title: "Перевірка через «Дію» / BankID", text: "Або фото паспорта й селфі лише з живої камери" },
  { icon: Receipt, title: "Оплата лише по фото чека", text: "Без готівки наперед і без доступу до карток" },
  { icon: Radio, title: "Live-відмітка візиту", text: "GPS-чек-ін: ви бачите, коли помічник прийшов" },
];

/** Велике інтро — тепер живе тут, а не на головній. */
export function IntroBlock() {
  return (
    <>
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
        Нема кому допомогти рідним? <span className="text-accent">Є кому.</span>
      </h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
        Сервіс турботи з прозорою оплатою: перевірені помічники поруч з вашими рідними — продукти, аптека, допомога по дому,
        супровід чи просто компанія.
      </p>
      <div className="mt-4 grid gap-2">
        {TRUST.map(({ icon: Icon, title, text }) => (
          <div key={title} className="glass-inner flex items-center gap-3 p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-ok/15 text-ok-ink">
              <Icon size={20} />
            </span>
            <div>
              <div className="text-[15px] font-semibold">{title}</div>
              <div className="text-[13px] leading-snug text-ink-2">{text}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Dots({ step }: { step: number }) {
  return (
    <div className="flex justify-center gap-1.5" aria-label={`Крок ${step} з 3`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-accent" : "w-1.5 bg-wash/20"}`} />
      ))}
    </div>
  );
}

export function WelcomeScreen() {
  const { about } = useSearch({ from: "/welcome" });
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role | null>(null);
  const [callHelp, setCallHelp] = useState(false);

  const callButton = (
    <button
      type="button"
      onClick={() => {
        haptic.tap();
        setCallHelp(true);
      }}
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center gap-2 rounded-full border-2 border-accent bg-accent/10 px-3.5 text-[14px] font-semibold text-accent"
    >
      <Phone size={20} strokeWidth={2.4} /> Зателефонувати
    </button>
  );
  const callSheet = callHelp && (
    <Sheet title="Допомога з реєстрацією по телефону" onClose={() => setCallHelp(false)}>
      <div className="grid gap-4">
        <p className="text-[15px] leading-relaxed text-ink-2">
          Якщо вам складно заповнити анкету самостійно — зателефонуйте координатору, і ми створимо акаунт та оформимо заявку
          за вас.
        </p>
        <a href={`tel:${SUPPORT.phone}`} className="btn-primary w-full" onClick={() => haptic.tap()}>
          <Phone size={19} /> Зателефонувати зараз ({SUPPORT.phoneLabel})
        </a>
      </div>
    </Sheet>
  );

  // Повторний показ інтро з профілю.
  if (about) {
    return (
      <div className="grid gap-5 pt-2">
        <div className="flex justify-end">{callButton}</div>
        {callSheet}
        <Glass className="!p-5">
          <IntroBlock />
        </Glass>
        <button type="button" className="btn-primary w-full" onClick={() => navigate({ to: "/profile" })}>
          Зрозуміло
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-5 pt-2">
      {/* Назад · прогрес кроків · дзвінок координатору — в одному рядку */}
      <div className="flex min-h-11 items-center gap-2">
        {step > 1 ? (
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-wash/8"
            aria-label="Назад"
            onClick={() => setStep((s) => s - 1)}
          >
            <ChevronLeft size={20} />
          </button>
        ) : (
          <span className="size-11 shrink-0" aria-hidden />
        )}
        <div className="flex min-w-0 flex-1 justify-center">
          <Dots step={step} />
        </div>
        {callButton}
      </div>
      {callSheet}

      {step === 1 && (
        <>
          <Glass className="!p-5">
            <IntroBlock />
          </Glass>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => {
              haptic.tap();
              setStep(2);
            }}
          >
            Продовжити <ArrowRight size={18} />
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <div className="px-1">
            <h1 className="font-display text-[24px] font-semibold">Хто ви?</h1>
            <p className="mt-1 text-[15px] text-ink-2">Режим можна змінити будь-коли в профілі.</p>
          </div>
          {(
            [
              {
                r: "customer" as const,
                icon: UsersRound,
                title: "Я замовник (родич)",
                text: "Замовляю допомогу для мами, тата чи бабусі в Україні, навіть якщо я далеко.",
              },
              {
                r: "helper" as const,
                icon: HandHeart,
                title: "Я помічник",
                text: "Допомагаю літнім людям поруч, виконую побутові справи і заробляю: від 120 ₴ за візит + 100% чайових.",
              },
            ]
          ).map(({ r, icon: Icon, title, text }) => (
            <button
              key={r}
              type="button"
              aria-pressed={role === r}
              onClick={() => {
                haptic.select();
                setRole(r);
              }}
              className={`glass flex items-start gap-4 !p-5 text-left transition-all ${
                role === r ? "is-selected" : ""
              }`}
            >
              <span className={`grid size-12 shrink-0 place-items-center rounded-[16px] ${role === r ? "bg-brand text-white" : "bg-wash/8 text-accent"}`}>
                <Icon size={24} />
              </span>
              <span>
                <span className="block text-[17px] font-semibold">{title}</span>
                <span className="mt-1 block text-[14px] leading-snug text-ink-2">{text}</span>
              </span>
            </button>
          ))}
          <button
            type="button"
            className="btn-primary w-full"
            disabled={!role}
            onClick={() => {
              haptic.tap();
              profileActions.setRole(role!);
              if (role === "helper") {
                profileActions.finishOnboarding();
                navigate({ to: "/verify", replace: true });
              } else setStep(3);
            }}
          >
            Продовжити <ArrowRight size={18} />
          </button>
        </>
      )}

      {step === 3 && <CustomerSetup onDone={() => navigate({ to: "/", replace: true })} />}
    </div>
  );
}

function CustomerSetup({ onDone }: { onDone: () => void }) {
  const p = useProfile();
  const first = p.recipients[0];
  const [name, setName] = useState(p.customer.displayName);
  const [origin, setOrigin] = useState(p.customer.originLocation || "Варшава, Польща");
  const [rName, setRName] = useState(first?.name ?? "");
  const [relation, setRelation] = useState(first?.relation ?? "Бабуся");
  const [address, setAddress] = useState(first?.address ?? "");
  const [phone, setPhone] = useState(first?.phone ?? "");

  function finish(save: boolean) {
    haptic.success();
    if (save) {
      profileActions.updateCustomer({ displayName: name.trim() || p.customer.displayName, originLocation: origin.trim() });
      if (first && rName.trim()) {
        const r: RecipientProfile = {
          ...first,
          name: rName.trim(),
          relation,
          address: address.trim() || first.address,
          phone: phone.trim() || first.phone,
        };
        profileActions.saveRecipient(r);
      }
    } else if (!getProfile().customer.originLocation) {
      profileActions.updateCustomer({ originLocation: "Варшава, Польща" });
    }
    profileActions.finishOnboarding();
    onDone();
  }

  return (
    <>
      <div className="px-1">
        <h1 className="font-display text-[24px] font-semibold">Познайомимось</h1>
        <p className="mt-1 text-[15px] text-ink-2">Це займе хвилину. Помічник бачитиме, кому і куди йти.</p>
      </div>

      <Glass className="grid gap-3 !p-4">
        <div className="section-label">Ви — замовник</div>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ваше ім'я" />
        <input className="field" value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="Звідки замовляєте: Варшава, Польща" />
      </Glass>

      <Glass className="grid gap-3 !p-4">
        <div className="section-label">Кому допомагаємо</div>
        <input className="field" value={rName} onChange={(e) => setRName(e.target.value)} placeholder="Бабуся Галина" />
        <div className="flex flex-wrap gap-2">
          {RELATIONS.map((r) => (
            <button key={r} type="button" className="chip" data-active={relation === r} onClick={() => setRelation(r)}>
              {r}
            </button>
          ))}
        </div>
        <input className="field" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="м. Житомир, вул. Київська, 45, кв. 12" />
        <input className="field" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Телефон рідної людини" />
      </Glass>

      <button type="button" className="btn-primary w-full" onClick={() => finish(true)}>
        Зберегти і почати
      </button>
      <button type="button" className="btn-ghost w-full" onClick={() => finish(false)}>
        Заповнити пізніше
      </button>
    </>
  );
}
