/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Integrate server data while preserving the local demo.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { useSyncExternalStore } from "react";
import { HELPERS } from "./data";
import { readTgUser } from "./telegram";
import type { Role, TgUser } from "./types";

/**
 * Сесія без логіну: профіль з Telegram initDataUnsafe.user,
 * у браузері — гостьовий профіль «Олена Коваленко» зі стабільним id.
 * Роль (родич / помічник) і «від імені якого помічника» демо працює — у localStorage.
 */

const K_ROLE = "yekomu.role";
const K_GUEST = "yekomu.guestId";
const K_HELPER = "yekomu.helperId";

interface SessionState {
  user: TgUser;
  role: Role;
  helperId: string;
}

const listeners = new Set<() => void>();

function safeGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode */
  }
}

function loadUser(): TgUser {
  const u = readTgUser();
  if (u) {
    return {
      id: `tg-${u.id}`,
      firstName: u.first_name,
      lastName: u.last_name ?? "",
      photoUrl: u.photo_url ?? null,
    };
  }
  let guest = safeGet(K_GUEST);
  if (!guest) {
    guest = `guest-${crypto.randomUUID().slice(0, 8)}`;
    safeSet(K_GUEST, guest);
  }
  return { id: guest, firstName: "Олена", lastName: "Коваленко", photoUrl: null };
}

let state: SessionState | null = null;

function getState(): SessionState {
  if (!state) {
    const role = safeGet(K_ROLE) === "helper" ? "helper" : "relative";
    const hid = safeGet(K_HELPER);
    state = {
      user: loadUser(),
      role,
      helperId: HELPERS.some((h) => h.id === hid) ? hid! : HELPERS[0].id,
    };
  }
  return state;
}

function emit() {
  listeners.forEach((l) => l());
}

export function setRole(role: Role) {
  state = { ...getState(), role };
  safeSet(K_ROLE, role);
  emit();
}

export function setHelperIdentity(helperId: string) {
  state = { ...getState(), helperId };
  safeSet(K_HELPER, helperId);
  emit();
}

export function useSession(): SessionState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getState,
  );
}

export const displayName = (u: TgUser) => [u.firstName, u.lastName].filter(Boolean).join(" ");
