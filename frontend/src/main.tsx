/**
 * OWNER: DEV 2 — Frontend / UI
 * TASK: FE-02
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Polish existing components, accessibility and helper/home screens.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import "./styles.css";
import { AppShell } from "./components/AppShell";
import { HomeScreen } from "./screens/Home";
import { CreateScreen } from "./screens/Create";
import { MatchScreen } from "./screens/Match";
import { OrderScreen } from "./screens/Order";
import { HelperScreen } from "./screens/Helper";

const idSearch = (s: Record<string, unknown>) => ({ id: typeof s.id === "string" ? s.id : "" });

const rootRoute = createRootRoute({ component: AppShell });

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomeScreen }),
  createRoute({ getParentRoute: () => rootRoute, path: "/create", component: CreateScreen }),
  createRoute({ getParentRoute: () => rootRoute, path: "/match", validateSearch: idSearch, component: MatchScreen }),
  createRoute({ getParentRoute: () => rootRoute, path: "/order", validateSearch: idSearch, component: OrderScreen }),
  createRoute({ getParentRoute: () => rootRoute, path: "/helper", component: HelperScreen }),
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
