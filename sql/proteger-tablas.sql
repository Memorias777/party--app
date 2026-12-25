-- Protege eventos, mensajes, participantes e historial_ia.
-- Necesita haber corrido antes sql/perfiles-privados.sql.
-- Se corre en Supabase > SQL Editor. No borra ni cambia datos, es todo o nada
-- y se puede correr más de una vez.
--
-- Administrador = quien tenga es_admin = true en `perfiles`.
begin;

-- Sin un administrador nadie podría publicar: mejor detenerse aquí
do $$ begin
  if not exists (select 1 from public.perfiles where es_admin) then
    raise exception 'No hay ningún administrador en perfiles. No se cambió nada.';
  end if;
end $$;

create or replace function public.soy_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfiles where id = auth.uid() and es_admin);
$$;

alter table public.eventos enable row level security;
alter table public.mensajes enable row level security;
alter table public.participantes enable row level security;
-- Ni la app ni la web usan historial_ia: queda visible solo desde el panel de Supabase
alter table public.historial_ia enable row level security;

-- ---------- Fiestas: todos las ven, solo el administrador las mueve ----------
drop policy if exists "ver fiestas" on public.eventos;
create policy "ver fiestas" on public.eventos
  for select to anon, authenticated using (true);

drop policy if exists "publicar fiestas" on public.eventos;
create policy "publicar fiestas" on public.eventos
  for insert to authenticated with check ((select public.soy_admin()));

drop policy if exists "editar fiestas" on public.eventos;
create policy "editar fiestas" on public.eventos
  for update to authenticated
  using ((select public.soy_admin())) with check ((select public.soy_admin()));

drop policy if exists "borrar fiestas" on public.eventos;
create policy "borrar fiestas" on public.eventos
  for delete to authenticated using ((select public.soy_admin()));

-- ---------- Fiestas guardadas: cada quien las suyas ----------
drop policy if exists "ver mis fiestas guardadas" on public.participantes;
create policy "ver mis fiestas guardadas" on public.participantes
  for select to authenticated
  using (perfil_id = (select auth.uid()) or (select public.soy_admin()));

drop policy if exists "guardar una fiesta" on public.participantes;
create policy "guardar una fiesta" on public.participantes
  for insert to authenticated
  with check (
    perfil_id = (select auth.uid())
    and (es_admin is not true or (select public.soy_admin()))
  );

drop policy if exists "quitar una fiesta guardada" on public.participantes;
create policy "quitar una fiesta guardada" on public.participantes
  for delete to authenticated using (perfil_id = (select auth.uid()));

-- ---------- Mensajes: todos leen; avisos solo del administrador ----------
drop policy if exists "leer mensajes" on public.mensajes;
create policy "leer mensajes" on public.mensajes
  for select to anon, authenticated using (true);

drop policy if exists "escribir mensajes" on public.mensajes;
create policy "escribir mensajes" on public.mensajes
  for insert to authenticated
  with check (
    perfil_id = (select auth.uid())
    and (
      (select public.soy_admin())
      or (
        tipo_chat = 'general'
        and exists (
          select 1 from public.participantes p
          where p.evento_id = mensajes.evento_id and p.perfil_id = (select auth.uid())
        )
      )
    )
  );

drop policy if exists "editar mensajes" on public.mensajes;
create policy "editar mensajes" on public.mensajes
  for update to authenticated
  using (perfil_id = (select auth.uid()) or (select public.soy_admin()))
  with check (
    (select public.soy_admin())
    or (
      perfil_id = (select auth.uid())
      and tipo_chat = 'general'
      and exists (
        select 1 from public.participantes p
        where p.evento_id = mensajes.evento_id and p.perfil_id = (select auth.uid())
      )
    )
  );

drop policy if exists "borrar mensajes" on public.mensajes;
create policy "borrar mensajes" on public.mensajes
  for delete to authenticated
  using (perfil_id = (select auth.uid()) or (select public.soy_admin()));

commit;
