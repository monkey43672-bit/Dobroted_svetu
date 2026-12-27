-- Soukroma hlaseni podezrelych prispevku
create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.help_posts(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 1000),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

alter table public.post_reports enable row level security;
revoke all on public.post_reports from anon, authenticated;
grant insert, select, update on public.post_reports to authenticated;

drop policy if exists "members_create_own_post_reports" on public.post_reports;
create policy "members_create_own_post_reports"
on public.post_reports for insert to authenticated
with check (reporter_id = auth.uid());

drop policy if exists "members_read_own_post_reports" on public.post_reports;
create policy "members_read_own_post_reports"
on public.post_reports for select to authenticated
using (reporter_id = auth.uid());

drop policy if exists "admins_read_post_reports" on public.post_reports;
create policy "admins_read_post_reports"
on public.post_reports for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "admins_update_post_reports" on public.post_reports;
create policy "admins_update_post_reports"
on public.post_reports for update to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create index if not exists post_reports_created_at_idx on public.post_reports(created_at desc);
create index if not exists post_reports_post_id_idx on public.post_reports(post_id);
