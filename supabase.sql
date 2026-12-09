-- =====================================================================
--  لقيتها (Laqitouha) — Supabase schema
--  Paste this whole file into Supabase → SQL Editor → Run.
--  Safe to run more than once.
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------

-- Public part of a found item: only what may be shown to everyone.
create table if not exists public.found_items (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  item_type    text not null check (item_type in ('id_card','passport','keys','wallet','phone','other')),
  neighborhood text not null check (neighborhood in ('tevragh_zeina','ksar','sebkha','arafat','dar_naim','toujounine','riyadh','el_mina','teyarett','other')),
  first_name   text not null check (char_length(first_name) between 1 and 60),
  found_date   date not null,
  photo_url    text,                       -- small blurred preview only
  returned     boolean not null default false,
  returned_at  timestamptz
);

create index if not exists found_items_created_idx  on public.found_items (created_at desc);
create index if not exists found_items_returned_idx on public.found_items (returned);

-- Private part: never readable by the public API.
create table if not exists public.found_item_private (
  item_id      uuid primary key references public.found_items(id) on delete cascade,
  owner_name   text not null,              -- full name written on the item
  finder_phone text not null,              -- 8 digits, without +222
  photo_path   text                        -- original photo in the private bucket
);

-- Reports from people who lost something.
create table if not exists public.lost_reports (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  item_type    text not null check (item_type in ('id_card','passport','keys','wallet','phone','other')),
  full_name    text not null check (char_length(full_name) between 2 and 120),
  neighborhood text not null check (neighborhood in ('tevragh_zeina','ksar','sebkha','arafat','dar_naim','toujounine','riyadh','el_mina','teyarett','other')),
  phone        text check (phone is null or phone ~ '^[234][0-9]{7}$')
);

-- ---------------------------------------------------------------------
-- 2. Row Level Security
-- ---------------------------------------------------------------------
alter table public.found_items        enable row level security;
alter table public.found_item_private enable row level security;
alter table public.lost_reports       enable row level security;

-- found_items: public read
drop policy if exists "found_items public read" on public.found_items;
create policy "found_items public read" on public.found_items
  for select to anon, authenticated using (true);

-- found_items: anonymous insert (new items always start as not returned)
drop policy if exists "found_items anon insert" on public.found_items;
create policy "found_items anon insert" on public.found_items
  for insert to anon, authenticated with check (returned = false);

-- found_items: anonymous update, only to mark an item as returned
drop policy if exists "found_items mark returned" on public.found_items;
create policy "found_items mark returned" on public.found_items
  for update to anon, authenticated
  using (returned = false)
  with check (returned = true);

-- Column-level privileges: the public may only change the "returned" column.
revoke update on public.found_items from anon, authenticated;
grant  update (returned) on public.found_items to anon, authenticated;

-- found_item_private: no policies = no public access at all.
revoke all on public.found_item_private from anon, authenticated;

-- lost_reports: anonymous insert only (names stay private, no public read).
drop policy if exists "lost_reports anon insert" on public.lost_reports;
create policy "lost_reports anon insert" on public.lost_reports
  for insert to anon, authenticated with check (true);

-- Stamp returned_at automatically.
create or replace function public.set_returned_at() returns trigger
language plpgsql as $$
begin
  if new.returned and not old.returned then
    new.returned_at := now();
  end if;
  return new;
end $$;

drop trigger if exists trg_set_returned_at on public.found_items;
create trigger trg_set_returned_at before update on public.found_items
  for each row execute function public.set_returned_at();

-- ---------------------------------------------------------------------
-- 3. Functions (the only way private data goes in or comes out)
-- ---------------------------------------------------------------------

-- Normalises Arabic / French spelling so "أحمد" ≈ "احمد", "Mohamed" ≈ "mohamed".
create or replace function public.normalize_name(t text) returns text
language sql immutable as $$
  select trim(regexp_replace(
           regexp_replace(
             translate(lower(coalesce(t, '')),
                       'أإآٱىةؤئéèêëàâäîïôöûüç',
                       'اااايهويeeeeaaaiioouuc'),
             '[ً-ْـ]', '', 'g'),
           '\s+', ' ', 'g'))
$$;

-- Public first name: "عبد الرحمن ولد محمود" → "عبد الرحمن", "محمد ولد أحمد" → "محمد".
create or replace function public.first_name_of(t text) returns text
language sql immutable as $$
  select case
    when lower(split_part(trim(t), ' ', 1)) in ('عبد','abd','abdel','abdou','abdoul','abdul')
         and split_part(trim(t), ' ', 2) <> ''
      then split_part(trim(t), ' ', 1) || ' ' || split_part(trim(t), ' ', 2)
    else split_part(trim(t), ' ', 1)
  end
$$;

