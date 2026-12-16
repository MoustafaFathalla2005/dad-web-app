-- Narrow, read-only calls. Existing backend policies apply to every table.
create function public.bayan_contacts() returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(body::jsonb->'contacts','{}'::jsonb)
 from bayan_private.school where id=1
$$;
create function public.bayan_student_inbox(student_in text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('v',m.v,'body',jsonb_build_object(
 'students',jsonb_build_array(jsonb_build_object('id',s.id,'g',s.item->'g',
 'disabled',s.item->'disabled','revoked',s.item->'revoked')),
 'seen',jsonb_build_object(student_in,m.body::jsonb->'seen'->student_in),
 'readItems',jsonb_build_object(student_in,m.body::jsonb->'readItems'->student_in),
 'primary',jsonb_strip_nulls(jsonb_build_object('subject',m.body::jsonb->'primary'->'subject')),
 'teachers',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'subject',t.item->'subject')) from bayan_private.teachers t),'[]'::jsonb),
 'events',coalesce((select jsonb_agg(z.item order by z.pos) from (
  select ev.pos,ev.item from bayan_private.events ev
  where ev.item->'g'=s.item->'g' and ev.item?'seq'
   and (ev.item->>'batch' is null or ev.item->>'s'=student_in or (ev.item->'recipients')?student_in)
   and ((ev.item->>'s'=student_in and ev.item->>'kind' in ('grade','markTask','permit','slot','cancel','submit','upload','edit'))
    or (ev.item->>'s' is null and ev.item->>'kind' in ('lesson','exam','task','close','slot','cancel')))
  order by ev.pos limit 60
 ) z),'[]'::jsonb))::text)
 from bayan_private.school m join bayan_private.students s on s.id=student_in
 where m.id=1 and not exists (
 select 1 from bayan_private.work w join bayan_private.exams e on e.id=w.key
 where w.student=s.id and not(w.item?'end') and
 (w.item->>'start')::bigint+(e.item->>'minutes')::int*60000<=extract(epoch from now())*1000)
$$;
revoke all on function public.bayan_contacts(),public.bayan_student_inbox(text) from public,authenticated;
grant execute on function public.bayan_contacts(),public.bayan_student_inbox(text) to anon,service_role;
notify pgrst,'reload schema';