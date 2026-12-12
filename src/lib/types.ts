export type Category =
  | "groceries"
  | "pharmacy"
  | "home"
  | "post"
  | "tech"
  | "escort"
  | "company"
  | "pets";

/**
 * open        — заявку створено, помічника ще немає
 * accepted    — помічника призначено (замовник обрав або помічник взяв)
 * on_the_way  — помічник вирушив
 * arrived     — GPS-чек-ін «Помічник на місці» (arrivedAt + arrival)
 * done        — візит завершено
 * cancelled   — скасовано замовником до виїзду
 */
export type OrderStatus = "open" | "accepted" | "on_the_way" | "arrived" | "done" | "cancelled";

export type Role = "customer" | "helper";

export interface LatLng {
  lat: number;
  lng: number;
}

/** Хто замовляє (напр. донька у Варшаві). */
export interface CustomerProfile {
  id: string;
  displayName: string;
  originLocation: string;
  phone?: string;
}

/** Кому потрібна допомога (напр. бабуся в Житомирі). */
export interface RecipientProfile {
  id: string;
  name: string;
  relation: string;
  address: string;
  accessNotes: string;
  phone: string;
  careNotes?: string;
  coords: LatLng;
}

export type VerificationStatus = "none" | "pending" | "approved";

/** diia / bankid — найвищий рівень довіри (такі помічники вгорі списку). */
export type VerifyMethod = "diia" | "bankid" | "photo";

export interface HelperVerification {
  status: VerificationStatus;
  method: VerifyMethod | null;
  /** Час підтвердження через «Дію» / BankID (демо-сценарій). */
  eidConfirmedAt: string | null;
  docPhoto: string | null;
  selfiePhoto: string | null;
  /** Маленьке селфі (≈128 px) — аватар у картках. */
  avatar: string | null;
  phone: string;
  about: string;
  locationEnabled: boolean;
  submittedAt: string | null;
  approvedAt: string | null;
}

export interface Subscription {
  active: boolean;
  visitsLeft: number;
  renewedAt: string | null;
}

/** Розрахунок вартості візиту за GPS-дистанцією (див. lib/pricing.ts). */
export interface Pricing {
  zone: 1 | 2 | 3 | 4;
  zoneName: string;
  distanceKm: number;
  /** Скільки платить замовник за послугу (без чека і чайових). */
  clientPrice: number;
  /** Скільки отримує помічник за послугу (без чека і чайових). */
  helperPayout: number;
  platformFee: number;
  subscription: boolean;
  /** Доплата за дальній виїзд для підписників (зони 3–4). */
  surcharge: number;
}

export interface ChatMessage {
  from: "customer" | "helper";
  text: string;
  at: string;
}

/** Знімок помічника всередині заявки — щоб інший пристрій бачив профіль без окремої таблиці. */
export interface HelperSnapshot {
  id: string;
  name: string;
  role: string;
  phone: string;
  rating: number;
  initials: string;
  badges: string[];
  hue: string;
  demo: boolean;
  verifiedVia: VerifyMethod;
  about: string;
  photoUrl: string | null;
  tgUsername?: string | null;
}

export interface Receipt {
  url: string;
  amount: number;
  uploadedAt: string;
}

export interface Review {
  rating: number;
  tags: string[];
  comment: string;
}

export interface Arrival {
  lat: number;
  lng: number;
  distanceM: number;
  source: GeoSource;
}

export type GeoSource = "telegram" | "browser" | "demo";

export interface Order {
  id: string;
  ordererId: string;
  customer: { name: string; origin: string };
  recipient: Omit<RecipientProfile, "id"> & { id: string };
  helper: HelperSnapshot | null;
  category: Category;
  preferredTime: string;
  comment: string;
  status: OrderStatus;
  createdAt: string;
  acceptedAt: string | null;
  arrivedAt: string | null;
  arrival: Arrival | null;
  helperLastCoords: (LatLng & { at: string }) | null;
  completedAt: string | null;
  receipt: Receipt | null;
  /** Замовник мав активну підписку «Спокій» на момент створення (візит зарезервовано). */
  subscription: boolean;
  pricing: Pricing | null;
  chat: ChatMessage[];
  tipAmount: number;
  paidAt: string | null;
  review: Review | null;
}

export interface Helper {
  id: string;
  name: string;
  role: string;
  rating: number;
  visits: number;
  home: LatLng;
  verifiedVia: VerifyMethod;
  about: string;
  photoUrl: string;
  badges: string[];
  review: { author: string; text: string };
  phone: string;
  initials: string;
  hue: string;
}

export interface TgUser {
  id: string;
  firstName: string;
  lastName: string;
  username: string | null;
  photoUrl: string | null;
}
