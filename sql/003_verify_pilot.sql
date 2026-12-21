-- Run after the sample load as the database owner. This transaction is read-only.
begin read only;
select t.name,
       has_table_privilege('anon', t.name, 'SELECT') as public_read,
       has_table_privilege('anon', t.name, 'INSERT,UPDATE,DELETE') as public_write,
       c.relrowsecurity as rls
from (values ('public.locations'), ('public.forecasts'), ('public.model_metrics')) t(name)
join pg_catalog.pg_class c on c.oid = to_regclass(t.name);

set local role anon;
select (select count(*) from public.locations) as zones,
       (select count(*) from public.forecasts) as scenarios,
       (select count(*) from public.model_metrics) as metrics,
       (select count(*) from public.forecasts
        where forecast < 0 or previous < 0) as invalid_counts;
rollback;
