-- ARA Realty: COMPLETE setup. Safe to run more than once. Paste all into Supabase > SQL Editor > Run.
create table if not exists profiles (id uuid primary key references auth.users on delete cascade, full_name text,
  role text not null default 'staff' check (role in ('super_admin','staff')), active boolean not null default true, created_at timestamptz default now());
create table if not exists societies (id bigserial primary key, name text not null unique, slug text not null unique,
  overview text, location text, active boolean not null default true, created_at timestamptz default now());
create table if not exists staff_societies (staff_id uuid references profiles on delete cascade, society_id bigint references societies on delete cascade, primary key (staff_id, society_id));
create table if not exists properties (id bigserial primary key, code text generated always as ('ARA-' || lpad(id::text, 5, '0')) stored unique,
  title text not null, purpose text not null check (purpose in ('sale','rent')), category text not null check (category in ('residential','commercial')),
  property_type text not null, society_id bigint not null references societies, advertised_price numeric, bhk int, area_sqft numeric, description text, manager_name text,
  status text not null default 'draft' check (status in ('draft','published','sold','rented','on_hold','withdrawn','archived')),
  created_by uuid references profiles, created_at timestamptz default now(), deleted_at timestamptz);
create index if not exists properties_soc_idx on properties (society_id, status);
create table if not exists property_private (property_id bigint primary key references properties, owner_name text, owner_phone text, owner_asking_price numeric, internal_notes text);
create table if not exists activity_log (id bigserial primary key, actor uuid, action text, entity text, entity_id text, detail jsonb, at timestamptz default now());
create table if not exists leads (id bigserial primary key, customer_name text, phone text, property_id bigint references properties, assigned_to uuid references profiles,
  status text default 'new', follow_up date, notes text, created_at timestamptz default now());
create table if not exists property_images (id bigserial primary key, property_id bigint not null references properties on delete cascade, path text not null,
  position int default 0, is_cover boolean default false, created_at timestamptz default now());

create or replace function is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='super_admin' and active) $$;
create or replace function has_society(sid bigint) returns boolean language sql security definer stable set search_path=public as
$$ select exists(select 1 from staff_societies ss join profiles p on p.id=ss.staff_id where ss.staff_id=auth.uid() and ss.society_id=sid and p.active) $$;

-- Every new login gets a profile. The very first account becomes Super Admin.
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into profiles (id, full_name, role) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email),
    case when not exists (select 1 from profiles where role='super_admin') then 'super_admin' else 'staff' end) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
-- Existing logins: create profiles, and make the oldest one Super Admin if none exists.
insert into profiles (id, full_name) select id, email from auth.users on conflict do nothing;
update profiles set role='super_admin' where id = (select id from profiles order by created_at limit 1) and not exists (select 1 from profiles where role='super_admin');

alter table profiles enable row level security; alter table societies enable row level security; alter table staff_societies enable row level security;
alter table properties enable row level security; alter table property_private enable row level security; alter table activity_log enable row level security;
alter table leads enable row level security; alter table property_images enable row level security;
do $$ declare r record; begin for r in select policyname, tablename from pg_policies where schemaname='public' loop execute format('drop policy %I on public.%I', r.policyname, r.tablename); end loop; end $$;

create policy "own profile" on profiles for select using (id=auth.uid() or is_admin());
create policy "admin manages profiles" on profiles for all using (is_admin()) with check (is_admin());
create policy "public sees active societies" on societies for select using (active or is_admin());
create policy "admin manages societies" on societies for all using (is_admin()) with check (is_admin());
create policy "see assignments" on staff_societies for select using (staff_id=auth.uid() or is_admin());
create policy "admin manages assignments" on staff_societies for all using (is_admin()) with check (is_admin());
create policy "public sees live properties" on properties for select using (status in ('published','sold','rented') and deleted_at is null);
create policy "staff see own societies" on properties for select using (is_admin() or has_society(society_id));
create policy "staff add in own societies" on properties for insert with check (is_admin() or has_society(society_id));
create policy "staff edit in own societies" on properties for update using (is_admin() or has_society(society_id));
create policy "admin deletes" on properties for delete using (is_admin());
create policy "admin reads log" on activity_log for select using (is_admin());
create policy "admin manages leads" on leads for all using (is_admin()) with check (is_admin());
create policy "staff see assigned leads" on leads for select using (assigned_to=auth.uid());
create policy "see images of visible properties" on property_images for select using (exists (select 1 from properties p where p.id=property_id));
create policy "staff add images" on property_images for insert with check (exists (select 1 from properties p where p.id=property_id and (is_admin() or has_society(p.society_id))));
create policy "staff edit images" on property_images for update using (exists (select 1 from properties p where p.id=property_id and (is_admin() or has_society(p.society_id))));
create policy "staff remove images" on property_images for delete using (exists (select 1 from properties p where p.id=property_id and (is_admin() or has_society(p.society_id))));

