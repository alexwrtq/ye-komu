import { useSyncExternalStore } from "react";
import { DEMO_RECIPIENTS, VERIFY_BADGE } from "./data";
import { SUBSCRIPTION } from "./pricing";
import { readTgUser } from "./telegram";
import type {
  CustomerProfile,
  HelperSnapshot,
  HelperVerification,
  RecipientProfile,
  Role,
  Subscription,
  TgUser,
} from "./types";

/**
 * Профіль без пароля: ім'я з Telegram (initDataUnsafe.user), у браузері — гість «Олена Коваленко».
 * Онбординг, роль, замовник, отримувачі, верифікація помічника і демо-GPS — у localStorage.
 */

const KEY = "yekomu.profile.v2";
const K_GUEST = "yekomu.guestId";
/** Роль — своя для кожної вкладки (sessionStorage), щоб на одному пристрої показувати
 *  замовника і помічника у двох вкладках. Решта профілю спільна. */
const K_TAB_ROLE = "yekomu.tabRole";

export interface ProfileState {
  user: TgUser;
  onboarded: boolean;
  role: Role;
  customer: CustomerProfile;
  recipients: RecipientProfile[];
  selectedRecipientId: string | null;
  verification: HelperVerification;
  subscription: Subscription;
  demoGps: boolean;
}

type Persisted = Omit<ProfileState, "user">;

const EMPTY_SUBSCRIPTION: Subscription = { active: false, visitsLeft: 0, renewedAt: null };

const EMPTY_VERIFICATION: HelperVerification = {
  status: "none",
  method: null,
  eidConfirmedAt: null,
  docPhoto: null,
  selfiePhoto: null,
  avatar: null,
  phone: "",
  about: "",
  locationEnabled: false,
  submittedAt: null,
  approvedAt: null,
};

const listeners = new Set<() => void>();
let state: ProfileState | null = null;

function lsGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function lsSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch (e) {
    console.warn("[profile] localStorage write failed", e);
  }
}

function loadUser(): TgUser {
  const u = readTgUser();
  if (u) {
    return {
      id: `tg-${u.id}`,
      firstName: u.first_name,
      lastName: u.last_name ?? "",
      username: u.username ?? null,
      photoUrl: u.photo_url ?? null,
    };
  }
  let guest = lsGet(K_GUEST);
  if (!guest) {
    guest = `guest-${crypto.randomUUID().slice(0, 8)}`;
    lsSet(K_GUEST, guest);
  }
  return { id: guest, firstName: "Олена", lastName: "Коваленко", username: null, photoUrl: null };
}

function defaults(user: TgUser): Persisted {
  return {
    onboarded: false,
    role: "customer",
    customer: {
      id: user.id,
      displayName: [user.firstName, user.lastName].filter(Boolean).join(" "),
      originLocation: "",
    },
    recipients: DEMO_RECIPIENTS,
    selectedRecipientId: DEMO_RECIPIENTS[0].id,
    verification: EMPTY_VERIFICATION,
    subscription: EMPTY_SUBSCRIPTION,
    demoGps: false,
  };
}

function tabRole(): Role | null {
  try {
    const r = sessionStorage.getItem(K_TAB_ROLE);
    return r === "customer" || r === "helper" ? r : null;
  } catch {
    return null;
  }
}

function load(user: TgUser): ProfileState {
  let saved: Partial<Persisted> = {};
  try {
    saved = JSON.parse(lsGet(KEY) ?? "{}");
  } catch {
    /* corrupted → defaults */
  }
  const base = defaults(user);
  return {
    ...base,
    ...saved,
    role: tabRole() ?? saved.role ?? base.role,
    customer: { ...base.customer, ...saved.customer, id: user.id },
    verification: { ...EMPTY_VERIFICATION, ...saved.verification },
    subscription: { ...EMPTY_SUBSCRIPTION, ...saved.subscription },
    user,
  };
}

function getState(): ProfileState {
  if (!state) {
    state = load(loadUser());
    if (typeof window !== "undefined") {
      // Інша вкладка змінила профіль → підтягуємо, зберігаючи роль цієї вкладки.
      window.addEventListener("storage", (e) => {
        if (e.key !== KEY || !state) return;
        state = { ...load(state.user), role: state.role };
        listeners.forEach((l) => l());
      });
    }
  }
  return state;
}

