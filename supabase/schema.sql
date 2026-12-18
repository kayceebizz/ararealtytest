-- ARA Realty: Phase 1 schema. Paste into Supabase > SQL Editor > Run.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text, role text not null default 'staff' check (role in ('super_admin','staff')),
  active boolean not null default true, created_at timestamptz default now());
create table societies (
  id bigserial primary key, name text not null unique, slug text not null unique,
  overview text, location text, active boolean not null default true, created_at timestamptz default now());
create table staff_societies (
  staff_id uuid references profiles on delete cascade, society_id bigint references societies on delete cascade,
  primary key (staff_id, society_id));
create table properties (
  id bigserial primary key,
  code text generated always as ('ARA-' || lpad(id::text, 5, '0')) stored unique,
  title text not null, purpose text not null check (purpose in ('sale','rent')),
  category text not null check (category in ('residential','commercial')),
  property_type text not null, society_id bigint not null references societies,
  advertised_price numeric, bhk int, area_sqft numeric, description text, manager_name text,
  status text not null default 'draft' check (status in ('draft','published','sold','rented','on_hold','withdrawn','archived')),
  created_by uuid references profiles, created_at timestamptz default now(), deleted_at timestamptz);
create index on properties (society_id, status);
-- Confidential data lives in its own table; the public can never read it.
create table property_private (
  property_id bigint primary key references properties, owner_name text, owner_phone text,
  owner_asking_price numeric, internal_notes text);
create table activity_log (
  id bigserial primary key, actor uuid, action text, entity text, entity_id text, detail jsonb, at timestamptz default now());
create table leads (
  id bigserial primary key, customer_name text, phone text, property_id bigint references properties,
  assigned_to uuid references profiles, status text default 'new', follow_up date, notes text, created_at timestamptz default now());

create function is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='super_admin' and active) $$;
create function has_society(sid bigint) returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from staff_societies ss join profiles p on p.id=ss.staff_id
   where ss.staff_id=auth.uid() and ss.society_id=sid and p.active) $$;

alter table profiles enable row level security; alter table societies enable row level security;
alter table staff_societies enable row level security; alter table properties enable row level security;
alter table property_private enable row level security; alter table activity_log enable row level security;
alter table leads enable row level security;

create policy "own profile" on profiles for select using (id=auth.uid() or is_admin());
create policy "admin manages profiles" on profiles for all using (is_admin()) with check (is_admin());
create policy "public sees active societies" on societies for select using (active or is_admin());
create policy "admin manages societies" on societies for all using (is_admin()) with check (is_admin());
create policy "see assignments" on staff_societies for select using (staff_id=auth.uid() or is_admin());
create policy "admin manages assignments" on staff_societies for all using (is_admin()) with check (is_admin());
create policy "public sees live properties" on properties for select
  using (status in ('published','sold','rented') and deleted_at is null);
create policy "staff see own societies" on properties for select using (is_admin() or has_society(society_id));
create policy "staff add in own societies" on properties for insert with check (is_admin() or has_society(society_id));
create policy "staff edit in own societies" on properties for update using (is_admin() or has_society(society_id));
create policy "admin deletes" on properties for delete using (is_admin());
create policy "private for admin and assigned staff" on property_private for all
  using (is_admin() or exists(select 1 from properties p where p.id=property_id and has_society(p.society_id)))
  with check (is_admin() or exists(select 1 from properties p where p.id=property_id and has_society(p.society_id)));
create policy "admin reads log" on activity_log for select using (is_admin());
create policy "admin manages leads" on leads for all using (is_admin()) with check (is_admin());
create policy "staff see assigned leads" on leads for select using (assigned_to=auth.uid());

insert into societies (name, slug) values
('DLF Garden City','dlf-garden-city'),('Spaze Privy The Address','spaze-privy-the-address'),('Raheja Navodaya','raheja-navodaya'),
('SARE Homes','sare-homes'),('Shanti Vihar','shanti-vihar'),('Signature Global Orchard Avenue','signature-global-orchard-avenue'),
('Signature Global The Roselia','signature-global-the-roselia'),('Signature Global Proxima','signature-global-proxima'),
('Pyramid Elite','pyramid-elite'),('MRG Balcony','mrg-balcony'),('ROF Amaltas','rof-amaltas'),('GLS Avenue 51','gls-avenue-51'),
('ROF Ananda','rof-ananda'),('Ramsons Kshitij','ramsons-kshitij'),('M3M Soulitude','m3m-soulitude');

-- AFTER you create your login user (Guide step 3), run this with YOUR email:
-- insert into profiles (id, full_name, role) select id, 'Amar', 'super_admin' from auth.users where email='amar@ararealty.com';
