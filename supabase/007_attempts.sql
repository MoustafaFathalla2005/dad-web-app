create function public.bayan_draft(version_in bigint,student_in text,exam_in text,answers_in jsonb) returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from bayan_private.school where id=1 and v=version_in for update;
 if not found then return false; end if;
 update bayan_private.work w set item=jsonb_set(w.item,'{draft}',answers_in)
 from bayan_private.exams e where w.student=student_in and w.key=exam_in and e.id=w.key
 and not (w.item?'end') and not coalesce((e.item->>'closed')::boolean,false)
 and (w.item->>'start')::bigint+(e.item->>'minutes')::int*60000>extract(epoch from clock_timestamp())*1000;
 if not found then return false; end if;
 update bayan_private.school set v=v+1 where id=1;
 return true;
end $$;
revoke all on function public.bayan_draft(bigint,text,text,jsonb) from public,authenticated;
grant execute on function public.bayan_draft(bigint,text,text,jsonb) to anon,service_role;

create function bayan_private.finish_due() returns integer language plpgsql set search_path='' as $$
declare r record; answers jsonb; score int; pending boolean; seq bigint; n int:=0; pos_in bigint;
begin
 if not exists(select from bayan_private.work w join bayan_private.exams e on w.key=e.id where not(w.item?'end')
 and (w.item->>'start')::bigint+(e.item->>'minutes')::int*60000<=extract(epoch from now())*1000) then return 0; end if;
 select coalesce((body::jsonb->>'sequence')::bigint,0) into seq from bayan_private.school where id=1 for update;
 select coalesce(min(pos),1) into pos_in from bayan_private.events;
 for r in select w.student,w.key,w.item a,e.item e,(w.item->>'start')::bigint+(e.item->>'minutes')::int*60000 deadline
 from bayan_private.work w join bayan_private.exams e on w.key=e.id where not(w.item?'end')
 and (w.item->>'start')::bigint+(e.item->>'minutes')::int*60000<=extract(epoch from now())*1000 loop
  select jsonb_agg(case when jsonb_array_length(q->'options')=0 then to_jsonb(coalesce(r.a->'draft'->>(i::int-1),'')) else coalesce(r.a->'draft'->(i::int-1),'null'::jsonb) end order by i),
   count(*) filter(where jsonb_array_length(q->'options')>0 and q->'key'=r.a->'draft'->(i::int-1)),
   bool_or(jsonb_array_length(q->'options')=0)
   into answers,score,pending from jsonb_array_elements(r.e->'q') with ordinality t(q,i);
  update bayan_private.work set item=(item-'draft')||jsonb_build_object('end',r.deadline,'auto',true,'answers',answers,'score',score,'pending',pending)
   where student=r.student and key=r.key;
  seq:=seq+1; pos_in:=pos_in-1; n:=n+1;
  insert into bayan_private.events values('seq:'||seq,pos_in,jsonb_build_object('seq',seq,'role','S','actor','الطالب','kind','submit','owner',coalesce(r.e->>'owner','F'),'s',r.student,'g',r.e->'g','at',r.deadline,'label','تسليم تلقائي · '||(r.e->>'title')));
 end loop;
 if n>0 then update bayan_private.school set v=v+1,body=jsonb_set(body::jsonb,'{sequence}',to_jsonb(seq))::text where id=1; end if;
 return n;
end $$;
revoke all on function bayan_private.finish_due() from public,anon,authenticated;
create index work_pending on bayan_private.work(key) where not(item?'end');
notify pgrst,'reload schema';
create function public.bayan_attempt(student_in text,exam_in text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('v',m.v,'body',jsonb_build_object(
 'students',jsonb_build_array(jsonb_build_object('id',s.id,'g',s.item->'g','disabled',s.item->'disabled','revoked',s.item->'revoked','work',jsonb_build_object(e.id,w.item))),
 'exams',jsonb_build_array(e.item),'events','[]'::jsonb,'lessons','[]'::jsonb)::text)
 from bayan_private.school m join bayan_private.students s on s.id=student_in
 join bayan_private.work w on w.student=s.id and w.key=exam_in join bayan_private.exams e on e.id=w.key where m.id=1
$$;
revoke all on function public.bayan_attempt(text,text) from public,authenticated;
grant execute on function public.bayan_attempt(text,text) to anon,service_role;