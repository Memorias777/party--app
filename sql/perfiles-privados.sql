-- Cierra la tabla `perfiles`: cada persona solo ve y edita su propio perfil,
-- y nadie puede hacerse administrador desde la app.
--
-- Se corre en Supabase > SQL Editor. No borra ni cambia perfiles.
-- Es todo o nada (begin/commit) y se puede correr más de una vez.
--
-- OJO: reemplaza TODAS las reglas de acceso (policies) que tenga hoy `perfiles`.
-- Corre antes sql/revisar-perfiles.sql y guarda el resultado, por si quieres volver atrás.

begin;

alter table public.perfiles enable row level security;

-- 1. Quitar las reglas actuales: basta una abierta para que todo siga público
do $$
declare regla record;
begin
  for regla in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'perfiles'
  loop
    execute format('drop policy %I on public.perfiles', regla.policyname);
  end loop;
end $$;

-- 2. Cada quien, solo lo suyo
create policy "ver mi perfil" on public.perfiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "crear mi perfil" on public.perfiles
  for insert to authenticated with check ((select auth.uid()) = id);

create policy "editar mi perfil" on public.perfiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "borrar mi perfil" on public.perfiles
  for delete to authenticated using ((select auth.uid()) = id);

-- 3. es_admin solo se cambia desde el panel de Supabase, nunca desde la app
create or replace function public.proteger_es_admin()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.es_admin := false;
    else
      new.es_admin := old.es_admin;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists proteger_es_admin on public.perfiles;
create trigger proteger_es_admin
  before insert or update on public.perfiles
  for each row execute function public.proteger_es_admin();

commit;
