# ARA Realty: handover
1. Supabase > SQL Editor > paste supabase/setup.sql > Run (safe to run again).
2. Vercel > Environment Variables: see .env.example (SUPABASE_SERVICE_ROLE_KEY goes ONLY in Vercel). Redeploy.
3. Supabase > Authentication > turn OFF "Allow new users to sign up".
4. Open /admin, log in. If it says you are not Super Admin, click "Make me Super Admin".

If "Make me Super Admin" says another Super Admin exists and you cannot use that account, run this in the Supabase SQL Editor with YOUR login email:
update profiles set role='super_admin', active=true where id=(select id from auth.users where email='YOUR-EMAIL');
