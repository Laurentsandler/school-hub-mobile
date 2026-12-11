# School Hub Mobile

Mobile companion web dashboard for **School Hub**, backed by Supabase Auth, Row Level Security, and private Storage so you can check your classes, schedule, homework, AI study guides, practice quizzes, and scanned PDFs from your phone away from home.

## Live URL

- GitHub Pages: `https://laurentsandler.github.io/school-hub-mobile/`

## Security Architecture

- Zero secrets or service keys in this repository; only the public Supabase project URL and public publishable key are configured.
- Every Postgres table and the `schoolhub-scans` storage bucket enforce `TO authenticated` and `((select auth.uid()) = user_id)` Row Level Security policies (`REVOKE ALL FROM anon`).
- Auth tokens and fetched data stay strictly in JS memory (`0` `localStorage` / `sessionStorage`) with strict Content-Security-Policy and zero `innerHTML`.

## First-Time Supabase Auth Setup

1. Apply `supabase/migrations/0001_schoolhub_schema.sql` (already applied on project `ndgiflhzwemcpfopucwh`).
2. In **Supabase Dashboard -> Authentication -> Users -> Add user**, create your single account with **Auto Confirm User** checked.
3. In **Authentication -> Sign In / Providers -> User Signups**, toggle **Allow new users to sign up** OFF so nobody else can register.
4. Enter the same email & password in your Linux School Hub **Settings -> 4c. Cloud Sync** panel and on this mobile page.
