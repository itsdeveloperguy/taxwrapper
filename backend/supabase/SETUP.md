# Tax Wrapper backend (Supabase) setup

This replaces browser-only storage with a real database and real logins.
Nothing here contains secrets. The anon key is meant to be public; the service-role key must never be put in the website.

## 1. Create the project (about 5 minutes)
1. Go to supabase.com, sign in, **New project**. Choose a region near India (Mumbai) and set a database password. Save it.
2. **Authentication > Providers > Email**: turn **off** "Confirm email" (users are created by the admin).
3. **SQL Editor > New query**: paste all of `schema.sql`, press **Run**.

## 2. Create the first admin
1. **Authentication > Users > Add user > Create new user**. Email `admin@users.taxwrapper.in`, a strong password (not "MA"), tick "Auto Confirm User".
2. In **SQL Editor** run the last statement of `schema.sql` (the commented `insert into public.profiles ...`, without the `--`).

## 3. Deploy the admin function
Install the Supabase CLI, then in this folder:
```
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy admin-users
```
(`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided to the function automatically.)

## 4. Send me two values
**Project Settings > API**: the **Project URL** and the **anon public** key. Do not send the service_role key or the database password.
With those I connect the website: login, the admin dashboard, saved invoices and saved parties.

## What is protected
- Passwords are handled by Supabase Auth (hashed server-side), not by the website.
- Row Level Security: users read and change only their own invoices and parties; admins see all. This is enforced by the database, so it holds even if someone edits the page's JavaScript.
- Users cannot change their own role or permissions. Only the admin function can create, disable, delete users or reset passwords.
