-- Veřejná poděkování pouze s výslovným souhlasem autora.
alter table public.reviews
  add column if not exists public_visible boolean not null default false;

drop policy if exists "reviews_public_visible_read" on public.reviews;
create policy "reviews_public_visible_read"
on public.reviews for select to anon, authenticated
using (public_visible = true);

grant select on public.reviews to anon;
grant select on public.reviews to authenticated;
