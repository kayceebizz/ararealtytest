-- Repair: permissions + a safe way for the app to read your own profile.
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
create or replace function my_profile() returns setof profiles language sql stable security definer set search_path=public as
$$ select * from profiles where id = auth.uid() $$;
grant execute on function my_profile() to authenticated;
notify pgrst, 'reload schema';
