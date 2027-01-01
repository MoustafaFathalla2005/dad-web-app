// Round-robin gives the minimum number of new groups and a size gap of at most one.
// A submitted plan never transfers members, edits past work or sets a charge.
export function partition(ids,capacity,prefix){
 if(!Array.isArray(ids)||!ids.length||ids.length>50||ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)throw Error('اختر من طالب إلى ٥٠ طالبًا دون تكرار')
 if(!Number.isInteger(capacity)||capacity<1||capacity>50)throw Error('السعة من ١ إلى ٥٠ طالبًا')
 if(typeof prefix!=='string'||!prefix.trim()||prefix.length>60)throw Error('اكتب اسمًا مختصرًا للمجموعات')
 const rows=Array.from({length:Math.ceil(ids.length/capacity)},(_,i)=>({name:prefix.trim()+' · '+(i+1),members:[]}))
 ids.forEach((id,i)=>rows[i%rows.length].members.push(id))
 return rows
}

export function eligibleStudents(students,groups,grade,owner){
 const taken=new Set(groups.filter(c=>c.g===grade&&c.owner===owner).flatMap(c=>c.members))
 return students.filter(s=>s.g===grade&&!s.disabled&&!taken.has(s.id))
}
