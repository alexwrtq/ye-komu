> Imported source reference. For the team Java integration, use the repository-root README.md and docs/. Cloud deployment instructions below are not part of the local setup.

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

## Структура

```
src/
  main.tsx              роутер (5 маршрутів)
  styles.css            токени бренду + Liquid Glass
  components/
    AppShell.tsx        шапка, перемикач ролей, BackButton, тости
    BrandMark.tsx       логотип (squircle #0137FC + будиночок)
    ui.tsx              Glass, Stepper, SOS-шторка, бейджі
  screens/              Home, Create, Match, Order, Helper
  lib/
    store.ts            dual-mode: Supabase Realtime ↔ localStorage
    telegram.ts         WebApp SDK: ready/expand, safe area, haptics, BackButton
    session.ts          профіль з initDataUnsafe / гість «Олена Коваленко», роль
    data.ts             категорії, помічники Житомира, тексти
```

## Безпека (після хакатону)

`initDataUnsafe` використовується лише для UI. Довірена авторизація потребує серверної
перевірки `WebApp.initData` (HMAC-SHA-256 з ключем `"WebAppData"` + токен бота,
перевірка `auth_date`). Токен бота — тільки в серверних змінних середовища.
