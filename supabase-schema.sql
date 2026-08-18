-- 선전 졸업여행 앱 Supabase Schema

-- 1. Enable UUID Extension
create extension if not exists "uuid-ossp";

-- 2. Places Table
create table places (
  id uuid primary key default gen_random_uuid(),
  amap_id text unique,
  name_zh text not null,
  pinyin text,
  name_ko text not null,
  address_zh text not null,
  latitude double precision not null,
  longitude double precision not null,
  main_category text not null check (main_category in ('식사', '주전부리', '액티비티')),
  sub_category text not null,
  visit_date date,
  time_slot text check (time_slot in ('오전', '오후', '늦은밤', '일정 무관')),
  memo text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Crew Members Table
create table crew_members (
  id uuid primary key default gen_random_uuid(),
  place_id uuid references places(id) on delete cascade not null,
  nickname text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Performance Indexes
create index idx_places_amap_id on places(amap_id);
create index idx_places_visit_date on places(visit_date);
create index idx_places_main_category on places(main_category);
create index idx_crew_members_place_id on crew_members(place_id);

-- 5. Enable Realtime Replication
alter publication supabase_realtime add table places;
alter publication supabase_realtime add table crew_members;

-- 6. Row Level Security (optional: allow anonymous read/write)
alter table places enable row level security;
alter table crew_members enable row level security;

create policy "Anyone can read places" on places for select using (true);
create policy "Anyone can insert places" on places for insert with check (true);
create policy "Anyone can read crew" on crew_members for select using (true);
create policy "Anyone can insert crew" on crew_members for insert with check (true);
create policy "Anyone can delete crew" on crew_members for delete using (true);
