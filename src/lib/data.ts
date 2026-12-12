import {
  Footprints,
  HandHelping,
  Mail,
  PawPrint,
  Pill,
  ShoppingBasket,
  Sofa,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import type { Category, Helper, HelperSnapshot, OrderStatus, RecipientProfile } from "./types";

export const CITY = "Житомир";

export interface CategoryMeta {
  title: string;
  short: string;
  hint: string;
  icon: LucideIcon;
  needsReceipt: boolean;
  /** Швидкі теги задач — додаються в коментар одним дотиком. */
  tags: string[];
}

export const CATEGORIES: Record<Category, CategoryMeta> = {
  groceries: {
    title: "Купити продукти",
    short: "Продукти",
    hint: "Супермаркет, ринок, питна вода",
    icon: ShoppingBasket,
    needsReceipt: true,
    tags: ["Хліб, молоко, базовий набір", "Питна вода 5–10 л", "Свіжі овочі та фрукти"],
  },
  pharmacy: {
    title: "Аптека та ліки",
    short: "Аптека",
    hint: "Ліки за списком, тонометр, витратні матеріали",
    icon: Pill,
    needsReceipt: true,
    tags: ["Ліки за списком", "Тонометр / медичні витратники", "Термінова доставка з аптеки"],
  },
  home: {
    title: "Допомога по дому",
    short: "По дому",
    hint: "Прибирання, сміття, квіти, дрібний ремонт",
    icon: Sofa,
    needsReceipt: false,
    tags: ["Замінити лампочку / дрібний ремонт", "Винести сміття та навести лад", "Полити квіти та провітрити"],
  },
  post: {
    title: "Пошта та рахунки",
    short: "Пошта",
    hint: "Посилки та оплата комунальних послуг",
    icon: Mail,
    needsReceipt: true,
    tags: ["Забрати посилку з Нової Пошти", "Відправити на Укрпошті", "Допомога з оплатою комуналки"],
  },
  tech: {
    title: "Допомога з технікою",
    short: "Техніка",
    hint: "Смартфон, відеодзвінок, «Дія», Wi-Fi, телевізор",
    icon: Smartphone,
    needsReceipt: false,
    tags: ["Налаштувати Telegram / відеодзвінок", "Допомога із застосунком «Дія»", "Налаштувати Wi-Fi або ТВ"],
  },
  escort: {
    title: "Супровід у місті",
    short: "Супровід",
    hint: "Поліклініка, банк, ЦНАП, важкі сумки",
    icon: HandHelping,
    needsReceipt: false,
    tags: ["Супровід до поліклініки", "Допомога в банку / ЦНАП", "Зустріти та донести сумки"],
  },
  company: {
    title: "Компанія та прогулянка",
    short: "Компанія",
    hint: "Прогулянка, живе спілкування, читання",
    icon: Footprints,
    needsReceipt: false,
    tags: ["Прогулянка біля дому 45 хв", "Поговорити за чаєм", "Почитати новини чи книгу"],
  },
  pets: {
    title: "Догляд за улюбленцями",
    short: "Улюбленці",
    hint: "Вигул собаки, корм і наповнювач",
    icon: PawPrint,
    needsReceipt: true,
    tags: ["Вигуляти собаку поруч", "Купити корм та наповнювач"],
  },
};

export const CATEGORY_ORDER: Category[] = ["groceries", "pharmacy", "home", "post", "tech", "escort", "company", "pets"];
/** 3 найчастіші — швидкі плитки на головній (4-та плитка — «Усі послуги»). */
export const QUICK_CATEGORIES: Category[] = ["groceries", "pharmacy", "home"];

export const TIME_OPTIONS = ["Сьогодні, 16:00", "Сьогодні, 18:00", "Завтра вранці"];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  open: "Шукаємо помічника",
  accepted: "Прийнято",
  on_the_way: "В дорозі",
  arrived: "Помічник на місці",
  done: "Виконано",
  cancelled: "Скасовано",
};

export const REVIEW_TAGS = ["Ввічливий", "Все вчасно", "Знайшов потрібне", "Рідні задоволені"];

export const TIP_OPTIONS = [0, 50, 100, 150];

export const RELATIONS = ["Мама", "Тато", "Бабуся", "Дідусь", "Інше"];

export const SUPPORT = {
  phone: "+380412000112",
  phoneLabel: "+380 412 00-01-12",
  telegram: "https://t.me/yekomu_support",
};

/** Межі Житомира для валідації булавки (з невеликим запасом). */
export const ZHYTOMYR_BOUNDS = { south: 50.205, north: 50.31, west: 28.56, east: 28.775 };

/** Центр Житомира — дефолт для демо-GPS. */
export const ZHYTOMYR_CENTER = { lat: 50.2547, lng: 28.6587 };