function commit(patch: Partial<Persisted>) {
  // Перечитуємо збережене, щоб не затерти зміни з іншої вкладки.
  const fresh = load(getState().user);
  const { user, ...rest } = { ...fresh, role: getState().role, ...patch };
  state = { user, ...rest };
  lsSet(KEY, JSON.stringify(rest));
  if (patch.role) {
    try {
      sessionStorage.setItem(K_TAB_ROLE, patch.role);
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

/* ───────────── actions ───────────── */

export const profileActions = {
  setRole: (role: Role) => commit({ role }),
  finishOnboarding: () => commit({ onboarded: true }),
  updateCustomer: (p: Partial<CustomerProfile>) => commit({ customer: { ...getState().customer, ...p } }),
  selectRecipient: (id: string) => commit({ selectedRecipientId: id }),
  saveRecipient(r: RecipientProfile) {
    const list = getState().recipients;
    const exists = list.some((x) => x.id === r.id);
    commit({
      recipients: exists ? list.map((x) => (x.id === r.id ? r : x)) : [...list, r],
      selectedRecipientId: r.id,
    });
  },
  removeRecipient(id: string) {
    const list = getState().recipients.filter((r) => r.id !== id);
    const sel = getState().selectedRecipientId;
    commit({ recipients: list, selectedRecipientId: sel === id ? (list[0]?.id ?? null) : sel });
  },
  updateVerification: (p: Partial<HelperVerification>) =>
    commit({ verification: { ...getState().verification, ...p } }),
  setDemoGps: (demoGps: boolean) => commit({ demoGps }),
  /** Демо-підписка «Спокій за батьків»: підключити / поповнити пакет. */
  activateSubscription: () =>
    commit({ subscription: { active: true, visitsLeft: SUBSCRIPTION.visits, renewedAt: new Date().toISOString() } }),
  cancelSubscription: () => commit({ subscription: { ...getState().subscription, active: false } }),
  /** Резервує 1 візит під заявку. Повертає true, якщо візит списано. */
  consumeVisit(): boolean {
    const sub = getState().subscription;
    if (!sub.active || sub.visitsLeft <= 0) return false;
    commit({ subscription: { ...sub, visitsLeft: sub.visitsLeft - 1 } });
    return true;
  },
  refundVisit() {
    const sub = getState().subscription;
    if (sub.active) commit({ subscription: { ...sub, visitsLeft: Math.min(SUBSCRIPTION.visits, sub.visitsLeft + 1) } });
  },
  /** Скидає всі демо-дані (профіль, заявки) і перезапускає онбординг. */
  resetAll() {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("yekomu."))
        .forEach((k) => localStorage.removeItem(k));
      sessionStorage.removeItem(K_TAB_ROLE);
    } catch {
      /* ignore */
    }
    window.location.replace("/");
  },
};

export const getProfile = getState;

export function useProfile(): ProfileState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getState,
  );
}

export const firstName = (p: ProfileState) => p.customer.displayName.split(" ")[0] || p.user.firstName;

export const isHelperReady = (v: HelperVerification) => v.status === "approved" && v.locationEnabled;

export const hasSubscriptionVisit = (p: ProfileState) => p.subscription.active && p.subscription.visitsLeft > 0;

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** Знімок «себе як помічника» для заявки. */
export function selfHelperSnapshot(p: ProfileState): HelperSnapshot {
  const name = p.customer.displayName || [p.user.firstName, p.user.lastName].join(" ");
  const via = p.verification.method ?? "photo";
  return {
    id: `self-${p.user.id}`,
    name,
    role: "Помічник «Є кому»",
    phone: p.verification.phone,
    rating: 5,
    initials: initialsOf(name),
    badges: [VERIFY_BADGE[via], "GPS увімкнено"],
    hue: "from-[#0137FC] to-[#22D3EE]",
    demo: false,
    verifiedVia: via,
    about: p.verification.about,
    photoUrl: p.verification.avatar,
    tgUsername: p.user.username,
  };
}
