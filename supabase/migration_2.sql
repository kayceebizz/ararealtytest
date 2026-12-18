-- Step 2: photos. Run once in Supabase > SQL Editor.
create table property_images (
  id bigserial primary key, property_id bigint not null references properties on delete cascade,
  path text not null, position int default 0, is_cover boolean default false, created_at timestamptz default now());
create index on property_images (property_id);
alter table property_images enable row level security;
-- Anyone who can see a property can see its photos (the properties policies still apply).
create policy "see images of visible properties" on property_images for select
  using (exists (select 1 from properties p where p.id = property_id));
create policy "staff add images" on property_images for insert
  with check (exists (select 1 from properties p where p.id = property_id and (is_admin() or has_society(p.society_id))));
create policy "staff edit images" on property_images for update
  using (exists (select 1 from properties p where p.id = property_id and (is_admin() or has_society(p.society_id))));
create policy "staff remove images" on property_images for delete
  using (exists (select 1 from properties p where p.id = property_id and (is_admin() or has_society(p.society_id))));

insert into storage.buckets (id, name, public) values ('property-images','property-images', true) on conflict do nothing;
create policy "public reads photos" on storage.objects for select using (bucket_id = 'property-images');
create policy "staff upload photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'property-images' and exists (select 1 from properties p
    where p.id = ((storage.foldername(name))[1])::bigint and (is_admin() or has_society(p.society_id))));
