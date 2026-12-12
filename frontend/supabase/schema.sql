-- «Є кому» — схема для хакатон-демо. Виконати в Supabase → SQL Editor.
-- ⚠️ Політики нижче відкриті для ролі anon (демо без логіну). Для продакшну:
--    перевірка initData на сервері + приватні канали Broadcast + вузькі RLS-політики.

create table if not exists public.orders (
  id                  uuid primary key default gen_random_uuid(),
  orderer_id          text not null,
  orderer_name        text not null,
  helper_id           text,
  category            text not null check (category in ('groceries','errands','tech','company')),
  address             text not null,
  preferred_time      text not null,
  comment             text default '',
  status              text not null default 'open'
                      check (status in ('open','accepted','on_the_way','arrived','done','cancelled')),
  created_at          timestamptz not null default now(),
  accepted_at         timestamptz,
  arrived_at          timestamptz,
  completed_at        timestamptz,
  receipt_url         text,
  receipt_amount      numeric(10,2),
  receipt_uploaded_at timestamptz,
  paid_at             timestamptz,
  rating              integer check (rating between 1 and 5),
  review_tags         text[] default '{}',
  review_comment      text
);

-- Realtime: повні рядки в UPDATE-подіях
alter table public.orders replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null; end $$;

-- Доступ для анонімного клієнта (демо)
grant select, insert, update on public.orders to anon;
alter table public.orders enable row level security;

drop policy if exists "demo read"   on public.orders;
drop policy if exists "demo insert" on public.orders;
drop policy if exists "demo update" on public.orders;
create policy "demo read"   on public.orders for select to anon using (true);
create policy "demo insert" on public.orders for insert to anon with check (true);
create policy "demo update" on public.orders for update to anon using (true) with check (true);

-- Storage для фото чеків (публічне читання, завантаження anon)
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

drop policy if exists "demo receipts upload" on storage.objects;
create policy "demo receipts upload" on storage.objects
  for insert to anon with check (bucket_id = 'receipts');