insert into storage.buckets (id, name, public) values ('property-images','property-images', true) on conflict do nothing;
drop policy if exists "public reads photos" on storage.objects; drop policy if exists "staff upload photos" on storage.objects;
create policy "public reads photos" on storage.objects for select using (bucket_id='property-images');
create policy "staff upload photos" on storage.objects for insert to authenticated with check (bucket_id='property-images' and exists
  (select 1 from properties p where p.id=((storage.foldername(name))[1])::bigint and (is_admin() or has_society(p.society_id))));

insert into societies (name, slug) values ('DLF Garden City','dlf-garden-city'),('Spaze Privy The Address','spaze-privy-the-address'),('Raheja Navodaya','raheja-navodaya'),
('SARE Homes','sare-homes'),('Shanti Vihar','shanti-vihar'),('Signature Global Orchard Avenue','signature-global-orchard-avenue'),('Signature Global The Roselia','signature-global-the-roselia'),
('Signature Global Proxima','signature-global-proxima'),('Pyramid Elite','pyramid-elite'),('MRG Balcony','mrg-balcony'),('ROF Amaltas','rof-amaltas'),('GLS Avenue 51','gls-avenue-51'),
('ROF Ananda','rof-ananda'),('Ramsons Kshitij','ramsons-kshitij'),('M3M Soulitude','m3m-soulitude') on conflict (slug) do nothing;

-- ===== Step 3: owner, tenant, financial records, permissions, history =====
alter table profiles add column if not exists can_view_owner boolean not null default false;
alter table profiles add column if not exists can_view_tenant boolean not null default false;
alter table profiles add column if not exists can_view_financials boolean not null default false;
alter table property_private add column if not exists alt_phone text;
alter table property_private add column if not exists whatsapp text;
alter table property_private add column if not exists email text;
alter table property_private add column if not exists ownership_verified boolean default false;
create table if not exists tenancies (id bigserial primary key, property_id bigint not null references properties, tenant_name text not null, phone text, email text,
  move_in date, lease_start date, lease_end date, move_out date, monthly_rent numeric, security_deposit numeric, is_current boolean not null default true, notes text, created_at timestamptz default now());
create index if not exists tenancies_prop_idx on tenancies (property_id);
create table if not exists property_financials (property_id bigint primary key references properties, final_value numeric, rent_amount numeric, security_deposit numeric,
  maintenance numeric, brokerage numeric, commission_agreed numeric, commission_received numeric, notes text);
alter table tenancies enable row level security; alter table property_financials enable row level security;

create or replace function can_see(sid bigint, kind text) returns boolean language sql security definer stable set search_path=public as
$$ select is_admin() or exists(select 1 from staff_societies ss join profiles p on p.id=ss.staff_id where ss.staff_id=auth.uid() and ss.society_id=sid and p.active
   and case kind when 'owner' then p.can_view_owner when 'tenant' then p.can_view_tenant else p.can_view_financials end) $$;
create policy "owner data by permission" on property_private for all
  using (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'owner')))
  with check (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'owner')));
create policy "tenant data by permission" on tenancies for all
  using (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'tenant')))
  with check (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'tenant')));
create policy "financials by permission" on property_financials for all
  using (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'financial')))
  with check (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'financial')));

