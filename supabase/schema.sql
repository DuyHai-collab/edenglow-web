-- EdenSpa shared database. Run once in Supabase Dashboard > SQL Editor.
-- Never put a service_role/secret key in the React app.

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('customer', 'staff', 'admin')),
  status text not null default 'active' check (status in ('pending', 'active', 'rejected', 'cancelled')),
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  branch text not null default '',
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_edenspa_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin' and p.status = 'active'
  );
$$;

create or replace function public.create_edenspa_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
declare requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
  if requested_role not in ('customer', 'staff') then requested_role := 'customer'; end if;
  insert into public.profiles (id, role, status, name, email, phone, branch)
  values (
    new.id,
    requested_role,
    case when requested_role = 'staff' then 'pending' else 'active' end,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', new.phone, ''),
    coalesce(new.raw_user_meta_data ->> 'branch', '')
  ) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_edenspa on auth.users;
create trigger on_auth_user_created_edenspa
  after insert on auth.users for each row execute procedure public.create_edenspa_profile();

create or replace function public.review_staff_signup(target_user uuid, decision text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_edenspa_admin() then raise exception 'Admin permission required'; end if;
  if decision not in ('active', 'rejected', 'cancelled') then raise exception 'Invalid decision'; end if;
  update public.profiles set status = decision, updated_at = now()
  where id = target_user and role = 'staff' and status = 'pending';
  if not found then raise exception 'Pending staff profile not found'; end if;
end;
$$;

create or replace function public.list_available_staff()
returns table (id uuid, name text, branch text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name, p.branch from public.profiles p
  where p.role = 'staff' and p.status = 'active'
  order by p.name;
$$;

create table if not exists public.services (
  id text primary key,
  name text not null,
  category text not null,
  duration_minutes integer not null check (duration_minutes >= 10),
  price integer not null check (price > 0),
  rating numeric(2,1) not null default 5.0 check (rating between 0 and 5),
  type text not null default 'skin',
  emoji text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_services (
  staff_id uuid not null references public.profiles(id) on delete cascade,
  service_id text not null references public.services(id) on delete cascade,
  active boolean not null default true,
  primary key (staff_id, service_id)
);

create table if not exists public.staff_schedules (
  staff_id uuid primary key references public.profiles(id) on delete cascade,
  start_date date not null,
  end_date date,
  working_days integer[] not null default '{1,2,3,4,5,6}',
  working_dates date[] not null default '{}',
  start_time time not null default '09:00',
  end_time time not null default '20:00',
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  check (end_time > start_time),
  check (array_position(working_days, 7) is null)
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  staff_id uuid references public.profiles(id),
  service_id text not null,
  service_name text not null,
  staff_name text not null default '',
  customer_name text not null default '',
  appointment_date date not null,
  start_time time not null,
  duration_minutes integer not null check (duration_minutes > 0),
  price integer not null check (price >= 0),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  exclude using gist (
    staff_id with =,
    tsrange(
      (appointment_date + start_time),
      (appointment_date + start_time + make_interval(mins => duration_minutes)),
      '[)'
    ) with &&
  ) where (status <> 'cancelled')
);
create index if not exists appointments_customer_date_idx on public.appointments(customer_id, appointment_date desc);
create index if not exists appointments_staff_date_idx on public.appointments(staff_id, appointment_date desc);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_id text not null references public.services(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, service_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  staff_id uuid references public.profiles(id),
  service_id text not null,
  service_name text not null,
  staff_name text not null default '',
  user_name text not null default '',
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  user_name text not null default '',
  role text not null check (role in ('customer', 'staff', 'admin')),
  category text not null,
  contact_value text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  appointment_id uuid references public.appointments(id),
  kind text not null default 'earned' check (kind in ('earned', 'redeemed', 'voucher_used')),
  points integer not null,
  vouchers_delta integer not null default 0,
  label text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists loyalty_earned_once_idx on public.loyalty_transactions(appointment_id) where (kind = 'earned' and appointment_id is not null);

create or replace function public.award_appointment_points()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    insert into public.loyalty_transactions (user_id, appointment_id, kind, points, label)
    values (new.customer_id, new.id, 'earned', floor(new.price / 10000.0)::integer, new.service_name)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists on_appointment_completed_award_points on public.appointments;
create trigger on_appointment_completed_award_points
  after update of status on public.appointments for each row execute procedure public.award_appointment_points();

create or replace function public.redeem_edenspa_voucher()
returns void language plpgsql security definer set search_path = '' as $$
declare current_balance integer; current_vouchers integer;
begin
  select coalesce(sum(points), 0), coalesce(sum(vouchers_delta), 0)
  into current_balance, current_vouchers
  from public.loyalty_transactions where user_id = (select auth.uid());
  if current_balance < 500 then raise exception 'Need 500 points to redeem'; end if;
  insert into public.loyalty_transactions (user_id, kind, points, vouchers_delta, label)
  values ((select auth.uid()), 'redeemed', -500, 1, 'Redeemed 50,000 VND voucher');
end;
$$;

create table if not exists public.notification_reads (
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_key text not null,
  read_at timestamptz not null default now(),
  primary key (user_id, notification_key)
);

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.staff_services enable row level security;
alter table public.staff_schedules enable row level security;
alter table public.appointments enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews enable row level security;
alter table public.support_tickets enable row level security;
alter table public.loyalty_transactions enable row level security;
alter table public.notification_reads enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.is_edenspa_admin() or exists (
  select 1 from public.appointments a where a.customer_id = profiles.id and a.staff_id = (select auth.uid())
));
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant select on public.profiles to authenticated;
grant update (name, email, phone, branch, avatar_url, updated_at) on public.profiles to authenticated;

drop policy if exists services_read on public.services;
create policy services_read on public.services for select to authenticated using (active or public.is_edenspa_admin());
drop policy if exists services_admin_write on public.services;
create policy services_admin_write on public.services for all to authenticated using (public.is_edenspa_admin()) with check (public.is_edenspa_admin());

drop policy if exists staff_services_read on public.staff_services;
create policy staff_services_read on public.staff_services for select to authenticated using (true);
drop policy if exists staff_services_manage on public.staff_services;
create policy staff_services_manage on public.staff_services for all to authenticated
using (staff_id = (select auth.uid()) or public.is_edenspa_admin())
with check (staff_id = (select auth.uid()) or public.is_edenspa_admin());

drop policy if exists schedules_read on public.staff_schedules;
create policy schedules_read on public.staff_schedules for select to authenticated using (true);
drop policy if exists schedules_admin_manage on public.staff_schedules;
create policy schedules_admin_manage on public.staff_schedules for all to authenticated
using (public.is_edenspa_admin()) with check (public.is_edenspa_admin());

drop policy if exists appointments_read_related on public.appointments;
create policy appointments_read_related on public.appointments for select to authenticated
using (customer_id = (select auth.uid()) or staff_id = (select auth.uid()) or public.is_edenspa_admin());
drop policy if exists appointments_customer_book on public.appointments;
create policy appointments_customer_book on public.appointments for insert to authenticated
with check (customer_id = (select auth.uid()) and exists (
  select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'customer' and p.status = 'active'
) and exists (
  select 1 from public.profiles p where p.id = appointments.staff_id and p.role = 'staff' and p.status = 'active'
) and exists (
  select 1 from public.services s where s.id = appointments.service_id and s.active
) and exists (
  select 1 from public.staff_services ss where ss.staff_id = appointments.staff_id and ss.service_id = appointments.service_id and ss.active
));
drop policy if exists appointments_customer_cancel on public.appointments;
create policy appointments_customer_cancel on public.appointments for update to authenticated
using (customer_id = (select auth.uid()) and status in ('pending', 'confirmed'))
with check (customer_id = (select auth.uid()) and status = 'cancelled');
drop policy if exists appointments_staff_update on public.appointments;
create policy appointments_staff_update on public.appointments for update to authenticated
using (staff_id = (select auth.uid()) and status in ('pending', 'confirmed'))
with check (staff_id = (select auth.uid()) and status in ('confirmed', 'completed', 'cancelled'));
drop policy if exists appointments_admin_manage on public.appointments;
create policy appointments_admin_manage on public.appointments for all to authenticated
using (public.is_edenspa_admin()) with check (public.is_edenspa_admin());
grant select, insert on public.appointments to authenticated;
grant update (status, updated_at) on public.appointments to authenticated;

drop policy if exists favorites_own on public.favorites;
create policy favorites_own on public.favorites for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews for select to authenticated using (true);
drop policy if exists reviews_customer_create on public.reviews;
create policy reviews_customer_create on public.reviews for insert to authenticated with check (
  user_id = (select auth.uid()) and exists (
    select 1 from public.appointments a where a.id = appointment_id and a.customer_id = (select auth.uid()) and a.status = 'completed'
  )
);

drop policy if exists support_owner_read on public.support_tickets;
create policy support_owner_read on public.support_tickets for select to authenticated
using (user_id = (select auth.uid()) or public.is_edenspa_admin());
drop policy if exists support_owner_create on public.support_tickets;
create policy support_owner_create on public.support_tickets for insert to authenticated
with check (user_id = (select auth.uid()));
drop policy if exists support_admin_update on public.support_tickets;
create policy support_admin_update on public.support_tickets for update to authenticated
using (public.is_edenspa_admin()) with check (public.is_edenspa_admin());

drop policy if exists loyalty_owner_read on public.loyalty_transactions;
create policy loyalty_owner_read on public.loyalty_transactions for select to authenticated
using (user_id = (select auth.uid()) or public.is_edenspa_admin());

drop policy if exists notification_reads_own on public.notification_reads;
create policy notification_reads_own on public.notification_reads for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on function public.review_staff_signup(uuid, text) from public, anon;
grant execute on function public.review_staff_signup(uuid, text) to authenticated;
revoke all on function public.list_available_staff() from public, anon;
grant execute on function public.list_available_staff() to authenticated;
revoke all on function public.redeem_edenspa_voucher() from public, anon;
grant execute on function public.redeem_edenspa_voucher() to authenticated;
