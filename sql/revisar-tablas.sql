-- Solo lectura: muestra qué tan protegida está cada tabla y las fotos.
select 'tabla' as que, c.relname::text as nombre,
       case when c.relrowsecurity then 'protegida (RLS encendido)' else 'ABIERTA (RLS apagado)' end as detalle
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
union all
select 'regla', schemaname || '.' || tablename || ': ' || policyname,
       concat_ws(' | ', cmd, roles::text, 'using: ' || qual, 'check: ' || with_check)
from pg_policies where schemaname in ('public', 'storage')
order by 1 desc, 2;
