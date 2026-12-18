# ARA Realty: setup guide (Phase 1)
1. SUPABASE: supabase.com > New project (region: Mumbai). Wait ~2 min.
2. SQL Editor > New query > paste all of supabase/schema.sql > Run.
3. Authentication > Users > Add user > "Create new user". Use your email + a strong password, tick "Auto Confirm User".
   Then SQL Editor, run the last (commented) line of schema.sql with your email, without the leading "--".
4. Settings > API: copy "Project URL" and the "anon public" key.
5. GITHUB: github.com > New repository (private). "uploading an existing file" > drag in all files from the UNZIPPED folder (not the zip itself) > Commit.
6. VERCEL: vercel.com > Add New > Project > import the repo. Under Environment Variables add:
   NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_WHATSAPP (918619577564). Click Deploy.
6b. SUPABASE again: SQL Editor > paste supabase/migration_2.sql > Run (this enables photos).
7. Open your-site.vercel.app/admin, log in, add a property with "Publish now". It appears on the home page.
Never paste the "service_role" key anywhere.
