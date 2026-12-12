# Є кому — запуск і деплой

## Локально

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc + vite build → dist/
```

Без змінних середовища застосунок працює в **демо-режимі**: дані в `localStorage`,
синхронізація між вкладками одного браузера. Відкрийте дві вкладки — в одній «Я родич»,
в іншій «Я помічник».

## Онлайн-синхронізація між двома телефонами (Supabase)

1. Створіть проєкт на supabase.com.
2. SQL Editor → виконайте `supabase/schema.sql` (таблиця, Realtime, RLS, бакет `receipts`).
3. Створіть `.env.local` (не комітиться):
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. Ті самі змінні додайте у Vercel → Project → Settings → Environment Variables.

Якщо Supabase недоступний, застосунок сам перейде в демо-режим.

## Деплой на Vercel

Import Git Repository → Framework: **Vite** → Deploy. `vercel.json` уже містить SPA-rewrite.

## Telegram

1. @BotFather → `/newbot`.
2. `/setmenubutton` → бот → URL з Vercel (HTTPS) → назва «Є кому».
3. `/newapp` → прямий лінк `t.me/<bot>/<app>` для QR-коду на презентації.

## Демо на одному пристрої

Роль зберігається окремо для кожної вкладки: відкрийте дві вкладки, в одній — «Я замовник»,
в іншій — Профіль → «Я помічник» → верифікація (кнопки «Демо» для фото, «Схвалити»).
Якщо замовник сам обере вбудованого помічника (Марія / Андрій / Софія), візит пройде
автоматично: в дорозі → на місці (GPS) → чек → виконано (~30 с).
«Профіль → Скинути демо-дані» повертає до онбордингу.

## Структура

```
src/
  main.tsx              роутер: /welcome, вкладки /, /orders, /profile; /create, /match, /order, /verify, /recipient
  styles.css            токени бренду + Liquid Glass
  components/
    AppShell.tsx        шапка (лого, місто, SOS), нижні вкладки, BackButton, онбординг-гейт
    MapView.tsx         карта заявки: Leaflet + OSM, твін маркера помічника «Ім'я · 650 м · ~7 хв»
    app/AddressPinPicker.tsx  адреса: пошук (Photon + офлайн-кеш) + нерухома булавка + Nominatim
    PhotoSlot.tsx       документ/селфі ЛИШЕ з живої камери (getUserMedia → capture-фолбек) + демо-камера
    ui.tsx              Glass, Stepper, SOS-шторка з адресою і GPS
  screens/              Welcome, Home, Orders, Profile, Create, Match, Order, Verify, Recipient
  lib/
    store.ts            dual-mode: Supabase Realtime ↔ localStorage
    session.ts          профіль: онбординг, роль (на вкладку), замовник, отримувачі, верифікація
    location.ts         LocationManager → navigator.geolocation → демо-GPS; гаверсинус
    pricing.ts          зони 160/195/240/290 ₴ (виплата 120/150/185/225), підписка «Спокій за батьків»
    geocoding.ts        Photon / Nominatim / 15 вулиць Житомира офлайн, межі міста
    theme.ts            темна / світла тема (data-theme, localStorage «yekomu_theme», кольори Telegram)
    sim.ts              авто-симуляція візиту для вбудованих демо-помічників
    telegram.ts         WebApp SDK: ready/expand, safe area, haptics, BackButton
```

Карта: Leaflet + тайли `tile.openstreetmap.org` (атрибуція OSM видима). Темна тема — ті самі
тайли з CSS-фільтром. Для продакшн-навантаження потрібен власний тайл-провайдер (політика OSM
забороняє інтенсивне використання їхніх серверів). Геокодинг: Photon (komoot) і Nominatim
(≤ 1 запит/с — у пікері дебаунс 700 мс).

Тарифи (lib/pricing.ts): зона 1 ≤ 1,5 км — 160 ₴ (помічнику 120), зона 2 ≤ 3,5 км — 195 (150),
зона 3 ≤ 6 км — 240 (185), зона 4 — 290 (225). Чек — 1:1, чайові — 100% помічнику.
Підписка «Спокій за батьків» 499 ₴/міс, 3 візити: до 3,5 км — 0 ₴, далі доплата +45 / +95 ₴.

Перед демо замініть заглушки підтримки в `src/lib/data.ts` → `SUPPORT` (телефон і @username)
на реальні контакти координатора.

Supabase v5: `supabase/schema.sql` оновлює обмеження категорій (8 послуг) і додає колонки
`subscription`, `pricing`, `chat`; раніше — колонки `customer`, `recipient`, `helper`, `arrival`,
`helper_last_coords`, `tip_amount` — безпечно запускати повторно на існуючій таблиці.

## Безпека (після хакатону)

`initDataUnsafe` використовується лише для UI. Довірена авторизація потребує серверної
перевірки `WebApp.initData` (HMAC-SHA-256 з ключем `"WebAppData"` + токен бота,
перевірка `auth_date`). Токен бота — тільки в серверних змінних середовища.
