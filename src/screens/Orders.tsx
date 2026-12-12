import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Camera,
  CircleCheck,
  ClipboardList,
  Clock,
  FileImage,
  Heart,
  LoaderCircle,
  MessageCircle,
  Wallet,
  Navigation,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { OrderMap } from "@/components/MapView";
import { CategoryIcon, Glass, OrderChatSheet, ScreenTitle } from "@/components/ui";
import { uah } from "@/lib/pricing";
import { CATEGORIES, DEMO_RECEIPT_AMOUNT, DEMO_RECEIPT_URL, STATUS_LABEL } from "@/lib/data";
import { HELPER_ACTIVE, formatTime, formatUAH, isCustomerActive } from "@/lib/helpers";
import { ARRIVAL_RADIUS_M, distanceM, formatDistance, getPosition, LocationError, openLocationSettings } from "@/lib/location";
import { getProfile, selfHelperSnapshot, useProfile } from "@/lib/session";
import { updateOrder, uploadReceiptImage, useOrders } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import type { Order } from "@/lib/types";
import { ActiveOrderRow, PartiesBlock } from "./Home";

export function OrdersScreen() {
  const { role } = useProfile();
  return role === "helper" ? <HelperOrders /> : <CustomerOrders />;
}

/* ═════════════ Замовник ═════════════ */

