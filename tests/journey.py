from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,sys,shutil,subprocess,os,sqlite3,hashlib,secrets,json
src=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
 root=Path(td)
 for n in ('api','public'):shutil.copytree(src/n,root/n)
 shutil.copytree(Path(__file__).resolve().parents[1]/'node_modules/@virustotal/yara-x',root/'node_modules/@virustotal/yara-x')
 for n in ('server.js','package.json'):shutil.copyfile(src/n,root/n)
 school=root/'api/school.js'
 school.write_text(school.read_text('utf8').replace("import('qrcode')","import('"+(src/'node_modules/qrcode/lib/index.js').as_uri()+"')"),encoding='utf8')
 # Keepalive requests during navigation can bypass browser route handlers.
 # Reject drafts in the isolated server until the first reload is complete.
 blocked=root/'pause-drafts'
 blocked.touch()
 server=root/'server.js'
 source=server.read_text(encoding='utf-8')
 marker='return handler(req,res)'
 assert marker in source
 server.write_text(source.replace(marker,"if(req.body.op==='draft'&&fs.existsSync('pause-drafts')){res.writeHead(503).end();return} "+marker),encoding='utf-8')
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
 proc=subprocess.Popen(['node','server.js'],cwd=root,env={**os.environ,'PORT':'32784'},stdout=subprocess.PIPE)
 proc.stdout.readline()
 try:
  with sync_playwright() as play:
   browser=play.chromium.launch()
   tab=browser.new_context(viewport={'width':390,'height':840}).new_page()
   tab.set_default_timeout(5000)
   errors=[]
   tab.on('pageerror',lambda e:errors.append(str(e)))
   url='http://127.0.0.1:32784/'
   tab.goto(url)
   def locked(t):
    t.wait_for_selector('#login')
    assert not t.locator('aside,#bell,[name=username],[name=code],dialog[open]').count()
    assert t.input_value('[name=role]')==''
   def login(role,user):
    tab.wait_for_selector('#login,#bell')
    if tab.is_visible('#bell'):
     if tab.is_visible('dialog[open]'):tab.click('[data-op=dismiss]')
     tab.click('[data-op=logout]')
     locked(tab)
    tab.select_option('[name=role]',role)
    assert not tab.input_value('[name=username]') and not tab.locator('[name=code]').count()
    tab.click('[name=username]');tab.locator('[name=username]').press_sequentially(user)
    tab.click('#login button.primary')
    tab.click('[name=code]');tab.locator('[name=code]').press_sequentially(pw)
    tab.click('#login button.primary')
    tab.wait_for_selector('#bell')
   tab.on('dialog',lambda d:d.accept())
   def nav(n):
    if tab.is_visible('.menuSwitch[aria-expanded=false]'):tab.click('.menuSwitch')
    target=tab.locator(f'aside [data-id="{n}"]')
    if not target.is_visible():target.locator('xpath=ancestor::details/summary').click()
    tab.click(f'aside [data-id="{n}"]')
   def solve():
    nav(3)
    tab.click('main [data-op=start]')
    tab.wait_for_selector('#solve')
   tab.wait_for_selector('#featured:text("فتح الله")')
   assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth")
   tab.click('[data-op=theme]')
   tab.click('[data-op=mode][data-id=dark]')
   tab.reload()
   assert tab.get_attribute('html','data-mode')=='dark'
   tab.click('[data-op=theme]')
   tab.click('[data-op=mode][data-id=light]')
   tab.click('[data-op=mode][data-id=type]')
   assert tab.get_attribute('html','data-large')=='true'
   tab.click('[data-op=mode][data-id=type]')
   tab.click('[data-op=dismiss]')
   tab.click('[data-op=bookSeat]')
   tab.select_option('#requestSeat [name=grade]','0')
   tab.fill('#requestSeat [name=firstName]','ولي أمر تجريبي')
   tab.fill('#requestSeat [name=phone]','01000000000')
   tab.select_option('#requestSeat [name=channel]','whatsapp')
   tab.check('#requestSeat [name=consent]')
   tab.click('#requestSeat button')
   tab.wait_for_selector('dialog :text("تم استلام طلبك")')
   tab.click('[data-op=dismiss]')
   login('F','Fathalla Omar')
   tab.wait_for_selector('.menuSwitch .queueBadge:text("1")')
   tab.click('.menuSwitch')
   tab.wait_for_selector('summary .queueBadge:text("1")')
   tab.locator('summary:has(.queueBadge)').click()
   tab.wait_for_selector('#requestCount:text("1")')
   nav(22)
   tab.wait_for_selector('#requests :text("ولي أمر تجريبي")')
   assert 'واتساب ·' in tab.locator('#requests details').text_content()
   tab.select_option('.admissionStatus select','confirmed')
   from datetime import datetime,timedelta
   tab.fill('.admissionStatus [name=slot]',(datetime.now()+timedelta(days=2)).strftime('%Y-%m-%dT%H:%M'))
   tab.click('.admissionStatus button')
   tab.wait_for_selector('.admissionStatus [name=previous][value=confirmed]',state='attached')
   tab.reload()
   login('T','Moustafa Fathalla')
   nav(22)
   tab.wait_for_selector('.admissionStatus select')
   assert tab.input_value('.admissionStatus select')=='confirmed' and tab.input_value('.admissionStatus [name=slot]')
   tab.locator('.ticket details:has(.admissionLink) summary').first.click()
   tab.select_option('.admissionLink select',sid)
   tab.click('.admissionLink button')
   tab.wait_for_selector('#requests :text("حسابات مرتبطة 1")')
   tab.select_option('#grade','0')
   nav(21)
   tab.wait_for_selector('#watch:text("محلية")')
   nav(17)
   tab.click('[data-op=awards]')
   tab.click('[data-op=selectAwards]')
   tab.click('#certificates button.primary')
   tab.wait_for_selector('.award')
   assert 'Child' in tab.inner_text('.award')
   tab.emulate_media(media='print')
   assert tab.is_visible('.award') and not tab.is_visible('#app')
   tab.emulate_media(media='screen')
   tab.reload()
   tab.evaluate('async()=>{await navigator.serviceWorker.ready}')
   assert tab.evaluate("""async()=>{const keys=await caches.keys();const cache=await caches.open(keys.find(k=>k.startsWith('bayan-shell-')));const entries=await cache.keys();return entries.length>10&&entries.every(r=>!r.url.includes('/api/'))}""")
   print('Booking to teacher and admin, preferences, certificate and PWA shell OK',flush=True)
   login('S','child')
   tab.click('[data-op=adaptive]')
   for i in range(5):
    tab.locator('#choices button').first.click()
    tab.locator('#choices button').last.click()
   tab.wait_for_selector('dialog h2:text("نتيجة التدريب")')
   tab.click('[data-op=dismiss]')
   tab.click('[data-op=invite]')
   invite=tab.inner_text('dialog h2[dir=ltr]')
   assert len(invite)==10
   tab.click('[data-op=dismiss]')
   tab.click('[data-op=passQR]')
   tab.wait_for_selector('.qrCard')
   image=tab.get_attribute('.qrCard','src')
   tab.reload()
   login('F','Fathalla Omar')
   tab.select_option('#grade','0')
   nav(2)
   assert not tab.locator('[data-op=scanQR]').count()
   tab.select_option('#batchPicker','alpha')
   tab.evaluate('''async src=>{
    const img=new Image();img.src=src;await img.decode()
    const c=document.createElement('canvas');c.width=c.height=300
    const ctx=c.getContext('2d')
    navigator.mediaDevices.getUserMedia=async()=>{setInterval(()=>ctx.drawImage(img,0,0),100);return c.captureStream(10)}
   }''',image)
   tab.click('[data-op=scanQR]')
   tab.wait_for_selector('#qrHint:text("✓")')
   tab.click('[data-op=dismiss]')
   assert tab.input_value('#roll select')=='حاضر'
   tab.click('#roll button.primary')
   tab.wait_for_timeout(400)
   tab.reload()
   login('F','Fathalla Omar')
   tab.select_option('#grade','0')
   nav(2)
   tab.select_option('#batchPicker','alpha')
   assert tab.input_value('#roll select')=='حاضر'
   tab.reload()
   login('S','child')
   tab.reload()
   login('T','Moustafa Fathalla')
   tab.select_option('#grade','0')
   nav(5)
   tab.click('[data-op=discount]')
   tab.fill('#discount [name=amount]','10')
   tab.fill('#discount [name=invite]','0000000000' if invite!='0000000000' else 'FFFFFFFFFF')
   tab.click('#discount button')
   tab.wait_for_selector('dialog .error:text("كود الدعوة")')
   tab.fill('#discount [name=invite]',invite)
   tab.click('#discount button')
   tab.wait_for_selector('#discount',state='detached')
   from contextlib import closing
   with closing(sqlite3.connect(root/'bayan.sqlite')) as sql:
    fees=json.loads(sql.execute('select body from school').fetchone()[0])['students'][0]['fees']
    assert [t['amount'] for k,t in fees.items() if k.startswith('txn:') and t.get('invite')==invite]==[10]
   tab.reload()
   login('S','child')
   print('QR read, attendance, adaptive, watch and invite OK',flush=True)
   solve()
   sequence=tab.locator('#solve label').all_text_contents()
   tab.context.set_offline(True)
   tab.check('#solve [name=a0][value="1"]')
   tab.fill('#solve [name=a1]','إجابة لم تصل بعد')
   tab.wait_for_selector("#saveState:text('تعذّر')")
   assert tab.evaluate("Object.keys(sessionStorage).some(x=>x.startsWith('bayan.pending.'))")
   tab.context.set_offline(False)
   tab.reload()
   def attempt():
    from contextlib import closing
    with closing(sqlite3.connect(root/'bayan.sqlite')) as check:
     return json.loads(check.execute('select body from school').fetchone()[0])['students'][0]['work']['e']
   assert 'draft' not in attempt()
   blocked.unlink()
   tab.wait_for_selector('#bell')
   solve()
   assert sequence==tab.locator('#solve label').all_text_contents()
   assert tab.is_checked('#solve [name=a0][value="1"]')
   assert tab.input_value('#solve [name=a1]')=='إجابة لم تصل بعد'
   tab.wait_for_selector("#saveState:text('أكّد')")
   assert attempt()['draft']==[1,'إجابة لم تصل بعد']
   tab.reload()
   tab.wait_for_selector('#bell')
   solve()
   tab.wait_for_selector("#saveState:text('الخادم')")
   assert tab.input_value('#solve [name=a1]')=='إجابة لم تصل بعد'
   tab.click('#solve button.primary')
   tab.wait_for_selector('#solve',state='detached')
   assert attempt()['score']==1 and attempt()['answers']==[1,'إجابة لم تصل بعد']
   assert tab.evaluate("Object.keys(sessionStorage).every(x=>!x.startsWith('bayan.pending.'))")
   print('Recovery, stable order and final submission OK',flush=True)
   tab.reload()
   for role,user in [('S','child'),('P','family')]:
    login(role,user)
    if role=='P':tab.click('[data-op=familyTickets]')
    else:nav(20)
    tab.fill('#complaint textarea',role+' test ticket')
    tab.click('#complaint button')
    tab.wait_for_selector('.ticket')
    assert tab.locator('.ticket').count()==1
    tab.reload()
   login('F','Fathalla Omar')
   tab.select_option('#grade','0')
   nav(20)
   assert tab.locator('.ticket').count()==2
   tab.locator('[data-op=replyTicket]').first.click()
   tab.fill('#resolve textarea','reply')
   tab.click('#resolve button')
   tab.wait_for_selector('#resolve',state='detached')
   assert not tab.locator('aside [data-id="21"]').count()
   tab.reload()
   login('P','family')
   tab.wait_for_selector('text=آخر ٧ أيام')
   tab.click('[data-op=familyTickets]')
   tab.wait_for_selector('.ticket :text("reply")')
   tab.reload()
   login('T','Moustafa Fathalla')
   tab.select_option('#grade','0')
   nav(20)
   assert tab.locator('.ticket').count()==2
   nav(21)
   tab.click('[data-op=health]')
   tab.wait_for_selector('#healthStatus:text("نجحت")')
   assert tab.input_value('#contacts [name=link]')=='https://ipn.eg/S/moustafafathalla_/instapay/1Boao2'
   tab.fill('#contacts [name=emails]','test@example.org')
   tab.click('#contacts button')
   tab.wait_for_selector('output:text("تم الحفظ")')
   tab.click('.helpFoot a')
   tab.wait_for_selector('a[href="mailto:test@example.org"]')
   tab.reload()
   tab.wait_for_selector('a[href="mailto:test@example.org"]')
   from urllib.parse import urlparse,parse_qs
   link=urlparse(tab.get_attribute('.webMail','href'))
   assert link.hostname=='mail.google.com' and parse_qs(link.query)['to']==['test@example.org']
   wa=urlparse(tab.get_attribute('.chatLink','href'))
   assert wa.hostname=='wa.me' and wa.path=='/201203647599'
   tab.click('[data-op=transfer]')
   assert '01203647599' in tab.inner_text('dialog')
   assert tab.get_attribute('dialog .payDirect','href')=='https://ipn.eg/S/moustafafathalla_/instapay/1Boao2'
   assert 'moustafafathalla_@instapay' in tab.inner_text('dialog')
   assert not errors,errors
   print('Complaints, response, public directory, payment instructions OK')
   browser.close()
 except Exception:
  print(errors)
  raise
 finally:
  proc.terminate();proc.wait()
