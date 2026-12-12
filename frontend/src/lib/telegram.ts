/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Integrate server data while preserving the local demo.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
/**
 * Тонка типізована обгортка над window.Telegram.WebApp.
 * Усі виклики безпечні поза Telegram (звичайний браузер) і поза DOM.
 *
 * ⚠️ initDataUnsafe — лише для UI. Для довіреної авторизації сервер МУСИТЬ
 * перевіряти сирий WebApp.initData: secret = HMAC_SHA256("WebAppData", BOT_TOKEN),
 * data-check-string = відсортовані key=value (без hash) через "\n",
 * hash == hex(HMAC_SHA256(secret, data_check_string)) + перевірка auth_date.
 */

type Inset = { top: number; bottom: number; left: number; right: number };

interface TgWebApp {
  ready(): void;
  expand(): void;
  version: string;
  platform: string;
  colorScheme: "light" | "dark";
  initData: string;
  initDataUnsafe?: {
    user?: { id: number; first_name: string; last_name?: string; photo_url?: string };
  };
  safeAreaInset?: Inset;
  contentSafeAreaInset?: Inset;
  isVersionAtLeast(v: string): boolean;
  setHeaderColor?(c: string): void;
  setBackgroundColor?(c: string): void;
  setBottomBarColor?(c: string): void;
  disableVerticalSwipes?(): void;
  onEvent(e: string, cb: () => void): void;
  offEvent(e: string, cb: () => void): void;
  openLink(url: string): void;
  openTelegramLink(url: string): void;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  HapticFeedback: {
    impactOccurred(s: "light" | "medium" | "heavy" | "rigid" | "soft"): void;
    notificationOccurred(t: "error" | "success" | "warning"): void;
    selectionChanged(): void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

export function tg(): TgWebApp | null {
  if (typeof window === "undefined") return null;
  const wa = window.Telegram?.WebApp;
  // Скрипт telegram-web-app.js створює WebApp і в звичайному браузері — тоді initData порожній.
  if (!wa || !wa.initData) return null;
  return wa;
}

export const isInTelegram = () => tg() !== null;

const atLeast = (v: string) => {
  const wa = tg();
  try {
    return !!wa && wa.isVersionAtLeast(v);
  } catch {
    return false;
  }
};

export const haptic = {
  tap() {
    if (atLeast("6.1")) tg()!.HapticFeedback.impactOccurred("light");
  },
  select() {
    if (atLeast("6.1")) tg()!.HapticFeedback.selectionChanged();
  },
  success() {
    if (atLeast("6.1")) tg()!.HapticFeedback.notificationOccurred("success");
  },
  warning() {
    if (atLeast("6.1")) tg()!.HapticFeedback.notificationOccurred("warning");
  },
};

/** Обробник safe-area: пише CSS-змінні --safe-top / --safe-bottom. */
function applySafeArea() {
  const wa = tg();
  const root = document.documentElement;
  if (!wa) return;
  const sa = wa.safeAreaInset ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const csa = wa.contentSafeAreaInset ?? { top: 0, bottom: 0, left: 0, right: 0 };
  root.style.setProperty("--safe-top", `${(sa.top || 0) + (csa.top || 0)}px`);
  root.style.setProperty("--safe-bottom", `${(sa.bottom || 0) + (csa.bottom || 0)}px`);
}

/** Викликати один раз після монтування (у useEffect). Повертає cleanup. */
export function initTelegram(): () => void {
  const wa = tg();
  if (!wa) return () => {};
  wa.ready();
  wa.expand();
  try {
    if (atLeast("6.1")) {
      wa.setHeaderColor?.("#040914");
      wa.setBackgroundColor?.("#040914");
    }
    if (atLeast("7.10")) wa.setBottomBarColor?.("#040914");
    if (atLeast("7.7")) wa.disableVerticalSwipes?.();
  } catch {
    /* старі клієнти */
  }
  // На старті інсети можуть бути 0 — тому підписуємося на зміни.
  applySafeArea();
  wa.onEvent("safeAreaChanged", applySafeArea);
  wa.onEvent("contentSafeAreaChanged", applySafeArea);
  wa.onEvent("viewportChanged", applySafeArea);
  return () => {
    wa.offEvent("safeAreaChanged", applySafeArea);
    wa.offEvent("contentSafeAreaChanged", applySafeArea);
    wa.offEvent("viewportChanged", applySafeArea);
  };
}

/** Синхронізація нативної BackButton з роутером. */
export function setBackButton(visible: boolean, onBack: () => void): () => void {
  const wa = tg();
  if (!wa || !atLeast("6.1")) return () => {};
  if (visible) {
    wa.BackButton.show();
    wa.BackButton.onClick(onBack);
  } else {
    wa.BackButton.hide();
  }
  return () => wa.BackButton.offClick(onBack);
}

export function openTgLink(url: string) {
  const wa = tg();
  if (wa) wa.openTelegramLink(url);
  else window.open(url, "_blank", "noopener");
}

export function readTgUser() {
  return tg()?.initDataUnsafe?.user ?? null;
}
