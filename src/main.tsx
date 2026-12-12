import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import "./styles.css";
import { AppShell } from "./components/AppShell";
import { WelcomeScreen } from "./screens/Welcome";
import { HomeScreen } from "./screens/Home";
import { OrdersScreen } from "./screens/Orders";
import { ProfileScreen } from "./screens/Profile";
import { CreateScreen } from "./screens/Create";
import { MatchScreen } from "./screens/Match";
import { OrderScreen } from "./screens/Order";
import { VerifyScreen } from "./screens/Verify";
import { RecipientScreen } from "./screens/Recipient";

const str = (v: unknown) => (typeof v === "string" ? v : "");
const idSearch = (s: Record<string, unknown>) => ({ id: str(s.id) });

const rootRoute = createRootRoute({ component: AppShell });
const route = <P extends string>(path: P) => ({ getParentRoute: () => rootRoute, path }) as const;

const routeTree = rootRoute.addChildren([
  // онбординг (about=true — повторний показ інтро з профілю)
  createRoute({ ...route("/welcome"), validateSearch: (s) => ({ about: s.about === true || s.about === "true" }), component: WelcomeScreen }),
  // вкладки
  createRoute({ ...route("/"), component: HomeScreen }),
  createRoute({ ...route("/orders"), component: OrdersScreen }),
  createRoute({ ...route("/profile"), component: ProfileScreen }),
  // внутрішні екрани
  createRoute({ ...route("/create"), validateSearch: (s) => ({ category: str(s.category) }), component: CreateScreen }),
  createRoute({ ...route("/match"), validateSearch: idSearch, component: MatchScreen }),
  createRoute({ ...route("/order"), validateSearch: idSearch, component: OrderScreen }),
  createRoute({ ...route("/verify"), component: VerifyScreen }),
  createRoute({ ...route("/recipient"), validateSearch: idSearch, component: RecipientScreen }),
]);

export const router = createRouter({ routeTree, defaultPreload: false });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
