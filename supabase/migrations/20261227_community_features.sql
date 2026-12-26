-- DOBROKRUCH: zprávy, upozornění, hodnocení a poloha příspěvků
-- Spusťte celý soubor v Supabase SQL Editoru projektu DOBROTED SVĚTU.

create extension if not exists pgcrypto;

alter table public.help_posts
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  post_id bigint not null references public.help_posts(id) on delete cascade,
  participant_one uuid not null references auth.users(id) on delete cascade,
  participant_two uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint conversations_distinct_people check (participant_one <> participant_two),
  constraint conversations_pair_order check (participant_one < participant_two),
  constraint conversations_post_pair_unique unique (post_id, participant_one, participant_two)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists messages_conversation_created_idx
  on public.messages(conversation_id, created_at);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('message', 'review', 'post_status')),
  title text not null,
  body text not null,
  post_id bigint references public.help_posts(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists notifications_user_created_idx
  on public.notifications(user_id, created_at desc);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  post_id bigint not null references public.help_posts(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  reviewee_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  constraint reviews_no_self check (reviewer_id <> reviewee_id),
  constraint reviews_once_per_post unique (post_id, reviewer_id)
);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "conversation_participants_read" on public.conversations;
create policy "conversation_participants_read" on public.conversations
for select to authenticated
using (auth.uid() in (participant_one, participant_two));

drop policy if exists "message_participants_read" on public.messages;
create policy "message_participants_read" on public.messages
for select to authenticated
using (exists (
  select 1 from public.conversations c
  where c.id = conversation_id and auth.uid() in (c.participant_one, c.participant_two)
));

drop policy if exists "message_sender_insert" on public.messages;
create policy "message_sender_insert" on public.messages
for insert to authenticated
with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id and auth.uid() in (c.participant_one, c.participant_two)
  )
);

drop policy if exists "message_recipient_mark_read" on public.messages;
create policy "message_recipient_mark_read" on public.messages
for update to authenticated
using (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id and auth.uid() in (c.participant_one, c.participant_two)
  )
)
with check (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id and auth.uid() in (c.participant_one, c.participant_two)
  )
);

drop policy if exists "notification_owner_read" on public.notifications;
create policy "notification_owner_read" on public.notifications
for select to authenticated using (user_id = auth.uid());

drop policy if exists "notification_owner_update" on public.notifications;
create policy "notification_owner_update" on public.notifications
for update to authenticated using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "review_public_read" on public.reviews;
create policy "review_public_read" on public.reviews
for select to anon, authenticated using (true);

drop policy if exists "review_conversation_participant_insert" on public.reviews;
create policy "review_conversation_participant_insert" on public.reviews
for insert to authenticated
with check (
  reviewer_id = auth.uid()
  and exists (
    select 1
    from public.conversations c
    join public.messages m on m.conversation_id = c.id
    where c.post_id = reviews.post_id
      and auth.uid() in (c.participant_one, c.participant_two)
      and reviews.reviewee_id in (c.participant_one, c.participant_two)
      and reviews.reviewee_id <> auth.uid()
  )
);

grant select on public.conversations to authenticated;
grant select, insert, update on public.messages to authenticated;
grant select, update on public.notifications to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;

create or replace function public.dobrokruh_start_conversation(p_post_id bigint)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  post_owner uuid;
  a uuid;
  b uuid;
  result_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Pro zahájení konverzace se přihlaste.';
  end if;

  select user_id into post_owner
  from public.help_posts
  where id = p_post_id and status = 'approved';

  if post_owner is null then
    raise exception 'Příspěvek už není dostupný.';
  end if;

  if post_owner = auth.uid() then
    raise exception 'U vlastního příspěvku není možné zahájit konverzaci.';
  end if;

  a := least(auth.uid(), post_owner);
  b := greatest(auth.uid(), post_owner);

  insert into public.conversations(post_id, participant_one, participant_two)
  values (p_post_id, a, b)
  on conflict (post_id, participant_one, participant_two)
  do update set post_id = excluded.post_id
  returning id into result_id;

  return result_id;
end;
$$;

revoke all on function public.dobrokruh_start_conversation(bigint) from public;
grant execute on function public.dobrokruh_start_conversation(bigint) to authenticated;

create or replace function public.dobrokruh_notify_new_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  recipient uuid;
begin
  select case when participant_one = new.sender_id then participant_two else participant_one end
  into recipient
  from public.conversations
  where id = new.conversation_id;

  insert into public.notifications(user_id, actor_id, kind, title, body, conversation_id)
  values (recipient, new.sender_id, 'message', 'Nová zpráva', 'Přišla vám nová soukromá zpráva.', new.conversation_id);

  return new;
end;
$$;

drop trigger if exists dobrokruh_message_notification on public.messages;
create trigger dobrokruh_message_notification
after insert on public.messages
for each row execute function public.dobrokruh_notify_new_message();

create or replace function public.dobrokruh_notify_post_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status and new.user_id is not null then
    insert into public.notifications(user_id, kind, title, body, post_id)
    values (
      new.user_id,
      'post_status',
      'Změna stavu příspěvku',
      case new.status
        when 'approved' then 'Váš příspěvek byl schválen a zveřejněn.'
        when 'rejected' then 'Váš příspěvek byl zamítnut.'
        else 'Stav vašeho příspěvku byl změněn.'
      end,
      new.id
    );
  end if;
  return new;
end;
$$;

drop trigger if exists dobrokruh_post_status_notification on public.help_posts;
create trigger dobrokruh_post_status_notification
after update of status on public.help_posts
for each row execute function public.dobrokruh_notify_post_status();

create or replace function public.dobrokruh_notify_new_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(user_id, actor_id, kind, title, body, post_id)
  values (new.reviewee_id, new.reviewer_id, 'review', 'Nové poděkování a hodnocení', 'Někdo vám zanechal hodnocení.', new.post_id);
  return new;
end;
$$;

drop trigger if exists dobrokruh_review_notification on public.reviews;
create trigger dobrokruh_review_notification
after insert on public.reviews
for each row execute function public.dobrokruh_notify_new_review();
