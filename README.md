# ARA Realty
1. Supabase > SQL Editor > paste supabase/setup.sql > Run. (Safe to run again.)
2. Vercel > Settings > Environment Variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_WHATSAPP=918619577564,
   and SUPABASE_SERVICE_ROLE_KEY (Supabase > Settings > API > service_role; keep it ONLY here, never in code or GitHub). Redeploy.
3. Supabase > Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
4. Open /admin and log in.
