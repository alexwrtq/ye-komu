/**
 * OWNER: DEV 1 — Backend / integration
 * TASK: BE-06
 * STATUS: IMPORTED / TODO integration and polish
 * RESPONSIBILITIES: Integrate server data while preserving the local demo.
 * DEPENDENCIES: docs/API.md; docs/TASKS.md; existing React application.
 * ACCEPTANCE CRITERIA: existing local workflow remains usable; server failures are visible.
 * SOURCE: user-provided ye-komu.zip; original license retained in frontend/LICENSE.
 */
import { Footprints, Pill, ShoppingBasket, Smartphone, type LucideIcon } from "lucide-react";
import type { Category, Helper, OrderStatus } from "./types";

export const CITY = "Житомир";

export const CATEGORIES: Record<
  Category,
  { title: string; hint: string; icon: LucideIcon; needsReceipt: boolean }
> = {
  groceries: {
    title: "Купити продукти",
    hint: "Магазин, ринок, доставка додому",
    icon: ShoppingBasket,
    needsReceipt: true,
  },
  errands: {
    title: "Побутові справи / Аптека",
    hint: "Аптека, пошта, дрібні справи вдома",
    icon: Pill,
    needsReceipt: true,
  },
  tech: {
    title: "Допомога з технікою",
    hint: "Смартфон, відеодзвінок, застосунок «Дія»",
    icon: Smartphone,
    needsReceipt: false,
  },
  company: {
    title: "Компанія та прогулянка",
    hint: "Поговорити, прогулятися, почитати",
    icon: Footprints,
    needsReceipt: false,
  },
};

export const CATEGORY_ORDER: Category[] = ["groceries", "errands", "tech", "company"];

export const TIME_OPTIONS = ["Сьогодні, 16:00", "Сьогодні, 18:00", "Завтра вранці"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  open: "Шукаємо помічника",
  accepted: "Прийнято",
  on_the_way: "В дорозі",
  arrived: "Помічник на місці",
  done: "Виконано",
  cancelled: "Скасовано",
};

export const REVIEW_TAGS = ["Ввічливий", "Все вчасно", "Рідні задоволені"];

export const HELPERS: Helper[] = [
  {
    id: "h-maria",
    name: "Марія Ткаченко",
    role: "Студентка, волонтерка студради",
    rating: 4.9,
    visits: 28,
    distanceKm: 0.6,
    badges: ["Паспорт перевірено", "Рекомендація ВНЗ"],
    review: { author: "Ірина, донька", text: "Марія завжди дзвонить мамі перед приходом. Мама її чекає." },
    phone: "+380000000001",
    initials: "МТ",
    hue: "from-[#0137FC] to-[#06B6D4]",
  },
  {
    id: "h-andrii",
    name: "Андрій Мельник",
    role: "Волонтер Червоного Хреста",
    rating: 5.0,
    visits: 64,
    distanceKm: 1.1,
    badges: ["Паспорт перевірено", "Рекомендація фонду"],
    review: { author: "Олег, син", text: "Налаштував батькові відеодзвінки — тепер бачимось щонеділі." },
    phone: "+380000000002",
    initials: "АМ",
    hue: "from-[#1D4ED8] to-[#60A5FA]",
  },
  {
    id: "h-sofia",
    name: "Софія Бондар",
    role: "Перевірена сусідка громади",
    rating: 4.8,
    visits: 19,
    distanceKm: 0.4,
    badges: ["Паспорт перевірено", "Рекомендація громади"],
    review: { author: "Наталія, онука", text: "Живе в сусідньому будинку, продукти приносить без запізнень." },
    phone: "+380000000003",
    initials: "СБ",
    hue: "from-[#0E7490] to-[#22D3EE]",
  },
];

export const helperById = (id: string | null | undefined) =>
  HELPERS.find((h) => h.id === id) ?? null;

export const DEMO_RECEIPT_URL = "/demo-receipt.svg";
export const DEMO_RECEIPT_AMOUNT = 287.4;
