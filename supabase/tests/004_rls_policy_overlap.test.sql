begin;
select plan(4);

select is((
  select count(*)::int
  from (
    select tablename, action_name
    from (
      select tablename,
             unnest(case cmd
               when 'ALL' then array['SELECT','INSERT','UPDATE','DELETE']
               else array[cmd]
             end) as action_name
      from pg_policies
      where schemaname='public'
        and tablename in ('categories','cities','countries','currencies','products','stores')
        and roles @> array['authenticated']::name[]
    ) expanded
    group by tablename,action_name
    having count(*) > 1
  ) overlap_groups
),0,'target tables have no overlapping permissive authenticated policies');

select is((
  select count(*)::int from pg_class c
  join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public'
    and c.relname in ('categories','cities','countries','currencies','products','stores')
    and c.relrowsecurity
),6,'RLS remains enabled on all optimized catalogue tables');

select is((
  select count(*)::int from pg_policies
  where schemaname='public'
    and tablename in ('categories','cities','countries','currencies','products','stores')
    and cmd='SELECT'
    and roles @> array['authenticated']::name[]
),6,'each catalogue table has one authenticated SELECT policy');

select is((
  select count(*)::int from pg_policies
  where schemaname='public'
    and tablename in ('products','stores')
    and cmd in ('INSERT','UPDATE')
    and roles @> array['authenticated']::name[]
),4,'products and stores retain one authenticated INSERT and UPDATE policy each');

select * from finish();
rollback;