export const DEMO_RECIPIENTS: RecipientProfile[] = [
  {
    id: "r-halyna",
    name: "Бабуся Галина",
    relation: "Бабуся",
    address: "м. Житомир, вул. Київська, 45, кв. 12",
    accessNotes: "2 під'їзд, 3 поверх, домофон 45К",
    phone: "+380000000045",
    careNotes: "Погано чує — краще спочатку подзвонити",
    coords: { lat: 50.2562, lng: 28.6702 },
  },
  {
    id: "r-viktor",
    name: "Тато Віктор",
    relation: "Тато",
    address: "м. Житомир, просп. Миру, 18, кв. 4",
    accessNotes: "1 під'їзд, 1 поверх",
    phone: "+380000000018",
    careNotes: "",
    coords: { lat: 50.2659, lng: 28.6841 },
  },
];

/**
 * Ілюстровані портрети (DiceBear «personas») з фолбеком на ініціали без мережі.
 * Справжні фото чужих людей на вигаданих профілях не використовуємо: у продакшні
 * аватар помічника — його власне селфі з верифікації.
 */
export const avatarUrl = (seed: string) =>
  `https://api.dicebear.com/9.x/personas/svg?seed=${encodeURIComponent(seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc`;

export const HELPERS: Helper[] = [
  {
    id: "h-andrii",
    name: "Андрій Мельник",
    role: "Помічник · 4 роки досвіду догляду",
    rating: 5.0,
    visits: 64,
    home: { lat: 50.2497, lng: 28.6812 },
    verifiedVia: "diia",
    about: "Живу на Великій Бердичівській. Налаштую телефон і відеодзвінки, донесу важкі сумки.",
    photoUrl: avatarUrl("Andrii-Melnyk"),
    badges: ["Підтверджено через Дію", "Селфі з камери"],
    review: { author: "Олег, син", text: "Налаштував батькові відеодзвінки — тепер бачимось щонеділі." },
    phone: "+380000000002",
    initials: "АМ",
    hue: "from-[#1D4ED8] to-[#60A5FA]",
  },
  {
    id: "h-maria",
    name: "Марія Ткаченко",
    role: "Помічниця · студентка ЖДУ",
    rating: 4.9,
    visits: 28,
    home: { lat: 50.2589, lng: 28.6655 },
    verifiedVia: "bankid",
    about: "Живу поруч на Київській, спокійно та уважно допомагаю літнім людям. Завжди дзвоню перед приходом.",
    photoUrl: avatarUrl("Maria-Tkachenko"),
    badges: ["Підтверджено через BankID", "Селфі з камери"],
    review: { author: "Ірина, донька", text: "Марія завжди дзвонить мамі перед приходом. Мама її чекає." },
    phone: "+380000000001",
    initials: "МТ",
    hue: "from-[#0137FC] to-[#06B6D4]",
  },
  {
    id: "h-sofia",
    name: "Софія Бондар",
    role: "Помічниця · сусідка з Корбутівки",
    rating: 4.8,
    visits: 19,
    home: { lat: 50.2718, lng: 28.6431 },
    verifiedVia: "photo",
    about: "Маю авто — привезу питну воду і великі покупки. Люблю довгі прогулянки й розмови.",
    photoUrl: avatarUrl("Sofia-Bondar"),
    badges: ["Паспорт і селфі з камери"],
    review: { author: "Наталія, онука", text: "Живе в сусідньому районі, продукти приносить без запізнень." },
    phone: "+380000000003",
    initials: "СБ",
    hue: "from-[#0E7490] to-[#22D3EE]",
  },
];

export const VERIFY_RANK = { diia: 0, bankid: 0, photo: 1 } as const;
export const VERIFY_BADGE = {
  diia: "Підтверджено через Дію",
  bankid: "Підтверджено через BankID",
  photo: "Паспорт і селфі з камери",
} as const;

export const helperById = (id: string | null | undefined) =>
  HELPERS.find((h) => h.id === id) ?? null;

export const snapshotOf = (h: Helper): HelperSnapshot => ({
  id: h.id,
  name: h.name,
  role: h.role,
  phone: h.phone,
  rating: h.rating,
  initials: h.initials,
  badges: h.badges,
  hue: h.hue,
  demo: true,
  verifiedVia: h.verifiedVia,
  about: h.about,
  photoUrl: h.photoUrl,
});

export const DEMO_DOC_PHOTO = "/demo-id.svg";
export const DEMO_SELFIE_PHOTO = "/demo-selfie.svg";

export const DEMO_RECEIPT_URL = "/demo-receipt.svg";
export const DEMO_RECEIPT_AMOUNT = 287.4;
