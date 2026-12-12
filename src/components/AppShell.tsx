import { useEffect } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ClipboardList, House, MapPin, UserRound } from "lucide-react";
import { Toaster } from "sonner";
import { BrandMark } from "./BrandMark";
import { SosButton, SosSheet, ThemeToggle } from "./ui";
import { CITY } from "@/lib/data";
import { HELPER_ACTIVE, isCustomerActive } from "@/lib/helpers";
import { selfHelperSnapshot, useProfile } from "@/lib/session";
import { tickDemo } from "@/lib/sim";
import { getMode, useOrders } from "@/lib/store";
import { haptic, initTelegram, isInTelegram, setBackButton } from "@/lib/telegram";
import { toggleTheme, useTheme } from "@/lib/theme";

const TAB_ROUTES = ["/", "/orders", "/profile"];
/** Де видно нижній Tab Bar (на заявці — теж, щоб вийти на головну в 1 дотик). */
const BAR_ROUTES = [...TAB_ROUTES, "/order"];

export function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const profile = useProfile();
  const orders = useOrders();
  const theme = useTheme();

  // Telegram SDK: ready / expand / safe-area — лише на клієнті.
  useEffect(() => initTelegram(), []);

  // Перший запуск → онбординг.
  useEffect(() => {
    if (!profile.onboarded && pathname !== "/welcome") navigate({ to: "/welcome", replace: true });
  }, [profile.onboarded, pathname, navigate]);

  // Демо-симуляція для вбудованих помічників.
  useEffect(() => {
    if (profile.role !== "customer") return;
    const t = setInterval(() => tickDemo(orders, profile.user.id), 1500);
    return () => clearInterval(t);
  }, [orders, profile.role, profile.user.id]);

  const isTab = TAB_ROUTES.includes(pathname);
  const showBar = BAR_ROUTES.includes(pathname);
  const isWelcome = pathname === "/welcome";
  const goBack = () => {
    haptic.tap();
    if (window.history.length > 1) window.history.back();
    else navigate({ to: "/" });
  };

  // Нативна BackButton Telegram ↔ роутер (на вкладках і в онбордингу — прихована).
  const showBack = !isTab && !isWelcome;
  useEffect(() => setBackButton(showBack, goBack), [showBack, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Активна заявка для SOS: у замовника — візит у процесі, у помічника — поточна робота.
  const myHelperId = selfHelperSnapshot(profile).id;
  const sosOrder =
    profile.role === "customer"
      ? (orders.find(
          (o) => o.ordererId === profile.user.id && isCustomerActive(o) && HELPER_ACTIVE.includes(o.status),
        ) ?? null)
      : (orders.find((o) => o.helper?.id === myHelperId && HELPER_ACTIVE.includes(o.status)) ?? null);

  const activeCount =
    profile.role === "customer"
      ? orders.filter((o) => o.ordererId === profile.user.id && isCustomerActive(o)).length
      : sosOrder
        ? 1
        : 0;

  return (
    <div className="relative min-h-dvh">
      <div className="orbs">
        <i />
      </div>

      <div
        className={`relative z-10 mx-auto max-w-[480px] px-4 pt-[calc(0.75rem+var(--safe-top))] ${
          showBar ? "pb-[calc(6.5rem+var(--safe-bottom))]" : "pb-[calc(2rem+var(--safe-bottom))]"
        }`}
      >
        {!isWelcome && (
          <header className="glass sticky top-[calc(0.5rem+var(--safe-top))] z-40 mb-5 flex items-center gap-2 !rounded-full py-1.5 pr-1.5 pl-2">
            {showBack && !isInTelegram() ? (
              <button type="button" onClick={goBack} className="grid size-9 place-items-center rounded-full bg-wash/8" aria-label="Назад">
                <ChevronLeft size={20} />
              </button>
            ) : (
              <BrandMark size={34} />
            )}
            <span className="font-display text-[15px] font-semibold tracking-tight whitespace-nowrap">Є кому</span>
            <span className={`ml-1 ${sosOrder && showBack ? "hidden min-[400px]:inline-flex" : "inline-flex"} min-w-0 items-center gap-1 truncate rounded-full bg-wash/6 px-2 py-1 text-[12px] text-ink-2 ring-1 ring-wash/10`}>
              <MapPin size={11} />
              {CITY}
              <span className={`ml-0.5 size-1.5 rounded-full ${getMode() === "cloud" ? "bg-ok" : "bg-accent"}`} />
              {getMode() === "cloud" ? "" : "Демо"}
            </span>
            <div className="ml-auto flex h-9 shrink-0 items-center gap-1.5">
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
              {sosOrder ? <SosButton /> : null}
            </div>
          </header>
        )}

        <main key={pathname} className="rise">
          <Outlet />
        </main>
      </div>

      {showBar && <TabBar pathname={pathname} badge={activeCount} />}

      <SosSheet order={sosOrder} />
      <Toaster
        theme={theme}
        position="top-center"
        offset={{ top: "calc(4.5rem + var(--safe-top))" }}
        mobileOffset={{ top: "calc(4.5rem + var(--safe-top))" }}
        toastOptions={{
          style: {
            background: "var(--color-sheet)",
            border: "1px solid var(--glass-border)",
            color: "var(--color-ink)",
            fontFamily: "var(--font-sans)",
          },
        }}
      />
    </div>
  );
}

const TABS = [
  { to: "/", label: "Додому", icon: House },
  { to: "/orders", label: "Замовлення", icon: ClipboardList },
  { to: "/profile", label: "Профіль", icon: UserRound },
] as const;

function TabBar({ pathname, badge }: { pathname: string; badge: number }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[480px] px-4 pb-[calc(0.5rem+var(--safe-bottom))]"
      aria-label="Основна навігація"
    >
      <div className="glass glass--dense grid grid-cols-3 !rounded-[26px] p-1.5">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              onClick={() => haptic.select()}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-w-0 flex-col items-center gap-0.5 rounded-[20px] py-2 text-[12px] font-semibold transition-colors ${
                active ? "bg-brand text-white shadow-[0_6px_18px_-6px_rgba(1,55,252,0.9)]" : "text-ink-2"
              }`}
            >
              <span className="relative">
                <Icon size={22} />
                {to === "/orders" && badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sos px-1 text-[11px] font-bold text-white ring-2 ring-sheet">
                    {badge}
                  </span>
                )}
              </span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
