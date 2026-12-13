-- Helper: get current user's space_id
create or replace function public.my_space_id()
returns uuid language sql stable security definer as $$
  select space_id from public.space_members where user_id = auth.uid() limit 1;
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.user_status_avatars enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.user_live_status enable row level security;
alter table public.day_availability enable row level security;
alter table public.itineraries enable row level security;
alter table public.day_plans enable row level security;
alter table public.countdowns enable row level security;
alter table public.bookmark_folders enable row level security;
alter table public.bookmark_items enable row level security;

-- Example Space-scoped RLS (apply similar pattern to itineraries, day_plans, countdowns)
create policy "Space members read space data" on public.itineraries
  for all using (space_id = public.my_space_id())
  with check (space_id = public.my_space_id());

create policy "Read visible countdowns" on public.countdowns
  for select using (
    space_id = public.my_space_id()
    and (scope = 'Shared' or created_by = auth.uid() or is_revealed = true)
  );

-- Surprise folder protection: partner cannot see items until revealed
create policy "Read visible bookmark items" on public.bookmark_items
  for select using (
    space_id = public.my_space_id()
    and (
      created_by = auth.uid()
      or exists (
        select 1 from public.bookmark_folders f
        where f.id = folder_id and (f.is_private = false or f.is_revealed = true)
      )
    )
  );

-- Atomic join_space RPC (enforces max 2 members)
create or replace function public.join_space(p_code text)
returns uuid language plpgsql security definer as $$
declare
  v_space_id uuid;
  v_count int;
begin
  select id into v_space_id from public.spaces
  where invite_code = upper(trim(p_code)) for update;

  if v_space_id is null then
    raise exception 'Invalid invite code';
  end if;

  select count(*) into v_count from public.space_members where space_id = v_space_id;
  if v_count >= 2 then
    raise exception 'Space already has 2 members';
  end if;

  insert into public.space_members (space_id, user_id, role)
  values (v_space_id, auth.uid(), 'member');

  update public.spaces set status = 'active' where id = v_space_id;
  return v_space_id;
end;
$$;

-- Ensure service_role and authenticated roles have table privileges
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