-- Automatic history (the database writes it, so nobody can skip it). Private values are never copied into the log.
create or replace function log_change() returns trigger language plpgsql security definer set search_path=public as $$
declare pid text; d jsonb := '{}'::jsonb;
begin
  pid := case when tg_table_name='properties' then new.id::text else to_jsonb(new)->>'property_id' end;
  if tg_table_name='properties' and tg_op='UPDATE' then
    if new.status is distinct from old.status then d := d || jsonb_build_object('status', jsonb_build_array(old.status, new.status)); end if;
    if new.advertised_price is distinct from old.advertised_price then d := d || jsonb_build_object('price', jsonb_build_array(old.advertised_price, new.advertised_price)); end if;
    if new.manager_name is distinct from old.manager_name then d := d || jsonb_build_object('manager', jsonb_build_array(old.manager_name, new.manager_name)); end if;
    if d = '{}'::jsonb then return new; end if;
  end if;
  if tg_table_name='tenancies' then d := jsonb_build_object('tenant', new.tenant_name, 'current', new.is_current); end if;
  insert into activity_log (actor, action, entity, entity_id, detail) values (auth.uid(), lower(tg_op), tg_table_name, pid, d);
  return new;
end $$;
drop trigger if exists log_properties on properties; create trigger log_properties after insert or update on properties for each row execute function log_change();
drop trigger if exists log_tenancies on tenancies; create trigger log_tenancies after insert or update on tenancies for each row execute function log_change();
drop trigger if exists log_private on property_private; create trigger log_private after insert or update on property_private for each row execute function log_change();
drop trigger if exists log_fin on property_financials; create trigger log_fin after insert or update on property_financials for each row execute function log_change();

-- ===== Step 4: property-type specs, documents, self-service admin claim, assignment history =====
alter table properties add column if not exists specs jsonb not null default '{}'::jsonb;
create table if not exists property_documents (id bigserial primary key, property_id bigint not null references properties, path text not null, name text,
  uploaded_by uuid default auth.uid(), created_at timestamptz default now());
alter table property_documents enable row level security;
create policy "docs read" on property_documents for select using (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'owner')));
create policy "docs add" on property_documents for insert with check (exists(select 1 from properties p where p.id=property_id and can_see(p.society_id,'owner')));
create policy "docs remove admin" on property_documents for delete using (is_admin());
insert into storage.buckets (id, name, public) values ('property-docs','property-docs', false) on conflict do nothing;
drop policy if exists "docs storage read" on storage.objects; drop policy if exists "docs storage add" on storage.objects; drop policy if exists "docs storage remove" on storage.objects; drop policy if exists "staff delete photos" on storage.objects;
create policy "docs storage read" on storage.objects for select to authenticated using (bucket_id='property-docs' and exists(select 1 from properties p where p.id=((storage.foldername(name))[1])::bigint and can_see(p.society_id,'owner')));
create policy "docs storage add" on storage.objects for insert to authenticated with check (bucket_id='property-docs' and exists(select 1 from properties p where p.id=((storage.foldername(name))[1])::bigint and can_see(p.society_id,'owner')));
create policy "docs storage remove" on storage.objects for delete to authenticated using (bucket_id='property-docs' and is_admin());
create policy "staff delete photos" on storage.objects for delete to authenticated using (bucket_id='property-images' and exists(select 1 from properties p where p.id=((storage.foldername(name))[1])::bigint and (is_admin() or has_society(p.society_id))));

-- If no Super Admin exists yet, the logged-in user can claim the role from the admin page.
create or replace function claim_super_admin() returns text language plpgsql security definer set search_path=public as $$
declare who text;
begin
  if auth.uid() is null then return 'Please log in first.'; end if;
  select full_name into who from profiles where role='super_admin' and active limit 1;
  if who is not null then return 'A Super Admin already exists (' || who || '). Log in with that account.'; end if;
  insert into profiles (id, full_name, role, active) values (auth.uid(), 'Administrator', 'super_admin', true)
    on conflict (id) do update set role='super_admin', active=true;
  return 'You are now the Super Admin. Reload the page.';
end $$;
grant execute on function claim_super_admin() to authenticated;

create or replace function log_assign() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into activity_log (actor, action, entity, entity_id, detail) values (auth.uid(), lower(tg_op), 'staff_societies', coalesce(new.staff_id, old.staff_id)::text,
    jsonb_build_object('society_id', coalesce(new.society_id, old.society_id)));
  return coalesce(new, old);
end $$;
drop trigger if exists log_assign_trg on staff_societies;
create trigger log_assign_trg after insert or delete on staff_societies for each row execute function log_assign();
-- Repair: permissions + a safe way for the app to read your own profile.
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
create or replace function my_profile() returns setof profiles language sql stable security definer set search_path=public as
$$ select * from profiles where id = auth.uid() $$;
grant execute on function my_profile() to authenticated;
notify pgrst, 'reload schema';
