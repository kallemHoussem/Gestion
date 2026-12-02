-- In-app notifications for order lifecycle and role moderation events.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('order_placed','order_status_changed','role_requested','role_status_changed')),
  title text not null check (char_length(title) <= 160),
  body text not null check (char_length(body) <= 500),
  href text not null check (href ~ '^/(ar|fr|en)/'),
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications(user_id,created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon,authenticated;
grant select on public.notifications to authenticated;
grant update(read_at) on public.notifications to authenticated;
create policy notifications_select_own on public.notifications for select to authenticated
 using (user_id = (select auth.uid()));
create policy notifications_update_own on public.notifications for update to authenticated
 using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- Inserts are only possible through tightly scoped database triggers.
create or replace function private.notify_order_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_type text;
  v_title text;
  v_body text;
  v_href text;
  v_store_owner uuid;
  v_locale text;
  v_recipient uuid;
begin
  if tg_op = 'INSERT' then
    v_type := 'order_placed';
    v_title := 'New order placed';
    v_body := 'Your order has been placed successfully.';
    v_href := '/en/orders/' || new.id::text;
  else
    if old.status is not distinct from new.status then return new; end if;
    v_type := 'order_status_changed';
    v_title := 'Order status updated';
    v_body := 'Your order status is now ' || replace(new.status,'_',' ') || '.';
    v_href := '/en/orders/' || new.id::text;
  end if;

  select s.owner_id into v_store_owner from public.stores s where s.id = new.store_id;
  for v_recipient in
    select distinct x.user_id
    from (values (new.customer_id),(v_store_owner),(new.assigned_driver_id)) as x(user_id)
    where x.user_id is not null
  loop
    v_locale := coalesce((select p.locale from public.profiles p where p.id = v_recipient),'en');
    insert into public.notifications(user_id,event_type,title,body,href,data)
    values (
      v_recipient,v_type,
      case v_locale when 'ar' then case when v_type='order_placed' then 'تم تسجيل طلبك' else 'تحديث حالة الطلب' end
        when 'fr' then case when v_type='order_placed' then 'Commande enregistrée' else 'Statut de commande mis à jour' end else v_title end,
      case v_locale when 'ar' then case when v_type='order_placed' then 'تم تسجيل طلبك بنجاح.' else 'حالة طلبك الآن: ' || new.status end
        when 'fr' then case when v_type='order_placed' then 'Votre commande a été enregistrée.' else 'Nouveau statut : ' || new.status end else v_body end,
      case when v_recipient = new.customer_id then v_href
        when v_recipient = new.assigned_driver_id then '/en/driver'
        else '/en/partner' end,
      jsonb_build_object('order_id',new.id,'order_number',new.order_number,'status',new.status)
    );
  end loop;
  return new;
end;
$$;
revoke all on function private.notify_order_event() from public,anon,authenticated;
create trigger orders_notify_insert after insert on public.orders
for each row execute function private.notify_order_event();
create trigger orders_notify_status after update of status on public.orders
for each row execute function private.notify_order_event();

create or replace function private.notify_role_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_locale text; v_admin uuid;
begin
  if tg_op='INSERT' and new.status='pending' then
    for v_admin in select ur.user_id from public.user_roles ur
      where ur.role_code='super_admin' and ur.status='active'
    loop
      insert into public.notifications(user_id,event_type,title,body,href,data)
      values(v_admin,'role_requested','New access request','A user requested the '||new.role_code||' role.','/en/admin',
        jsonb_build_object('user_id',new.user_id,'role',new.role_code));
    end loop;
  elsif tg_op='UPDATE' and old.status is distinct from new.status then
    v_locale := coalesce((select p.locale from public.profiles p where p.id=new.user_id),'en');
    insert into public.notifications(user_id,event_type,title,body,href,data)
    values(new.user_id,'role_status_changed',
      case v_locale when 'ar' then 'تحديث طلب الصلاحية' when 'fr' then 'Mise à jour de votre accès' else 'Role request updated' end,
      case v_locale when 'ar' then 'الحالة الجديدة: '||new.status when 'fr' then 'Nouveau statut : '||new.status else 'Your '||new.role_code||' role is now '||new.status||'.' end,
      '/en/partner',jsonb_build_object('role',new.role_code,'status',new.status));
  end if;
  return coalesce(new,old);
end;
$$;
revoke all on function private.notify_role_event() from public,anon,authenticated;
create trigger user_roles_notify_insert after insert on public.user_roles
for each row execute function private.notify_role_event();
create trigger user_roles_notify_status after update of status on public.user_roles
for each row execute function private.notify_role_event();
