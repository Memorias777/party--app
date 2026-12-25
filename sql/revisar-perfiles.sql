-- Solo lectura. Córrelo ANTES de perfiles-privados.sql y guarda el resultado.
select 'regla' as que, policyname as nombre,
       concat_ws(' | ', cmd, roles::text, 'using: ' || qual, 'check: ' || with_check) as detalle
from pg_policies where schemaname = 'public' and tablename = 'perfiles'
union all
select 'administrador', id::text, nombre from public.perfiles where es_admin
union all
select 'función delete_user', 'existe',
       case when exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                         where n.nspname = 'public' and p.proname = 'delete_user')
            then 'sí' else 'NO' end;
