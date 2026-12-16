create function bayan_private.server_allowed() returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(encode(sha256(convert_to(nullif(current_setting('request.headers',true),'')::jsonb->>'x-bayan-db','UTF8')),'hex')='__SERVER_DIGEST__',false)
$$;
revoke all on function bayan_private.server_allowed() from public;
grant execute on function bayan_private.server_allowed() to anon;
grant usage on schema bayan_private to anon;
grant select,update(v,body) on bayan_private.school to anon;
grant select,insert on bayan_private.files to anon;
create policy bayan_server_read on bayan_private.school for select to anon using ((select bayan_private.server_allowed()));
create policy bayan_server_write on bayan_private.school for update to anon using ((select bayan_private.server_allowed())) with check ((select bayan_private.server_allowed()));
create policy bayan_file_download on bayan_private.files for select to anon using ((select bayan_private.server_allowed()));
create policy bayan_file_upload on bayan_private.files for insert to anon with check ((select bayan_private.server_allowed()));
grant execute on function public.bayan_read(),public.bayan_save(bigint,text),public.bayan_file_read(uuid),public.bayan_file_add(uuid,text) to anon;
notify pgrst, 'reload schema';