/**
 * OWNER: DEV 2 — Frontend / UI
 * TASK: FE-02
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish existing components, accessibility and helper/home screens.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CircleCheck,
  Clock,
  FileImage,
  Inbox,
  LoaderCircle,
  MapPin,
  Navigation,
  Plus,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { Avatar, CategoryIcon, Glass, ScreenTitle, SosButton, Stars } from "@/components/ui";
import { CATEGORIES, DEMO_RECEIPT_AMOUNT, DEMO_RECEIPT_URL, HELPERS, TIME_OPTIONS, helperById } from "@/lib/data";
import { formatTime, formatUAH, pseudoDistance, timeAgo } from "@/lib/helpers";
import { setHelperIdentity, setRole, useSession } from "@/lib/session";
import { createOrder, updateOrder, uploadReceiptImage, useOrders } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import type { Order } from "@/lib/types";

export function HelperScreen() {
  const { helperId } = useSession();
  const me = helperById(helperId)!;
  const orders = useOrders();
  const navigate = useNavigate();

  const job = orders.find(
    (o) => o.helperId === me.id && (o.status === "accepted" || o.status === "on_the_way" || o.status === "arrived"),
  );
  const feed = orders.filter((o) => o.status === "open");
  const doneToday = orders.filter((o) => o.helperId === me.id && o.status === "done").length;

  async function take(o: Order) {
    haptic.tap();
    try {
      await updateOrder(o.id, { helperId: me.id, status: "accepted", acceptedAt: new Date().toISOString() });
      haptic.success();
      toast.success("Заявку прийнято. Родич уже бачить вас.");
    } catch {
      toast.error("Не вдалося прийняти заявку");
    }
  }

  async function createTestOrder() {
    haptic.tap();
    await createOrder({
      ordererId: "demo-iryna",
      ordererName: "Ірина Савчук",
      category: "groceries",
      address: "м. Житомир, вул. Київська, 45, кв. 12",
      preferredTime: TIME_OPTIONS[0],
      comment: "Купити хліб, молоко та ліки в аптеці. Подзвонити в домофон",
    });
    toast("Тестову заявку створено");
  }

  return (
    <div className="grid gap-5">
      <ScreenTitle
        title={job ? "Ваш візит" : "Заявки поруч"}
        subtitle={job ? "Позначайте кожен крок — родина бачить усе наживо." : "Житомир · відкриті заявки від родин"}
        right={job ? <SosButton /> : undefined}
      />

      {/* Демо: від чийого імені працює помічник */}
      <Glass className="flex items-center gap-3">
        <Avatar helper={me} size={44} />
        <div className="min-w-0 flex-1">
          <div className="text-[12px] text-ink-3">Ви працюєте як</div>
          <div className="truncate font-semibold">{me.name}</div>
        </div>
        <div className="flex gap-1">
          {HELPERS.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-label={h.name}
              aria-pressed={h.id === me.id}
              disabled={!!job}
              onClick={() => {
                haptic.select();
                setHelperIdentity(h.id);
              }}
              className={`grid size-9 place-items-center rounded-full text-[12px] font-semibold transition-all disabled:opacity-40 ${
                h.id === me.id ? "bg-brand text-white" : "bg-white/8 text-ink-2"
              }`}
            >
              {h.initials}
            </button>
          ))}
        </div>
      </Glass>

      {job ? (
        <JobPanel order={job} />
      ) : (
        <section className="grid gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="section-label">Відкриті заявки · {feed.length}</h2>
            <span className="flex items-center gap-1.5 text-[12px] text-ink-3">
              <span className="pulse-dot size-2 rounded-full bg-ok" /> наживо
            </span>
          </div>

          {feed.length === 0 ? (
            <Glass className="grid justify-items-center gap-3 !p-6 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-white/8 text-accent">
                <Inbox size={26} />
              </span>
              <div className="text-[17px] font-semibold">Поки що нових заявок немає</div>
              <p className="text-[14px] text-ink-2">
                Щойно родина з Житомира створить заявку — вона з'явиться тут миттєво.
              </p>
              <button type="button" className="btn-primary mt-1 w-full" onClick={createTestOrder}>
                <Plus size={18} /> Створити тестову заявку
              </button>
              <button
                type="button"
                className="btn-ghost w-full"
                onClick={() => {
                  setRole("relative");
                  navigate({ to: "/" });
                }}
              >
                Повернутися до режиму родича
              </button>
            </Glass>
          ) : (
            feed.map((o) => (
              <Glass key={o.id} className="grid gap-3 !p-4">
                <div className="flex items-start gap-3">
                  <CategoryIcon category={o.category} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{CATEGORIES[o.category].title}</div>
                    <div className="text-[13px] text-ink-2">
                      від {o.ordererName} · {timeAgo(o.createdAt)}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent/15 px-2.5 py-1 text-[12px] font-semibold text-accent">
                    {pseudoDistance(o.address)} км
                  </span>
                </div>
                <div className="grid gap-1.5 text-[14px] text-ink-2">
                  <div className="flex items-start gap-2">
                    <MapPin size={15} className="mt-0.5 shrink-0" /> {o.address}
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={15} className="shrink-0" /> {o.preferredTime}
                  </div>
                </div>
                {o.comment && <div className="glass-inner p-3 text-[14px] text-ink-2">{o.comment}</div>}
                <button type="button" className="btn-primary w-full" onClick={() => take(o)}>
                  Беру заявку
                </button>
              </Glass>
            ))
          )}
        </section>
      )}

      <Glass className="flex items-center gap-3 !p-4">
        <Stars value={me.rating} size={16} />
        <span className="text-[14px] text-ink-2">
          {me.visits + doneToday} візитів · рекомендація: {me.badges[1].replace("Рекомендація ", "")}
        </span>
      </Glass>
    </div>
  );
}

