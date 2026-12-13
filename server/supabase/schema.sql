-- 1. PROFILES (extends auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  name text not null default '',
  timezone text not null default 'UTC',
  avatar_style text not null default 'classic_smile',
  profile_completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. CUSTOM 421x421 STATUS AVATARS (URLs pointing to Supabase Storage)
create table public.user_status_avatars (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  style_id text not null,
  status_id text not null check (status_id in ('free','busy','in_a_meeting','asleep','needs_a_call_now')),
  image_url text not null,
  unique (user_id, style_id, status_id)
);

-- 3. SPACES & MEMBERS (max 2 members)
create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null,
  status text not null default 'pending' check (status in ('pending','active')),
  created_at timestamptz not null default now()
);

create table public.space_members (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('creator','member')),
  joined_at timestamptz not null default now(),
  unique (space_id, user_id),
  unique (user_id) -- 1 active space per user
);

-- 4. LIVE STATUS
create table public.user_live_status (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  space_id uuid not null references public.spaces(id) on delete cascade,
  status text not null default 'free' check (status in ('free','busy','in_a_meeting','asleep','needs_a_call_now')),
  note text not null default '',
  duration_mode text not null default 'indefinite' check (duration_mode in ('indefinite','custom_time')),
  custom_until_time text, -- 'HH:MM'
  active_until timestamptz,
  previous_status text,
  updated_at timestamptz not null default now()
);

-- 5. CALENDAR AVAILABILITY, ITINERARIES & DAY PLANS
create table public.day_availability (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  status text not null default 'free' check (status in ('free','partly_free','busy')),
  free_from text not null default '',
  until_time text not null default '',
  unique (space_id, user_id, date)
);

create table public.itineraries (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  title text not null,
  start_date date not null,
  end_date date not null,
  accent text not null default '#FF6B4A',
  created_at timestamptz not null default now()
);

create table public.day_plans (
  id uuid primary key default gen_random_uuid(),
  itinerary_id uuid not null references public.itineraries(id) on delete cascade,
  space_id uuid not null references public.spaces(id) on delete cascade,
  date date not null,
  time text not null default '12:00',
  title text not null
);

-- 6. COUNTDOWNS
create table public.countdowns (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  target_date timestamptz not null,
  category text not null default 'Meeting',
  scope text not null default 'Shared' check (scope in ('Shared','Personal')),
  is_revealed boolean not null default false,
  repeat_yearly boolean not null default false,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. BOOKMARK FOLDERS & ITEMS
create table public.bookmark_folders (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  icon text not null default 'Folder',
  is_private boolean not null default false,
  is_revealed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.bookmark_items (
  id uuid primary key default gen_random_uuid(),
  folder_id uuid not null references public.bookmark_folders(id) on delete cascade,
  space_id uuid not null references public.spaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  url text not null default '',
  domain text not null default '',
  note text not null default '',
  status text not null default 'Idea' check (status in ('Idea','Planned','Done')),
  planned_date text not null default '',
  is_in boolean not null default false,
  created_at timestamptz not null default now()
);