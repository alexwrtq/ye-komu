/**
 * OWNER: DEV 2 — Frontend / UI
 * TASK: FE-02
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish existing components, accessibility and helper/home screens.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Toaster } from "sonner";
import { BrandMark } from "./BrandMark";
import { SosSheet } from "./ui";
import { haptic, initTelegram, isInTelegram, setBackButton } from "@/lib/telegram";
import { setRole, useSession } from "@/lib/session";

const INNER_ROUTES = ["/create", "/match", "/order"];

export function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { role } = useSession();
  const booted = useRef(false);

  // Telegram SDK: ready / expand / safe-area — лише на клієнті.
  useEffect(() => initTelegram(), []);

  // Відкриваємо застосунок у тій ролі, з якої користувач пішов минулого разу.
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    if (role === "helper" && pathname === "/") navigate({ to: "/helper", replace: true });
  }, [role, pathname, navigate]);

  const isInner = INNER_ROUTES.includes(pathname);
  const goBack = () => {
    haptic.tap();
    if (pathname === "/create") window.history.length > 1 ? window.history.back() : navigate({ to: "/" });
    else navigate({ to: "/" });
  };

  // Нативна BackButton Telegram ↔ роутер.
  useEffect(() => setBackButton(isInner, goBack), [isInner, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const active = pathname.startsWith("/helper") ? "helper" : "relative";
  const switchTo = (r: "relative" | "helper") => {
    if (r === active) return;
    haptic.select();
    setRole(r);
    navigate({ to: r === "helper" ? "/helper" : "/" });
  };

  return (
    <div className="relative min-h-dvh">
      <div className="orbs">
        <i />
      </div>

      <div className="relative z-10 mx-auto max-w-[480px] px-4 pb-[calc(2rem+var(--safe-bottom))] pt-[calc(0.75rem+var(--safe-top))]">
        <header className="glass sticky top-[calc(0.5rem+var(--safe-top))] z-40 mb-5 flex items-center gap-2 !rounded-full py-1.5 pr-1.5 pl-2">
          {isInner && !isInTelegram() ? (
            <button
              type="button"
              onClick={goBack}
              className="grid size-9 place-items-center rounded-full bg-white/8"
              aria-label="Назад"
            >
              <ChevronLeft size={20} />
            </button>
          ) : (
            <BrandMark size={34} />
          )}
          <span className="font-display text-[15px] font-semibold tracking-tight">Є кому</span>

          <div
            className="ml-auto flex rounded-full bg-[color-mix(in_oklab,#020617_55%,transparent)] p-1 ring-1 ring-white/10"
            role="tablist"
            aria-label="Режим"
          >
            {(
              [
                ["relative", "Я родич"],
                ["helper", "Я помічник"],
              ] as const
            ).map(([r, label]) => (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={active === r}
                onClick={() => switchTo(r)}
                className={`h-8 rounded-full px-3 text-[13px] font-semibold transition-all ${
                  active === r ? "bg-brand text-white shadow-[0_4px_14px_-4px_rgba(1,55,252,0.9)]" : "text-ink-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <main key={pathname} className="rise">
          <Outlet />
        </main>
      </div>

      <SosSheet />
      <Toaster
        theme="dark"
        position="top-center"
        offset={{ top: "calc(4.5rem + var(--safe-top))" }}
        mobileOffset={{ top: "calc(4.5rem + var(--safe-top))" }}
        toastOptions={{
          style: {
            background: "#0b1222",
            border: "1px solid rgba(255,255,255,0.14)",
            color: "#fff",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </div>
  );
}