-- Submit a found item (public row + private row in one transaction).
create or replace function public.submit_found_item(
  p_item_type    text,
  p_neighborhood text,
  p_owner_name   text,
  p_finder_phone text,
  p_found_date   date,
  p_photo_url    text default null,
  p_photo_path   text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id    uuid;
  v_name  text := trim(regexp_replace(coalesce(p_owner_name, ''), '\s+', ' ', 'g'));
  v_phone text := regexp_replace(coalesce(p_finder_phone, ''), '\D', '', 'g');
begin
  if v_phone like '222%' and char_length(v_phone) = 11 then
    v_phone := substr(v_phone, 4);
  end if;
  if v_phone !~ '^[234][0-9]{7}$' then
    raise exception 'invalid_phone';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'invalid_name';
  end if;
  if p_found_date > current_date + 1 or p_found_date < current_date - 365 then
    raise exception 'invalid_date';
  end if;

  insert into found_items (item_type, neighborhood, first_name, found_date, photo_url)
  values (p_item_type, p_neighborhood, public.first_name_of(v_name), p_found_date, p_photo_url)
  returning id into v_id;

  insert into found_item_private (item_id, owner_name, finder_phone, photo_path)
  values (v_id, v_name, v_phone, p_photo_path);

  return v_id;
end $$;

-- Find found items matching a lost report: same type + similar name.
-- This is the ONLY place a finder's phone number is returned.
create or replace function public.find_matches(p_item_type text, p_full_name text)
returns table (
  id           uuid,
  item_type    text,
  neighborhood text,
  first_name   text,
  found_date   date,
  photo_url    text,
  finder_phone text,
  score        real
)
language sql stable security definer set search_path = public as $$
  with q as (select public.normalize_name(p_full_name) as n)
  select f.id, f.item_type, f.neighborhood, f.first_name, f.found_date, f.photo_url,
         p.finder_phone,
         greatest(similarity(public.normalize_name(p.owner_name), q.n),
                  word_similarity(public.normalize_name(p.owner_name), q.n)) as score
  from found_items f
  join found_item_private p on p.item_id = f.id
  cross join q
  where f.item_type = p_item_type
    and f.returned = false
    and char_length(q.n) >= 3
    and greatest(similarity(public.normalize_name(p.owner_name), q.n),
                 word_similarity(public.normalize_name(p.owner_name), q.n)) >= 0.5
  order by score desc, f.created_at desc
  limit 10
$$;

revoke all on function public.submit_found_item(text, text, text, text, date, text, text) from public;
revoke all on function public.find_matches(text, text) from public;
grant execute on function public.submit_found_item(text, text, text, text, date, text, text) to anon, authenticated;
grant execute on function public.find_matches(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Realtime on found_items
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'found_items'
  ) then
    alter publication supabase_realtime add table public.found_items;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 5. Storage
--   photos          → public, small blurred previews only
--   photos-private  → private, original compressed photos (no public read)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos-private', 'photos-private', false, 5242880, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos anon upload" on storage.objects;
create policy "photos anon upload" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'photos');

drop policy if exists "photos-private anon upload" on storage.objects;
create policy "photos-private anon upload" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'photos-private');
-- (No select policy: public previews are served by public URL, private photos stay private.)

-- ---------------------------------------------------------------------
-- 6. Demo data: 12 items, 3 already returned
-- ---------------------------------------------------------------------
with seed(id, item_type, neighborhood, owner_name, phone, days_ago, returned) as (values
  ('a1000000-0000-4000-8000-000000000001'::uuid, 'id_card',  'tevragh_zeina', 'محمد ولد أحمد سالم',      '22451230',  0, false),
  ('a1000000-0000-4000-8000-000000000002'::uuid, 'passport', 'ksar',          'فاطمة منت محمد الأمين',   '36128844',  1, false),
  ('a1000000-0000-4000-8000-000000000003'::uuid, 'keys',     'sebkha',        'سيدي محمد ولد الشيخ',     '46207719',  1, false),
  ('a1000000-0000-4000-8000-000000000004'::uuid, 'wallet',   'arafat',        'مريم منت عبد الله',       '22783310',  2, false),
  ('a1000000-0000-4000-8000-000000000005'::uuid, 'phone',    'dar_naim',      'أحمد ولد بابا',           '33094521',  2, false),
  ('a1000000-0000-4000-8000-000000000006'::uuid, 'id_card',  'toujounine',    'خديجة منت سيدي',          '41560087',  3, false),
  ('a1000000-0000-4000-8000-000000000007'::uuid, 'other',    'riyadh',        'عبد الرحمن ولد محمود',    '27719934',  4, false),
  ('a1000000-0000-4000-8000-000000000008'::uuid, 'passport', 'el_mina',       'الشيخ ولد اعل',           '36670215',  5, false),
  ('a1000000-0000-4000-8000-000000000009'::uuid, 'wallet',   'teyarett',      'آمنة منت الطالب',         '44318806',  6, false),
  ('a1000000-0000-4000-8000-000000000010'::uuid, 'id_card',  'tevragh_zeina', 'إبراهيم ولد الداه',       '22905547',  8, true),
  ('a1000000-0000-4000-8000-000000000011'::uuid, 'keys',     'ksar',          'زينب منت أحمدو',          '31842260', 10, true),
  ('a1000000-0000-4000-8000-000000000012'::uuid, 'phone',    'arafat',        'يحيى ولد محمد فال',       '46033178', 12, true)
),
ins as (
  insert into public.found_items (id, created_at, item_type, neighborhood, first_name, found_date, returned, returned_at)
  select id,
         now() - make_interval(days => days_ago, hours => (row_number() over ())::int),
         item_type, neighborhood, public.first_name_of(owner_name),
         current_date - days_ago, returned,
         case when returned then now() - make_interval(days => greatest(days_ago - 2, 0)) end
  from seed
  on conflict (id) do nothing
  returning id
)
insert into public.found_item_private (item_id, owner_name, finder_phone)
select s.id, s.owner_name, s.phone from seed s join ins on ins.id = s.id
on conflict (item_id) do nothing;
