-- =============================================================================
-- wardrobbed — начална схема (Етап 0)
-- Таксономията ТРЯБВА да съвпада с src/lib/taxonomy.ts.

-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  city         text not null default 'Sofia',
  lat          double precision not null default 42.6977,
  lon          double precision not null default 23.3219,
  size_top     text,
  size_bottom  text,
  size_shoes   text,
  height_cm    int check (height_cm is null or height_cm between 100 and 250),
  style_notes  text,
  created_at   timestamptz not null default now()
);

-- Автоматично създаване на профил при нов потребител.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill: потребители, създадени преди тази миграция.
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- inspirations (преди outfits/wishlist заради FK)
-- ---------------------------------------------------------------------------

create table public.inspirations (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path   text not null,
  source_url   text,
  analysis     jsonb,
  match_result jsonb,
  match_score  int check (match_score is null or match_score between 0 and 100),
  created_at   timestamptz not null default now()
);
create index inspirations_user_idx on public.inspirations (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- items
-- ---------------------------------------------------------------------------

create table public.items (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path          text,
  original_image_path text,
  name                text not null default '',

  category    text not null check (category in
                ('top','bottom','outerwear','dress','footwear','bag','accessory')),
  subcategory text,  -- свободен текст, примерни стойности в taxonomy.ts
  silhouette  text check (silhouette is null or silhouette in (
                'skinny','slim','straight','tapered','wide_leg','baggy','balloon','barrel',
                'flare','bootcut','carrot',
                'fitted','regular','boxy','dropped_shoulder','cropped_boxy','longline',
                'a_line','bodycon','slip','pleated','wrap')),
  length      text check (length is null or length in
                ('cropped','regular','longline','ankle','full','mini','midi','maxi')),
  rise        text check (rise is null or rise in ('low','mid','high')),
  fit         text check (fit is null or fit in ('skinny','slim','regular','relaxed','oversized')),
  pattern     text check (pattern is null or pattern in
                ('solid','stripes','checks','graphic','print','logo','denim_wash','other')),
  colors      text[] not null default '{}' check (colors <@ array[
                'black','white','off_white','grey','charcoal','navy','light_blue','blue',
                'denim_dark','beige','cream','camel','brown','dark_brown','olive','khaki',
                'green','burgundy','red','pink','purple','yellow','orange','silver','gold',
                'multicolor']::text[]),

  material  text,
  brand     text,
  size      text,
  formality smallint check (formality is null or formality between 1 and 5),
  season    text[] not null default '{}'
              check (season <@ array['spring','summer','autumn','winter']::text[]),

  price         numeric(10,2) check (price is null or price >= 0),
  currency      text not null default 'BGN',
  purchase_date date,

  source       text not null default 'photo' check (source in ('photo','tag','email','manual')),
  product_url  text,
  external_ref text,
  notes        text,

  ai_tags            jsonb not null default '{}'::jsonb,
  user_edited_fields text[] not null default '{}',
  archived           boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint items_rise_only_bottom check (rise is null or category = 'bottom')
);
create index items_user_idx on public.items (user_id, archived, created_at desc);
create index items_user_category_idx on public.items (user_id, category);

create trigger items_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- outfits + outfit_items
-- ---------------------------------------------------------------------------

create table public.outfits (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null default '',
  occasion         text,
  season           text[] not null default '{}'
                     check (season <@ array['spring','summer','autumn','winter']::text[]),
  source           text not null default 'manual' check (source in ('manual','ai_daily','inspo')),
  inspiration_id   uuid references public.inspirations (id) on delete set null,
  cover_image_path text,
  created_at       timestamptz not null default now()
);
create index outfits_user_idx on public.outfits (user_id, created_at desc);

create table public.outfit_items (
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  item_id   uuid not null references public.items (id) on delete cascade,
  -- позиции в конструктора, нормализирани 0..1 спрямо канваса
  x        real not null default 0.5,
  y        real not null default 0.5,
  scale    real not null default 1 check (scale > 0),
  rotation real not null default 0,
  z        int  not null default 0,
  primary key (outfit_id, item_id)
);
create index outfit_items_item_idx on public.outfit_items (item_id);

-- ---------------------------------------------------------------------------
-- wear_logs
-- ---------------------------------------------------------------------------

create table public.wear_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null default current_date,
  outfit_id  uuid references public.outfits (id) on delete set null,
  item_ids   uuid[] not null default '{}',
  created_at timestamptz not null default now()
);
create index wear_logs_user_date_idx on public.wear_logs (user_id, date desc);
create index wear_logs_item_ids_idx on public.wear_logs using gin (item_ids);

-- ---------------------------------------------------------------------------
-- wishlist
-- ---------------------------------------------------------------------------

