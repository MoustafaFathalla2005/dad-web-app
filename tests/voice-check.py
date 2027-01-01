from playwright.sync_api import sync_playwright
import subprocess,os,tempfile,shutil,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
with tempfile.TemporaryDirectory() as td:
 for n in ['public','api']:shutil.copytree(n,Path(td)/n)
 shutil.copytree(Path(__file__).resolve().parents[1]/'node_modules/@virustotal/yara-x',Path(td)/'node_modules/@virustotal/yara-x')
 for n in ['package.json','server.js']:shutil.copy(n,td)
 import sqlite3,json,hashlib,secrets
 root=Path(td)
 pw=secrets.token_urlsafe(24)
 (root/'teacher.local').write_text(pw)
 h=hashlib.sha256(pw.encode()).hexdigest()
 sid='e1d07f52-2f4a-4815-8bb3-08b514a873c3'
 data=dict(students=[dict(id=sid,name='Child',username='child',hash=h,g=0,days={},fees={},work={})],exams=[],lessons=[],events=[],facultyHash=h,guardians=[dict(id='family',username='family',hash=h,children=[sid],name='Parent')],assistants=[dict(id='assistant',username='helper',hash=h,links=[dict(lead='F',levels=[0],limit=[0],permissions=['roll'],cap=['roll'])])])
 data['students'][0]['fee']=100
 data['groups']=[dict(id='alpha',g=0,owner='F',name='Alpha',members=[sid],fee=0)]
 data['students'][0]['exceptions']={'e':'yes'}
 data['exams']=[dict(id='e',title='Exam',g=0,minutes=10,shuffle=True,q=[dict(text='Q',options=list('abcd'),key=1),dict(text='essay',options=[])])]
 db=sqlite3.connect(root/'bayan.sqlite')
 db.execute('create table school(id integer primary key,v integer,body text)')
 db.execute('insert into school values(1,0,?)',(json.dumps(data),));db.commit();db.close()
 secret=pw
 proc=subprocess.Popen(['node','server.js'],cwd=td,env={**os.environ,'PORT':'32667'},stdout=subprocess.PIPE)
 try:
  proc.stdout.readline()
  with sync_playwright() as pw:
   browser=pw.chromium.launch()
   p=browser.new_page()
   p.on('console',lambda m:print(m.text[:200]))
   p.on('response',lambda r:print(r.status,r.url.split("?")[0]) if r.status>=400 else None)
   p.goto('http://127.0.0.1:32667/',wait_until='networkidle')
   p.set_viewport_size(dict(width=360,height=760))
   p.on('dialog',lambda d:d.accept())
   p.wait_for_selector('#login')
   errors=[];p.on('pageerror',lambda e:errors.append(str(e)[:130]))
   p.select_option('[name=role]','S')
   p.locator('[name=username]').press_sequentially('child')
   p.click('#login button.primary')
   p.locator('[name=code]').press_sequentially(secret)
   p.click('#login button.primary')
   p.wait_for_selector('#bell',timeout=10000)
   if p.is_visible('.menuSwitch[aria-expanded=false]'):p.click('.menuSwitch')
   t=p.locator('aside [data-id="4"]')
   if not t.is_visible():t.locator('xpath=ancestor::details/summary').click()
   t.click()
   p.click('.lessonShelf > .actions .lessonMore summary')
   p.click('[data-op=voiceCheck]')
   room=p.locator('#voiceCheck')
   room.wait_for()
   assert room.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
   p.evaluate("Object.defineProperty(window.speechSynthesis,'getVoices',{value:()=>[]})")
   audio_requests=[]
   p.on('request',lambda req:audio_requests.append(req.url))
   room.get_by_text('اسمع الجملة',exact=True).click()
   p.wait_for_selector('#voiceCheck .vStage select:enabled')
   assert any(url.endswith('sample-26.mp3') for url in audio_requests)
   assert not any(url.endswith('.onnx') for url in audio_requests)
   p.evaluate('''()=>{
    window.askCount=0
    navigator.mediaDevices.getUserMedia=async()=>{window.askCount++;throw new DOMException('denied','NotAllowedError')}
   }''')
   assert p.evaluate('window.askCount')==0
   room.get_by_text('٢ الإملاء').click()
   room.locator('.coachMic').click()
   room.get_by_text('راجع إذن الموقع',exact=False).wait_for()
   assert p.evaluate('window.askCount')==1
   room.get_by_text('٣ الحروف').click()
   p.evaluate('''()=>{
    const ctx=new AudioContext()
    navigator.mediaDevices.getUserMedia=async()=>{
      const dest=ctx.createMediaStreamDestination()
      window.track=dest.stream.getAudioTracks()[0]
      return dest.stream
    }
   }''')
   room.locator('.coachMic').click()
   room.get_by_text('انتهيت',exact=True).wait_for()
   p.evaluate("""()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
   }""")
   assert p.evaluate("window.track.readyState==='ended'")
   room.locator('.coachMic').click()
   room.get_by_text('انتهيت',exact=True).wait_for()
   room.get_by_text('التقرير',exact=True).click()
   assert p.evaluate("window.track.readyState==='ended'")
   report=room.locator('textarea').input_value()
   assert 'Child' not in report and 'لم يُقيّم' in report and '0 من ٣' in report
   room.get_by_text('تصفير وبدء تجربة جديدة').click()
   room.get_by_text('٣ الحروف').click()
   room.locator('.coachMic').click()
   room.get_by_text('انتهيت',exact=True).wait_for()
   p.click('dialog [data-op=dismiss]')
   room.wait_for(state='detached')
   assert p.evaluate("window.track.readyState==='ended'")
   assert not errors,errors
   print('Student voice check, no auto capture, permission denial, tab change and close OK')
   browser.close()
 finally:proc.terminate();proc.wait()
