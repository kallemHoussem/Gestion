alter table public.notifications drop constraint notifications_event_type_check;
alter table public.notifications add constraint notifications_event_type_check
 check (event_type in ('order_placed','order_status_changed','order_assigned','role_requested','role_status_changed'));
create or replace function private.notify_driver_assignment()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_locale text;
begin
  if new.assigned_driver_id is null or old.assigned_driver_id is not distinct from new.assigned_driver_id then return new; end if;
  v_locale := coalesce((select p.locale from public.profiles p where p.id=new.assigned_driver_id),'en');
  insert into public.notifications(user_id,event_type,title,body,href,data)
  values(new.assigned_driver_id,'order_assigned',
    case v_locale when 'ar' then 'تم إسناد توصيل جديد إليك' when 'fr' then 'Une livraison vous a été attribuée' else 'New delivery assigned' end,
    case v_locale when 'ar' then 'عندك طلب جديد للتوصيل.' when 'fr' then 'Une nouvelle commande vous attend.' else 'A new order is ready for your delivery.' end,
    '/en/driver',jsonb_build_object('order_id',new.id,'order_number',new.order_number,'status',new.status));
  return new;
end;
$$;
revoke all on function private.notify_driver_assignment() from public,anon,authenticated;
create trigger orders_notify_driver_assignment after update of assigned_driver_id on public.orders
for each row execute function private.notify_driver_assignment();
create or replace function private.notify_role_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_locale text; v_admin uuid;
begin
  if tg_op='INSERT' and new.status='pending' then
    for v_admin in select ur.user_id from public.user_roles ur where ur.role_code='super_admin' and ur.status='active'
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
      case new.role_code when 'driver' then '/en/driver' when 'super_admin' then '/en/admin' else '/en/partner' end,
      jsonb_build_object('role',new.role_code,'status',new.status));
  end if;
  return coalesce(new,old);
end;
$$;
revoke all on function private.notify_role_event() from public,anon,authenticated;