create table public.wishlist (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  description     text not null,
  search_keywords text[] not null default '{}',
  reason          text,
  unlocks_outfits int,
  inspiration_id  uuid references public.inspirations (id) on delete set null,
  created_at      timestamptz not null default now()
);
create index wishlist_user_idx on public.wishlist (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- ai_usage (лог на токени + основа за rate limit)
-- ---------------------------------------------------------------------------

create table public.ai_usage (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date          date not null default current_date,
  function      text not null,
  model         text not null,
  input_tokens  int not null default 0,
  output_tokens int not null default 0,
  created_at    timestamptz not null default now()
);
create index ai_usage_user_created_idx on public.ai_usage (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- gmail_connections (Етап 6)
-- ---------------------------------------------------------------------------

create table public.gmail_connections (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  email                   text not null,
  refresh_token_encrypted text not null,
  last_sync_at            timestamptz,
  created_at              timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- import_candidates (Етап 6)
-- ---------------------------------------------------------------------------

create table public.import_candidates (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source     text not null check (source in ('email','tag')),
  raw        jsonb,
  parsed     jsonb,
  image_url  text,
  status     text not null default 'pending'
               check (status in ('pending','accepted','rejected','returned')),
  created_at timestamptz not null default now()
);
create index import_candidates_user_idx on public.import_candidates (user_id, status);

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.profiles          enable row level security;
alter table public.inspirations      enable row level security;
alter table public.items             enable row level security;
alter table public.outfits           enable row level security;
alter table public.outfit_items      enable row level security;
alter table public.wear_logs         enable row level security;
alter table public.wishlist          enable row level security;
alter table public.ai_usage          enable row level security;
alter table public.gmail_connections enable row level security;
alter table public.import_candidates enable row level security;

-- profiles: ключът е id (= auth.uid()). Insert става от тригера.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Стандартни "само моите" политики за таблиците с user_id.
do $$
declare t text;
begin
  foreach t in array array['inspirations','items','outfits','wear_logs','wishlist','import_candidates']
  loop
    execute format(
      'create policy %1$s_select on public.%1$I for select to authenticated using (user_id = (select auth.uid()));
       create policy %1$s_insert on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()));
       create policy %1$s_update on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
       create policy %1$s_delete on public.%1$I for delete to authenticated using (user_id = (select auth.uid()));',
      t);
  end loop;
end;
$$;

-- outfit_items: собствеността минава през outfits; и дрехата трябва да е моя.
create policy outfit_items_select on public.outfit_items for select to authenticated
  using (exists (select 1 from public.outfits o
                 where o.id = outfit_id and o.user_id = (select auth.uid())));
create policy outfit_items_insert on public.outfit_items for insert to authenticated
  with check (
    exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = (select auth.uid()))
    and exists (select 1 from public.items i where i.id = item_id and i.user_id = (select auth.uid()))
  );
create policy outfit_items_update on public.outfit_items for update to authenticated
  using (exists (select 1 from public.outfits o
                 where o.id = outfit_id and o.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = (select auth.uid()))
    and exists (select 1 from public.items i where i.id = item_id and i.user_id = (select auth.uid()))
  );
create policy outfit_items_delete on public.outfit_items for delete to authenticated
  using (exists (select 1 from public.outfits o
                 where o.id = outfit_id and o.user_id = (select auth.uid())));

-- ai_usage: чета и добавям своите; без update/delete (за да не се заобикаля rate limit-ът).
create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()));
create policy ai_usage_insert on public.ai_usage for insert to authenticated
  with check (user_id = (select auth.uid()));

-- gmail_connections: клиентът НИКОГА не вижда токена.
-- Запис/обновяване само от Edge Function със service_role (заобикаля RLS).
revoke all on public.gmail_connections from anon, authenticated;
grant select (user_id, email, last_sync_at, created_at) on public.gmail_connections to authenticated;
grant delete on public.gmail_connections to authenticated;
create policy gmail_select on public.gmail_connections for select to authenticated
  using (user_id = (select auth.uid()));
create policy gmail_delete on public.gmail_connections for delete to authenticated
  using (user_id = (select auth.uid()));

-- =============================================================================
-- Storage: private buckets, всеки файл е под папка {user_id}/...
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('items',         'items',         false, 10485760, array['image/png','image/webp','image/jpeg']),
  ('inspirations',  'inspirations',  false, 10485760, array['image/png','image/webp','image/jpeg']),
  ('outfit-covers', 'outfit-covers', false, 10485760, array['image/png','image/webp','image/jpeg'])
on conflict (id) do nothing;

create policy storage_own_select on storage.objects for select to authenticated
  using (bucket_id in ('items','inspirations','outfit-covers')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy storage_own_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('items','inspirations','outfit-covers')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy storage_own_update on storage.objects for update to authenticated
  using (bucket_id in ('items','inspirations','outfit-covers')
         and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id in ('items','inspirations','outfit-covers')
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy storage_own_delete on storage.objects for delete to authenticated
  using (bucket_id in ('items','inspirations','outfit-covers')
         and (storage.foldername(name))[1] = (select auth.uid())::text);