/* ───────────── Active visit control panel ───────────── */

function JobPanel({ order }: { order: Order }) {
  const meta = CATEGORIES[order.category];
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="grid gap-4">
      <Glass className="grid gap-2.5 !p-4">
        <div className="flex items-center gap-3">
          <CategoryIcon category={order.category} />
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{meta.title}</div>
            <div className="flex items-center gap-1 text-[13px] text-ink-2">
              <UserRound size={12} /> Замовник: {order.ordererName}
            </div>
          </div>
        </div>
        <div className="flex items-start gap-2 text-[14px] text-ink-2">
          <MapPin size={15} className="mt-0.5 shrink-0" /> {order.address}
        </div>
        <div className="flex items-center gap-2 text-[14px] text-ink-2">
          <Clock size={15} className="shrink-0" /> {order.preferredTime}
        </div>
        {order.comment && <div className="glass-inner p-3 text-[14px] text-ink-2">{order.comment}</div>}
      </Glass>

      <Glass className="grid gap-2 !p-4">
        <StepRow n={1} label="Вирушаю" state={step > 1 ? "done" : "current"}>
          <button
            type="button"
            className="btn-primary w-full"
            disabled={busy}
            onClick={() => act({ status: "on_the_way" }, "Родина бачить, що ви в дорозі")}
          >
            <Navigation size={18} /> Вирушаю
          </button>
        </StepRow>

        <StepRow
          n={2}
          label="Я на місці"
          note={order.arrivedAt ? `Відмічено о ${formatTime(order.arrivedAt)}` : undefined}
          state={step > 2 ? "done" : step === 2 ? "current" : "todo"}
        >
          <button
            type="button"
            className="btn-primary w-full !bg-ok !bg-none"
            disabled={busy}
            onClick={() =>
              act({ status: "arrived", arrivedAt: new Date().toISOString() }, "Live-відмітку візиту надіслано", true)
            }
          >
            <CircleCheck size={18} /> Я на місці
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
            onClick={() =>
              act({ status: "done", completedAt: new Date().toISOString() }, "Візит завершено. Дякуємо!", true)
            }
          >
            Завершити візит
          </button>
        </StepRow>
      </Glass>

      <p className="px-1 text-[12px] leading-relaxed text-ink-3">
        Нагадування: не беріть готівку і не користуйтеся картками чи документами людини. Витрати відшкодовує
        родина за фото чека.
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
            state === "done" ? "bg-ok text-white" : state === "current" ? "bg-brand text-white" : "bg-white/10 text-ink-3"
          }`}
        >
          {state === "done" ? <CircleCheck size={16} /> : n}
        </span>
        <span className="flex-1 font-semibold">{label}</span>
        {note && <span className="text-[12px] text-[#6EE7B7]">{note}</span>}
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
        capture="environment"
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
            <Camera size={18} /> Сфотографувати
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