function CustomerOrders() {
  const p = useProfile();
  const mine = useOrders().filter((o) => o.ordererId === p.user.id);
  const active = mine.filter(isCustomerActive);
  const history = mine.filter((o) => !isCustomerActive(o));

  return (
    <div className="grid gap-5">
      <ScreenTitle title="Замовлення" subtitle="Live-статуси, чеки та історія" />
      <section className="grid gap-2.5">
        <h2 className="section-label px-1">Активні · {active.length}</h2>
        {active.length === 0 ? (
          <Glass className="grid justify-items-center gap-3 !p-6 text-center">
            <ClipboardList size={28} className="text-accent" />
            <p className="text-[14px] text-ink-2">Активних заявок немає</p>
            <Link to="/create" search={{ category: "" }} className="btn-primary w-full">
              Створити заявку
            </Link>
          </Glass>
        ) : (
          active.map((o) => <ActiveOrderRow key={o.id} order={o} />)
        )}
      </section>

      {history.length > 0 && (
        <section className="grid gap-2.5">
          <h2 className="section-label px-1">Історія</h2>
          {history.map((o) => (
            <Link key={o.id} to="/order" search={{ id: o.id }}>
              <Glass className="grid gap-1.5 !p-3.5">
                <div className="flex items-center gap-3">
                  <CategoryIcon category={o.category} size={18} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">
                      {CATEGORIES[o.category].short} · {o.recipient.name}
                    </div>
                    <div className="truncate text-[13px] text-ink-2">
                      {new Date(o.createdAt).toLocaleDateString("uk-UA", { day: "numeric", month: "long" })}
                      {o.helper ? ` · ${o.helper.name}` : ""}
                    </div>
                  </div>
                  <span className={`text-[12px] font-semibold ${o.status === "cancelled" ? "text-ink-3" : "text-ok-ink"}`}>
                    {STATUS_LABEL[o.status]}
                  </span>
                </div>
                {o.status === "done" && (
                  <div className="flex flex-wrap gap-x-3 gap-y-1 pl-[52px] text-[12px] text-ink-2">
                    {o.receipt && <span>Чек {formatUAH(o.receipt.amount)}</span>}
                    {o.tipAmount > 0 && <span>Чайові {formatUAH(o.tipAmount)}</span>}
                    {o.review && (
                      <span className="inline-flex items-center gap-1">
                        <Star size={12} className="fill-[#FBBF24] text-[#FBBF24]" /> {o.review.rating}
                      </span>
                    )}
                  </div>
                )}
              </Glass>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

/* ═════════════ Помічник ═════════════ */

function HelperOrders() {
  const p = useProfile();
  const me = selfHelperSnapshot(p);
  const orders = useOrders();
  const job = orders.find((o) => o.helper?.id === me.id && HELPER_ACTIVE.includes(o.status));
  const done = orders.filter((o) => o.helper?.id === me.id && o.status === "done");
  const tips = done.reduce((s, o) => s + (o.tipAmount || 0), 0);
  const earned = done.reduce((s, o) => s + (o.pricing?.helperPayout ?? 0), 0);

  return (
    <div className="grid gap-5">
      <ScreenTitle
        title={job ? "Ваш візит" : "Замовлення"}
        subtitle={job ? "Позначайте кожен крок — родина бачить усе наживо." : "Поточна робота та історія візитів"}
      />

      {job ? (
        <JobPanel order={job} />
      ) : (
        <Glass className="grid justify-items-center gap-3 !p-6 text-center">
          <ClipboardList size={28} className="text-accent" />
          <p className="text-[14px] text-ink-2">Зараз немає активного візиту</p>
          <Link to="/" className="btn-primary w-full">
            До заявок поруч
          </Link>
        </Glass>
      )}

      <section className="grid gap-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="section-label">Виконані · {done.length}</h2>
          {done.length > 0 && (
            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-ok-ink">
              <Wallet size={13} /> {uah(earned)}
              {tips > 0 && (
                <span className="inline-flex items-center gap-1 text-pink-ink">
                  + <Heart size={12} /> {uah(tips)}
                </span>
              )}
            </span>
          )}
        </div>
        {done.map((o) => (
          <Glass key={o.id} className="flex items-center gap-3 !p-3.5">
            <CategoryIcon category={o.category} size={18} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">
                {CATEGORIES[o.category].short} · {o.recipient.name}
              </div>
              <div className="truncate text-[13px] text-ink-2">
                {formatTime(o.completedAt)} · {o.customer.name}
              </div>
            </div>
            <div className="text-right text-[12px]">
              {o.pricing && <div className="font-semibold text-ok-ink">{uah(o.pricing.helperPayout)}</div>}
              {o.tipAmount > 0 ? (
                <div className="font-semibold text-pink-ink">+{uah(o.tipAmount)} чайові</div>
              ) : (
                <div className="text-ink-3">{o.paidAt ? "без чайових" : "очікує оплати"}</div>
              )}
              {o.review && (
                <div className="inline-flex items-center gap-1 text-ink-2">
                  <Star size={11} className="fill-[#FBBF24] text-[#FBBF24]" /> {o.review.rating}
                </div>
              )}
            </div>
          </Glass>
        ))}
      </section>
    </div>
  );
}

function JobPanel({ order }: { order: Order }) {
  const meta = CATEGORIES[order.category];
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState(false);

  // У дорозі — оновлюємо координати помічника кожні 15 с (замовник бачить рух на карті).
  useEffect(() => {
    if (order.status !== "on_the_way" || getProfile().demoGps) return; // демо-GPS: рух показує кнопка симуляції
    const t = setInterval(async () => {
      try {
        const pos = await getPosition(order.recipient.coords);
        await updateOrder(order.id, { helperLastCoords: { lat: pos.lat, lng: pos.lng, at: new Date().toISOString() } });
      } catch {
        /* без GPS — пропускаємо оновлення */
      }
    }, 15000);
    return () => clearInterval(t);
  }, [order.status, order.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = order.status === "accepted" ? 1 : order.status === "on_the_way" ? 2 : 3;
  const receiptDone = !meta.needsReceipt || !!order.receipt;

  async function act(patch: Partial<Order>, msg: string, success = false) {
    setBusy(true);
    try {
      await updateOrder(order.id, patch);
      success ? haptic.success() : haptic.tap();
      toast.success(msg);
    } catch {
      toast.error("Немає з'єднання. Спробуйте ще раз.");
    } finally {
      setBusy(false);
    }
  }

  async function depart() {
    setBusy(true);
    let coords: Order["helperLastCoords"] = order.helperLastCoords;
    try {
      const pos = await getPosition();
      coords = { lat: pos.lat, lng: pos.lng, at: new Date().toISOString() };
    } catch {
      /* виїзд без координат — не блокуємо */
    }
    setBusy(false);
    await act({ status: "on_the_way", helperLastCoords: coords }, "Родина бачить, що ви в дорозі");
  }

  /** GPS-чек-ін: фіксуємо arrivedAt, координати і відстань до адреси отримувача. */
  async function arrive() {
    setBusy(true);
    try {
      const pos = await getPosition(order.recipient.coords);
      const d = Math.round(distanceM(pos, order.recipient.coords));
      const now = new Date().toISOString();
      await updateOrder(order.id, {
        status: "arrived",
        arrivedAt: now,
        arrival: { lat: pos.lat, lng: pos.lng, distanceM: d, source: pos.source },
        helperLastCoords: { lat: pos.lat, lng: pos.lng, at: now },
      });
      if (d <= ARRIVAL_RADIUS_M) {
        haptic.success();
        toast.success(`GPS підтверджено · ${formatDistance(d)} від адреси`);
      } else {
        haptic.warning();
        toast.warning(`Ви за ${formatDistance(d)} від адреси — родина побачить це`);
      }
    } catch (e) {
      haptic.warning();
      const denied = e instanceof LocationError && e.reason === "denied";
      toast.error(denied ? "Доступ до геолокації вимкнено" : "Не вдалося визначити місце", {
        description: "Увімкніть геолокацію або демо-GPS у профілі",
        action: denied ? { label: "Налаштування", onClick: () => openLocationSettings() } : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <Glass className="grid gap-3 !p-4">
        <div className="flex items-center gap-3">
          <CategoryIcon category={order.category} />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{meta.title}</div>
            <div className="flex items-center gap-1 text-[13px] text-ink-2">
              <Clock size={12} /> {order.preferredTime}
            </div>
          </div>
        </div>
        <PartiesBlock order={order} showCall />
        {order.comment && <div className="glass-inner p-3 text-[14px] text-ink-2">{order.comment}</div>}
        {order.pricing && (
          <div className="flex items-center gap-2 rounded-[14px] bg-ok/12 px-3 py-2 text-[14px] font-semibold text-ok-ink">
            <Wallet size={16} className="shrink-0" /> Ваш дохід: {uah(order.pricing.helperPayout)} + 100% чайових
          </div>
        )}
        <OrderMap
          home={order.recipient.coords}
          homeLabel={order.recipient.name}
          helper={order.helperLastCoords}
          helperName="Ви"
          arrived={!!order.arrivedAt}
        />
        <button type="button" className="btn-ghost w-full" onClick={() => setChat(true)}>
          <MessageCircle size={18} /> Написати замовнику
          {order.chat.some((m) => m.from === "customer") && (
            <span className="rounded-full bg-sos px-1.5 text-[11px] font-bold text-white">{order.chat.filter((m) => m.from === "customer").length}</span>
          )}
        </button>
        {chat && <OrderChatSheet order={order} me="helper" onClose={() => setChat(false)} />}
      </Glass>

      <Glass className="grid gap-2 !p-4">
        <StepRow n={1} label="Вирушаю" state={step > 1 ? "done" : "current"}>
          <button type="button" className="btn-primary w-full" disabled={busy} onClick={depart}>
            <Navigation size={18} /> Вирушаю
          </button>
        </StepRow>

        <StepRow
          n={2}
          label="Я на місці (GPS)"
          note={order.arrival ? `📍 ${formatDistance(order.arrival.distanceM)} · ${formatTime(order.arrivedAt)}` : undefined}
          state={step > 2 ? "done" : step === 2 ? "current" : "todo"}
        >
          <button type="button" className="btn-primary w-full !bg-ok !bg-none" disabled={busy} onClick={arrive}>
            {busy ? <LoaderCircle size={18} className="animate-spin" /> : <CircleCheck size={18} />} Я на місці
          </button>
        </StepRow>

        {meta.needsReceipt && (
          <StepRow
            n={3}
            label="Фото чека"
            note={order.receipt ? `${formatUAH(order.receipt.amount)} · надіслано` : undefined}
            state={order.receipt ? "done" : step === 3 ? "current" : "todo"}
          >
            <ReceiptUpload order={order} />
          </StepRow>
        )}

        <StepRow n={meta.needsReceipt ? 4 : 3} label="Завершити візит" state={step === 3 && receiptDone ? "current" : "todo"}>
          <button
            type="button"
            className="btn-primary w-full"
            disabled={busy}
            onClick={() => act({ status: "done", completedAt: new Date().toISOString() }, "Візит завершено. Дякуємо!", true)}
          >
            Завершити візит
          </button>
        </StepRow>
      </Glass>

      <p className="px-1 text-[12px] leading-relaxed text-ink-3">
        Нагадування: не беріть готівку і не користуйтеся картками чи документами людини. Витрати відшкодовує родина за
        фото чека.
      </p>
    </div>
  );
}

function StepRow({
  n,
  label,
  note,
  state,
  children,
}: {
  n: number;
  label: string;
  note?: string;
  state: "todo" | "current" | "done";
  children: ReactNode;
}) {
  return (
    <div className={`glass-inner grid gap-3 p-3 ${state === "todo" ? "opacity-50" : ""}`}>
      <div className="flex items-center gap-3">
        <span
          className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${
            state === "done" ? "bg-ok text-white" : state === "current" ? "bg-brand text-white" : "bg-wash/10 text-ink-3"
          }`}
        >
          {state === "done" ? <CircleCheck size={16} /> : n}
        </span>
        <span className="flex-1 font-semibold">{label}</span>
        {note && <span className="text-[12px] text-ok-ink">{note}</span>}
      </div>
      {state === "current" && children}
    </div>
  );
}

function ReceiptUpload({ order }: { order: Order }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [useDemo, setUseDemo] = useState(false);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const value = Number(amount.replace(",", "."));
  const hasImage = !!file || useDemo;
  const valid = hasImage && value > 0 && value < 100000;

  function pickDemo() {
    haptic.tap();
    setFile(null);
    setUseDemo(true);
    setPreview(DEMO_RECEIPT_URL);
    setAmount(DEMO_RECEIPT_AMOUNT.toFixed(2).replace(".", ","));
  }

  async function send() {
    if (!valid) return;
    setBusy(true);
    try {
      const url = await uploadReceiptImage(order.id, useDemo ? null : file, DEMO_RECEIPT_URL);
      await updateOrder(order.id, {
        receipt: { url, amount: Math.round(value * 100) / 100, uploadedAt: new Date().toISOString() },
      });
      haptic.success();
      toast.success("Чек надіслано родині");
    } catch (e) {
      console.error(e);
      toast.error("Не вдалося завантажити фото. Спробуйте демо-чек.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2.5">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setUseDemo(false);
          setFile(f);
          setPreview(URL.createObjectURL(f));
        }}
      />
      {preview ? (
        <div className="flex items-center gap-3">
          <img src={preview} alt="Чек" className="h-20 w-16 rounded-[10px] bg-white object-cover object-top" />
          <button type="button" className="text-[13px] font-medium text-accent" onClick={() => fileRef.current?.click()}>
            Перезняти
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Camera size={18} /> Фото чека
          </button>
          <button type="button" className="btn-ghost" onClick={pickDemo}>
            <FileImage size={18} /> Демо-чек
          </button>
        </div>
      )}
      <label className="grid gap-1.5">
        <span className="text-[13px] text-ink-2">Сума за чеком, грн</span>
        <input
          className="field"
          inputMode="decimal"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ""))}
        />
      </label>
      <button type="button" className="btn-primary w-full" disabled={!valid || busy} onClick={send}>
        {busy && <LoaderCircle size={18} className="animate-spin" />}
        Завантажити фото чека
      </button>
    </div>
  );
}
