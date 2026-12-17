from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,sys,shutil,subprocess,os,sqlite3,hashlib,secrets,json
src=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
 root=Path(td)
 for n in ('api','public'):shutil.copytree(src/n,root/n)
 for n in ('server.js','package.json'):shutil.copyfile(src/n,root/n)
 pw=secrets.token_urlsafe(24)
 (root/'teacher.local').write_text(pw)
 h=hashlib.sha256(pw.encode()).hexdigest()
 sid='e1d07f52-2f4a-4815-8bb3-08b514a873c3'
 data=dict(students=[dict(id=sid,name='Child',username='child',hash=h,g=0,days={},fees={},work={})],exams=[],lessons=[],events=[],facultyHash=h,guardians=[dict(id='family',username='family',hash=h,children=[sid],name='Parent')],assistants=[dict(id='assistant',username='helper',hash=h,links=[dict(lead='F',levels=[0],limit=[0],permissions=['roll'],cap=['roll'])])])
 db=sqlite3.connect(root/'bayan.sqlite')
 db.execute('create table school(id integer primary key,v integer,body text)')
 db.execute('insert into school values(1,0,?)',(json.dumps(data),));db.commit();db.close()
 proc=subprocess.Popen(['node','server.js'],cwd=root,env={**os.environ,'PORT':'32783'},stdout=subprocess.PIPE)
 proc.stdout.readline()
 try:
  with sync_playwright() as play:
   browser=play.chromium.launch()
   tab=browser.new_context(viewport={'width':390,'height':840}).new_page()
   tab.set_default_timeout(5000)
   errors=[]
   tab.on('pageerror',lambda e:errors.append(str(e)))
   url='http://127.0.0.1:32783/'
   tab.goto(url)
   def locked(t):
    t.wait_for_selector('#login')
    assert not t.locator('aside,#bell,[name=username],[name=code],dialog[open]').count()
    assert t.input_value('[name=role]')==''
   def login(role,name,code):
    tab.select_option('[name=role]',role)
    tab.locator('[name=username]').press_sequentially(name)
    tab.click('#login button.primary')
    tab.locator('[name=code]').press_sequentially(code)
    tab.click('#login button.primary')
   def work(k,id=None):
    tab.locator('[data-work="'+k+'"]'+('[data-key="'+id+'"]' if id else '')).first.click()
   def fields(**kw):
    for k,v in kw.items():tab.fill('dialog [name='+k+']',v)
   def save(issued=False):
    tab.click('.programForm .primary')
    tab.wait_for_selector('.programForm',state='detached')
    if issued:
     value=tab.input_value('dialog input[readonly]')
     tab.click('dialog [data-op=dismiss]')
     return value
   def logout():
    tab.click('[data-op=logout]')
    locked(tab)
   login('T','Moustafa Fathalla',pw)
   tab.click('[data-op=programs]')
   work('teacher')
   fields(name='Teacher',username='newteacher')
   teacher=save(True)
   work('create')
   fields(title='Diploma',subject='Math',start='2024-01-01',end='2032-01-01',price='200',rate='80')
   tab.select_option('dialog [name=teacher]',label='Teacher')
   save()
   work('tab','members')
   work('student')
   fields(name='Internal')
   save()
   work('student')
   tab.check('dialog [name=online]')
   fields(name='Online',username='newstudent')
   student=save(True)
   assert tab.locator('#workspace').inner_text().count('Internal')==1
   work('tab','finance')
   work('payment')
   fields(amount='120',note='cash')
   save()
   logout()
   login('D','newteacher',teacher)
   work('open')
   assert not tab.locator('[data-work=create],aside,[data-key=finance]').count()
   work('session')
   fields(when='2025-01-01T14:00',minutes='90',topic='Geometry')
   save()
   work('attendance')
   tab.locator('[name=present]').last.check()
   tab.check('[name=complete]')
   save()
   work('tab','materials')
   work('lesson')
   fields(title='Workbook',body='test lesson')
   tab.set_input_files('[name=material]',dict(name='test.pdf',mimeType='application/pdf',buffer=b'%PDF-1.4 test'))
   save()
   work('exam')
   fields(title='Quiz',body='Choose',questions='2+2|2|3|4|5|3')
   save()
   logout()
   login('D','newstudent',student)
   work('open')
   tab.reload()
   work('tab','materials')
   assert 'Internal' not in tab.locator('#workspace').inner_text()
   tab.locator('[data-work=item]').last.click()
   with tab.expect_download() as download:tab.click('#grab')
   assert download.value.path().read_bytes()==b'%PDF-1.4 test'
   tab.click('dialog [data-op=dismiss]')
   work('item')
   tab.select_option('[name=answers]',label='4')
   assert tab.input_value('[name=answers]')=='3'
   save()
   work('item')
   assert '1 / 1' in tab.locator('dialog').inner_text()
   tab.click('dialog [data-op=dismiss]')
   logout()
   login('T','Moustafa Fathalla',pw)
   tab.click('[data-op=programs]')
   work('reports')
   assert 'Teacher' in tab.locator('dialog').inner_text()
   assert not errors,errors
   print('Independent course: sign-in, enrollment, billing, attendance, file, quiz, reload, report OK')
   browser.close()
 finally:
  proc.terminate();proc.wait()