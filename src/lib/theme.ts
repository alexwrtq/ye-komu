import { useSyncExternalStore } from "react";
import { tg } from "./telegram";

/** Тема оформлення: data-theme на <html>, вибір у localStorage («yekomu_theme»). */
export type Theme = "dark" | "light";

const KEY = "yekomu_theme";
const listeners = new Set<() => void>();

export const CANVAS: Record<Theme, string> = { dark: "#040914", light: "#F3F6FC" };

function read(): Theme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/** Фарбує шапку/фон Telegram під тему. */
export function syncTelegramColors(theme: Theme = read()) {
  const wa = tg();
  if (!wa) return;
  try {
    if (!wa.isVersionAtLeast("6.1")) return;
    wa.setHeaderColor?.(CANVAS[theme]);
    wa.setBackgroundColor?.(CANVAS[theme]);
    if (wa.isVersionAtLeast("7.10")) wa.setBottomBarColor?.(CANVAS[theme]);
  } catch {
    /* старі клієнти */
  }
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CANVAS[theme]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode */
  }
  syncTelegramColors(theme);
  listeners.forEach((l) => l());
}

export const toggleTheme = () => setTheme(read() === "dark" ? "light" : "dark");

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "dark",
  );
}
