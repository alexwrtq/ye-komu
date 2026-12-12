import { useState } from "react";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AddressPinPicker, type PickedAddress } from "@/components/app/AddressPinPicker";
import { Glass, ScreenTitle } from "@/components/ui";
import { RELATIONS } from "@/lib/data";
import { profileActions, useProfile } from "@/lib/session";
import { haptic } from "@/lib/telegram";

export function RecipientScreen() {
  const { id } = useSearch({ from: "/recipient" });
  const p = useProfile();
  const navigate = useNavigate();
  const existing = p.recipients.find((r) => r.id === id) ?? null;

  const [name, setName] = useState(existing?.name ?? "");
  const [relation, setRelation] = useState(existing?.relation ?? "Мама");
  const [picked, setPicked] = useState<PickedAddress | null>(null);
  const [phone, setPhone] = useState(existing?.phone ?? "");
  const [careNotes, setCareNotes] = useState(existing?.careNotes ?? "");
  const [tried, setTried] = useState(false);

  const nameOk = name.trim().length >= 2;
  const phoneOk = phone.replace(/\D/g, "").length >= 10;
  const addrOk = !!picked && picked.inCity && picked.address.length > 14;
  const valid = nameOk && phoneOk && addrOk;

  function save() {
    setTried(true);
    if (!valid) {
      haptic.warning();
      document.querySelector('[aria-invalid="true"], .has-error')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    profileActions.saveRecipient({
      id: existing?.id ?? `r-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      relation,
      address: picked!.address,
      accessNotes: picked!.accessNotes,
      phone: phone.trim(),
      careNotes: careNotes.trim(),
      coords: picked!.coords, // з булавки на карті — від неї рахується зона тарифу
    });
    haptic.success();
    toast.success(existing ? "Збережено" : "Отримувача додано");
    if (window.history.length > 1) window.history.back();
    else navigate({ to: "/profile" });
  }

  return (
    <div className="grid gap-5">
      <ScreenTitle title={existing ? "Редагувати" : "Новий отримувач"} subtitle="Кому потрібна допомога" />

      <Glass className="grid gap-3 !p-4">
        <label className="grid gap-1.5">
          <span className="section-label">Ім'я</span>
          <input
            className="field"
            value={name}
            aria-invalid={tried && !nameOk}
            onChange={(e) => setName(e.target.value)}
            placeholder="Бабуся Галина Іванівна"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {RELATIONS.map((r) => (
            <button key={r} type="button" className="chip" data-active={relation === r} onClick={() => setRelation(r)}>
              {r}
            </button>
          ))}
        </div>
        <label className="grid gap-1.5">
          <span className="section-label">Телефон для помічника</span>
          <input
            className="field"
            type="tel"
            value={phone}
            aria-invalid={tried && !phoneOk}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+380 67 123 45 67"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="section-label">Важливо знати</span>
          <input className="field" value={careNotes} onChange={(e) => setCareNotes(e.target.value)} placeholder="Погано чує — краще спочатку подзвонити" />
        </label>
        {tried && !valid && <p className="text-[13px] text-err-ink">Заповніть ім'я, телефон і адресу в межах Житомира</p>}
      </Glass>

      <Glass className="grid gap-3 !p-4">
        <span className="section-label">Адреса</span>
        <AddressPinPicker
          initial={{ address: existing?.address ?? "", accessNotes: existing?.accessNotes ?? "", coords: existing?.coords ?? null }}
          showErrors={tried}
          onChange={setPicked}
        />
      </Glass>

      <button type="button" className="btn-primary w-full" onClick={save}>
        Зберегти
      </button>
      {existing && p.recipients.length > 1 && (
        <button
          type="button"
          className="btn-ghost w-full !text-err-ink"
          onClick={() => {
            profileActions.removeRecipient(existing.id);
            toast("Отримувача видалено");
            window.history.back();
          }}
        >
          <Trash2 size={16} /> Видалити
        </button>
      )}
    </div>
  );
}
