-- Recheck only this student's session, attempt and exam under the write lock.
create function public.bayan_save_answer(student_in text,exam_in text,answers_in jsonb,until_in bigint,start_in bigint,previous_in jsonb) returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from bayan_private.school where id=1 for update;
 if not found then return false; end if;
 update bayan_private.work w set item=jsonb_set(w.item,'{draft}',answers_in)
 from bayan_private.exams e,bayan_private.students s
 where w.student=student_in and w.key=exam_in and e.id=w.key and s.id=w.student
 and s.item->'g'=e.item->'g' and not coalesce((s.item->>'disabled')::boolean,false)
 and coalesce((s.item->>'revoked')::bigint,0)<until_in and until_in>extract(epoch from clock_timestamp())*1000
 and (w.item->>'start')::bigint=start_in and (w.item->'draft') is not distinct from previous_in
 and not(w.item?'end') and not coalesce((e.item->>'closed')::boolean,false)
 and start_in+(e.item->>'minutes')::int*60000>extract(epoch from clock_timestamp())*1000;
 if not found then return false; end if;
 update bayan_private.school set v=v+1 where id=1;
 return true;
end $$;
revoke all on function public.bayan_save_answer(text,text,jsonb,bigint,bigint,jsonb) from public,authenticated;
grant execute on function public.bayan_save_answer(text,text,jsonb,bigint,bigint,jsonb) to anon,service_role;
drop function public.bayan_draft(bigint,text,text,jsonb);
notify pgrst,'reload schema';