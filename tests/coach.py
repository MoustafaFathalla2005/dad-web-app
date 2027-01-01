from playwright.sync_api import sync_playwright
import subprocess,os,tempfile,shutil,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
with tempfile.TemporaryDirectory() as td:
 for n in ['public','api']:shutil.copytree(n,Path(td)/n)
 shutil.copytree(Path(__file__).resolve().parents[1]/'node_modules/@virustotal/yara-x',Path(td)/'node_modules/@virustotal/yara-x')
 for n in ['package.json','server.js']:shutil.copy(n,td)
 (Path(td)/'teacher.local').write_text('temporarytest')
 proc=subprocess.Popen(['node','server.js'],cwd=td,env={**os.environ,'PORT':'32899'},stdout=subprocess.PIPE)
 try:
  proc.stdout.readline()
  with sync_playwright() as pw:
   browser=pw.chromium.launch()
   p=browser.new_page()
   p.on('console',lambda m:print(m.text[:200]))
   p.on('response',lambda r:print(r.status,r.url) if r.status>=400 else None)
   p.goto('http://127.0.0.1:32899/')
   p.set_viewport_size(dict(width=360,height=760))
   p.on('dialog',lambda d:d.accept())
   p.wait_for_selector('#login')
   p.evaluate('''async()=>{
    const {tutor}=await import('/features/study/tutor.js')
    const d=document.querySelector('dialog')
    tutor((title,html)=>{d.innerHTML=html;d.showModal()},{title:'الفاعل'},{pages:1,total:1,sources:[{page:1,text:'الفاعل اسم مرفوع يدل على من قام بالفعل. ذهب الطالب إلى المدرسة.'}]})
    Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]})
    const play=HTMLMediaElement.prototype.play
    window.plays=0
    HTMLMediaElement.prototype.play=async function(){await play.call(this);window.plays++}
    const t=new Worker('/voice-worker.js',{type:'module'})
    const voice=await new Promise((resolve,reject)=>{
     t.onmessage=e=>{if(e.data.audio)resolve(e.data.audio);if(e.data.error)reject(e.data.error)}
     t.postMessage({text:'ذَهَبَ الطَّالِبُ إِلَى الْمَدْرَسَةِ.',speed:.9})
    })
    t.terminate()
    navigator.mediaDevices.getUserMedia=async()=>{
     const ctx=new AudioContext(),source=ctx.createBufferSource(),dest=ctx.createMediaStreamDestination()
     source.buffer=await ctx.decodeAudioData(await voice.arrayBuffer())
     source.connect(dest);await ctx.resume();source.start(ctx.currentTime+.2);window.track=dest.stream.getTracks()[0]
     return dest.stream
    }
   }''')
   p.click('.coachMic')
   p.wait_for_selector('.coachMic:has-text("انتهيت")')
   p.wait_for_timeout(4700)
   p.click('.coachMic')
   p.wait_for_selector('.voiceCoach [role=status]:has-text("راجع")',timeout=85000)
   assert p.input_value('#askBook').strip()
   assert p.evaluate("window.track.readyState==='ended'")
   p.fill('#askBook','الفاعل')
   p.click('.coachAsk')
   p.wait_for_selector('.coachReply:has-text("من الذي")')
   for i in range(50):
    if p.evaluate('window.plays'):break
    p.wait_for_timeout(400)
   print('Playback count',p.evaluate('window.plays'))
   assert p.evaluate('window.plays')
   from time import monotonic
   play='.coachListen button'
   p.eval_on_selector(play,"b=>{if(b.textContent==='إيقاف')b.click()}")
   stamp=monotonic()
   p.click(play)
   print(p.inner_text(".coachListen"))
   for _ in range(100):
    if p.evaluate("window.plays>=2"):break
    p.wait_for_timeout(50)
   assert p.evaluate("window.plays>=2")
   print('Replay ms',round((monotonic()-stamp)*1000))
   assert p.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+2")
   p.click('[data-mode=quiz]')
   p.fill('#askBook','مريم')
   p.click('.coachAsk')
   p.wait_for_selector('.coachReply:has-text("أحسنت")')
   p.click('#askReset')
   p.click('.studyNotebook:has(.studyOutput) summary')
   p.click('.studyNotebook button:text-is("جدول")')
   assert p.locator('.studyOutput tr').count()>=2
   p.click('.studyNotebook button:text-is("خريطة")')
   assert p.locator('.studyOutput details').count()>=2
   p.click('.studyNotebook button:text-is("عرض وفيديو")')
   p.click('button:text-is("تصدير فيديو")')
   p.wait_for_selector('.studyOutput a[download]',timeout=40000)
   with p.expect_download() as video:p.click('.studyOutput a[download]')
   assert video.value.path().stat().st_size>1000
   print('Coach, microphone off, layout, quiz, reset, table, map and WebM OK')
   p.reload()
   p.evaluate('''async()=>{
    const {arabicTalk}=await import('/features/study/arabic.js')
    const d=document.createElement('dialog');document.body.append(d)
    arabicTalk((_,html)=>{d.innerHTML=html;d.showModal()},[],()=>true)
   }''')
   room=p.locator('#arabicRoom')
   local=room.locator('input[accept=".onnx"]')
   book=room.get_by_label('ملف الكتاب',exact=True)
   local.set_input_files(dict(name='model_q4.onnx',mimeType='application/octet-stream',buffer=b'test'))
   assert room.locator('#modelToggle').text_content()=='تشغيل بالملف المحلي'
   book.set_input_files(dict(name='book.pdf',mimeType='application/pdf',buffer=b'%PDF'))
   book.set_input_files([])
   assert room.locator('#modelToggle').text_content()=='تشغيل بالملف المحلي'
   local.set_input_files([])
   assert 'تحميل النموذج' in room.locator('#modelToggle').text_content()
   assert room.get_by_text('شرح أعمق على جهازك',exact=False).count()==1
   room.get_by_text('اسأل كتابك أو ملف الدرس',exact=True).click()
   semester=room.get_by_label('الفصل الدراسي',exact=True)
   semester.select_option('2')
   assert room.get_by_label('كتاب الوزارة',exact=True).is_hidden()
   semester.select_option('1')
   assert room.get_by_label('كتاب الوزارة',exact=True).is_visible()
   room.get_by_label('نطاق البحث').select_option('all')
   room.get_by_text('اسأل كتابك أو ملف الدرس',exact=True).click()
   p.locator('#arabicRoom [type=checkbox]').first.uncheck()
   p.locator('#arabicRoom input').first.fill('ما هو الفاعل؟')
   p.locator('#arabicRoom input').first.press('Enter')
   p.locator('#arabicRoom').get_by_text('هات مثال',exact=True).click()
   assert 'هي الفاعل' in p.locator('#arabicRoom [role=log]').inner_text()
   room.get_by_text('تعديل سؤالي',exact=True).click()
   assert room.get_by_label('السؤال',exact=True).input_value()=='ما هو الفاعل؟'
   room.get_by_text('بسّط الإجابة',exact=True).click()
   assert 'القاعدة باختصار' in room.locator('[role=log]').inner_text()
   room.get_by_text('تدريب كتابة',exact=True).click()
   attempt=room.get_by_label('محاولتك',exact=True)
   draft='في مدرستي أقرأ كل يوم حكاية جديدة مع زملائي'
   attempt.fill(draft)
   attempt.press('Enter')
   assert attempt.input_value()==draft
   attempt.fill(draft+' ثم نناقشها معًا.')
   attempt.press('Enter')
   assert 'لم تُرسل المسودة' in room.locator('[role=log]').inner_text()
   assert room.get_by_label('السؤال',exact=True).is_visible()
   p.locator('#resetTalk').click()
   assert 'هي الفاعل' not in p.locator('#arabicRoom [role=log]').inner_text()
   browser.close()
 finally:proc.terminate();proc.wait()
