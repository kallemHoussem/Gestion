create table public.notification_email_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null unique references public.notifications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_email text not null check (char_length(recipient_email) <= 320),
  title text not null check (char_length(title) <= 160),
  body text not null check (char_length(body) <= 500),
  href text not null check (href ~ '^/(ar|fr|en)/'),
  attempts integer not null default 0 check (attempts >= 0 and attempts <= 20),
  next_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz,
  delivered_at timestamptz,
  provider_message_id text,
  last_error text check (last_error is null or char_length(last_error) <= 1000),
  created_at timestamptz not null default now()
);
create index notification_email_outbox_pending_idx
  on public.notification_email_outbox(next_attempt_at,created_at)
  where delivered_at is null;
alter table public.notification_email_outbox enable row level security;
revoke all on public.notification_email_outbox from public,anon,authenticated;
grant select,update on public.notification_email_outbox to service_role;

create or replace function private.enqueue_notification_email()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_email text;
begin
  select u.email into v_email from auth.users u where u.id=new.user_id;
  if v_email is not null and length(trim(v_email)) > 0 then
    insert into public.notification_email_outbox(notification_id,user_id,recipient_email,title,body,href)
    values(new.id,new.user_id,v_email,new.title,new.body,new.href)
    on conflict (notification_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function private.enqueue_notification_email() from public,anon,authenticated;
create trigger notifications_enqueue_email after insert on public.notifications
for each row execute function private.enqueue_notification_email();