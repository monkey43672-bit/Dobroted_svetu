-- DOBROKRUH: automatické zveřejnění nových nabídek a žádostí
-- Nové příspěvky mohou členové vložit rovnou jako approved.
-- Stávající pravidla pro čtení, úpravy a moderování zůstávají zachována.

grant insert on table public.help_posts to authenticated;

drop policy if exists "members_create_auto_approved_posts" on public.help_posts;
create policy "members_create_auto_approved_posts"
on public.help_posts
for insert
to authenticated
with check (
  user_id = auth.uid()
  and status = 'approved'
);
