import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, CircleAlert, CircleCheck, LoaderCircle, MonitorSmartphone, ScanFace, X } from "lucide-react";
import { toast } from "sonner";
import { blobToDataUrl, compressImage } from "@/lib/store";
import { haptic } from "@/lib/telegram";

/**
 * Фото документа / селфі — ЛИШЕ з живої камери (галерею навмисно прибрано).
 *  1. getUserMedia: facingMode "environment" (документ) або "user" (селфі), рамка-підказка,
 *     альбомні обмеження 1920×1080 (сенсор iPhone).
 *  2. Якщо WebRTC недоступний — <input capture="environment|user"> (відкриває камеру, не галерею).
 *  3. «Демо-камера (для ПК)» — для перевірки без вебкамери.
 * Фото стискається до 400 px; для селфі окремо робимо аватар 128 px.
 */
export const PhotoSlot = forwardRef<
  HTMLDivElement,
  {
    label: string;
    hint: string;
    value: string | null;
    demoUrl: string;
    facing: "user" | "environment";
    error?: string | null;
    onChange: (dataUrl: string, avatar: string | null) => void;
  }
>(function PhotoSlot({ label, hint, value, demoUrl, facing, error, onChange }, ref) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);

  async function accept(blob: Blob) {
    setBusy(true);
    try {
      const small = await compressImage(blob, 400);
      const avatar = facing === "user" ? await blobToDataUrl(await compressImage(blob, 128)) : null;
      onChange(await blobToDataUrl(small), avatar);
      haptic.success();
    } catch (e) {
      console.error(e);
      toast.error("Не вдалося обробити фото. Спробуйте ще раз.");
    } finally {
      setBusy(false);
    }
  }

  function openCamera() {
    haptic.tap();
    if (typeof navigator.mediaDevices?.getUserMedia === "function") setCamera(true);
    else fileRef.current?.click(); // фолбек: системна камера через capture
  }

  return (
    <div ref={ref} tabIndex={-1} className={`glass-inner grid min-w-0 gap-3 p-3 outline-none ${error ? "has-error" : ""}`}>
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-20 w-16 shrink-0 place-items-center overflow-hidden rounded-[12px] bg-wash/6 ring-1 ring-wash/10">
          {busy ? (
            <LoaderCircle className="animate-spin text-ink-2" size={20} />
          ) : value ? (
            <img src={value} alt={label} className="size-full object-cover" />
          ) : facing === "user" ? (
            <ScanFace size={22} className="text-ink-3" />
          ) : (
            <Camera size={22} className="text-ink-3" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 font-semibold">
            {label}
            {value && <CircleCheck size={16} className="shrink-0 text-ok-ink" />}
          </div>
          <div className="text-[13px] leading-snug text-ink-2">{hint}</div>
        </div>
      </div>

      {/* capture — саме камера, не галерея (фолбек без WebRTC) */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture={facing}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void accept(f);
        }}
      />
      <div className="grid gap-2">
        <button type="button" className="btn-primary !min-h-11 w-full !text-[14px]" onClick={openCamera}>
          <Camera size={17} /> {value ? "Перезняти з камери" : "Зробити фото з камери"}
        </button>
        <button
          type="button"
          className="flex items-center justify-center gap-1.5 text-[13px] font-semibold text-accent"
          onClick={() => {
            haptic.tap();
            onChange(demoUrl, facing === "user" ? demoUrl : null);
          }}
        >
          <MonitorSmartphone size={14} /> Демо-камера (для ПК)
        </button>
      </div>

      {error && (
        <p className="flex items-start gap-1.5 text-[13px] font-medium text-err-ink">
          <CircleAlert size={15} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}

      {camera && (
        <CameraSheet
          facing={facing}
          onClose={() => setCamera(false)}
          onFallback={() => {
            setCamera(false);
            fileRef.current?.click();
          }}
          onShot={(b) => {
            setCamera(false);
            void accept(b);
          }}
        />
      )}
    </div>
  );
});

function CameraSheet({
  facing,
  onClose,
  onFallback,
  onShot,
}: {
  facing: "user" | "environment";
  onClose: () => void;
  onFallback: () => void;
  onShot: (b: Blob) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const cbs = useRef({ onClose, onFallback });
  cbs.current = { onClose, onFallback };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setReady(true);
        }
      } catch (e) {
        console.warn("[camera]", e);
        toast("Жива камера недоступна — відкриваємо системну камеру");
        cbs.current.onFallback();
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [facing]);

  function shoot() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")!.drawImage(v, 0, 0);
    c.toBlob((b) => b && onShot(b), "image/jpeg", 0.85);
  }

  return createPortal(
    <div className="fixed inset-0 z-80 flex flex-col bg-black text-white">
      <div className="relative flex-1 overflow-hidden">
        <video ref={videoRef} playsInline muted className={`absolute inset-0 size-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
        {/* рамка-підказка */}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          {facing === "user" ? (
            <div className="aspect-[3/4] w-[62%] rounded-[50%] border-[3px] border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          ) : (
            <div className="aspect-[1.58] w-[86%] rounded-[16px] border-[3px] border-white/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          )}
        </div>
        <p className="absolute inset-x-0 top-[calc(1rem+var(--safe-top))] text-center text-[15px] font-semibold drop-shadow">
          {facing === "user" ? "Розмістіть обличчя в овалі" : "Розмістіть документ у рамці"}
        </p>
      </div>
      <div className="flex items-center justify-between px-6 pt-4 pb-[calc(1.5rem+var(--safe-bottom))]">
        <button type="button" onClick={onClose} className="grid size-12 place-items-center rounded-full bg-white/15" aria-label="Закрити камеру">
          <X size={22} />
        </button>
        <button
          type="button"
          onClick={shoot}
          disabled={!ready}
          className="size-18 rounded-full border-4 border-white bg-white/25 disabled:opacity-40"
          aria-label="Зробити фото"
        />
        <span className="size-12" />
      </div>
    </div>,
    document.body,
  );
}
