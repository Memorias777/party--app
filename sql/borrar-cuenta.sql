-- Crea la función que usa la app en "Eliminar mi cuenta". Sin ella se borran los
-- datos, pero el correo sigue registrado. Se corre en Supabase > SQL Editor.
-- Correr este archivo no borra a nadie: solo crea la función.
begin;

create or replace function public.delete_user()
returns void language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid();  -- siempre la propia cuenta: no recibe parámetros
begin
  if yo is null then
    raise exception 'Necesitas iniciar sesión';
  end if;
  delete from public.mensajes where perfil_id = yo;
  delete from public.participantes where perfil_id = yo;
  delete from public.perfiles where id = yo;
  delete from auth.users where id = yo;
end $$;

revoke all on function public.delete_user() from public, anon;
grant execute on function public.delete_user() to authenticated;

commit;
