create or replace view public.admin_marketplace_metrics
with (security_invoker = true)
as
select
  (select count(*)::bigint from public.orders) as total_orders,
  (select count(*)::bigint from public.orders where created_at >= date_trunc('day', now())) as orders_today,
  (select count(*)::bigint from public.orders where status in ('pending','confirmed','preparing','ready_for_pickup','out_for_delivery')) as open_orders,
  (select count(*)::bigint from public.orders where status='delivered') as delivered_orders,
  (select count(*)::bigint from public.orders where status='cancelled') as cancelled_orders,
  (select count(*)::bigint from public.stores where status='active') as active_stores,
  (select count(*)::bigint from public.user_roles where role_code='partner' and status='active') as active_partners,
  (select count(*)::bigint from public.user_roles where role_code='driver' and status='active') as active_drivers,
  (select count(*)::bigint from public.products where status='published') as published_products,
  (select coalesce(jsonb_agg(jsonb_build_object('currency',currency_code,'amount',amount) order by currency_code),'[]'::jsonb)
   from (select currency_code,sum(total)::numeric(18,3) as amount from public.orders where status='delivered' group by currency_code) r) as revenue_by_currency,
  (select coalesce(jsonb_agg(jsonb_build_object('currency',currency_code,'amount',amount) order by currency_code),'[]'::jsonb)
   from (select currency_code,sum(total)::numeric(18,3) as amount from public.orders where payment_status <> 'paid' and status <> 'cancelled' group by currency_code) p) as cod_outstanding_by_currency,
  (select coalesce(jsonb_agg(jsonb_build_object('day',day,'orders',orders) order by day),'[]'::jsonb)
   from (select d::date as day,count(o.id)::bigint as orders
         from generate_series(current_date - 6,current_date,interval '1 day') d
         left join public.orders o on o.created_at >= d and o.created_at < d + interval '1 day'
         group by d) x) as daily_orders
where (select private.is_super_admin());

revoke all on public.admin_marketplace_metrics from public,anon;
grant select on public.admin_marketplace_metrics to authenticated;