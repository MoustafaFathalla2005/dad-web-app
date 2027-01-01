from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile,sys,shutil,subprocess,os,sqlite3,hashlib,secrets,json
src=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
 root=Path(td)
 for n in ('api','public'):shutil.copytree(src/n,root/n)
 shutil.copytree(Path(__file__).resolve().parents[1]/'node_modules/@virustotal/yara-x',root/'node_modules/@virustotal/yara-x')
 for n in ('server.js','package.json'):shutil.copyfile(src/n,root/n)
 pw=secrets.token_urlsafe(24)
 (root/'teacher.local').write_text(pw)
 h=hashlib.sha256(pw.encode()).hexdigest()
 sid='e1d07f52-2f4a-4815-8bb3-08b514a873c3'
 data=dict(students=[dict(id=sid,name='Child',username='child',hash=h,g=0,days={},fees={},work={})],exams=[],lessons=[],events=[],facultyHash=h,guardians=[dict(id='family',username='family',hash=h,children=[sid],name='Parent')],assistants=[dict(id='assistant',username='helper',hash=h,links=[dict(lead='F',levels=[0],limit=[0],permissions=['roll'],cap=['roll'])])])
 data['lessons']=[dict(g=0,id='lesson-one',title='Arabic',text='Grammar',pdf='file1',owner='F',at=1000)]
 db=sqlite3.connect(root/'bayan.sqlite')
 db.execute('create table school(id integer primary key,v integer,body text)')
 db.execute('insert into school values(1,0,?)',(json.dumps(data),));db.commit();db.close()
 proc=subprocess.Popen(['node','server.js'],cwd=root,env={**os.environ,'PORT':'32786'},stdout=subprocess.PIPE)
 proc.stdout.readline()
 try:
  with sync_playwright() as play:
   browser=play.chromium.launch()
   tab=browser.new_context(viewport={'width':390,'height':840}).new_page()
   tab.set_default_timeout(5000)
   errors=[]
   tab.on('pageerror',lambda e:errors.append(str(e)))
   url='http://127.0.0.1:32786/'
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
   def goto(i):
    tab.wait_for_selector('aside.rail')
    if tab.is_visible('.menuSwitch[aria-expanded=false]'):tab.click('.menuSwitch')
    tab.click('.openAll')
    if not tab.is_visible('aside button[data-id="'+i+'"]'):tab.click('.openAll')
    tab.click('aside button[data-id="'+i+'"]')
   def pay():
    goto('5')
    tab.locator('.collectionChart .bar-paid summary').click()
    assert tab.locator('.collectionChart details[open]').count()==1
    tab.click('[data-op=schoolPayroll]')
    tab.fill('[name=period]','2025-04')
    tab.wait_for_timeout(300)
    tab.click('.teacherPay>summary')
   def save(k):
    tab.click('[data-pay='+k+'] button')
    tab.wait_for_selector('.payPanel [role=status]:text("تم الحفظ")')
    tab.wait_for_timeout(250)
   import base64
   book=browser.new_page()
   book.set_content('<html dir="rtl"><p>الفاعل اسم مرفوع يدل على من قام بالفعل.</p><p>المبتدأ اسم مرفوع في بداية الجملة.</p><div style="break-before:page">الماء ضروري لحياة جميع الكائنات الحية.</div></html>')
   pdf=book.pdf()
   book.close()
   con=sqlite3.connect(root/'bayan.sqlite')
   con.execute('insert into files values(?,?)',('file1',base64.b64encode(pdf).decode()))
   con.commit();con.close()
   login('P','family',pw)
   tab.click('[data-op=desk]')
   tab.fill('#deskPanel [name=time]','16:30')
   tab.fill('#deskPanel textarea','اختبار موعد')
   tab.click('#deskPanel button.primary')
   tab.wait_for_selector('#deskPanel article')
   def switch(role,name):
    tab.click('dialog [data-op=dismiss]')
    tab.click('[data-op=logout]')
    tab.wait_for_selector('#login')
    login(role,name,pw)
   switch('F','Fathalla Omar')
   tab.click('[data-op=desk]')
   tab.click('[data-step=approve]')
   tab.wait_for_selector('article:has-text("مقبول")')
   tab.fill('#deskPanel textarea','مهمة متابعة')
   tab.click('#deskPanel button.primary')
   tab.wait_for_selector('article:has-text("مهمة متابعة")')
   switch('A','helper')
   tab.click('[data-op=desk]')
   tab.click('[data-step=done]')
   tab.wait_for_selector('article:has-text("تمت")')
   assert 'اختبار موعد' not in tab.inner_text('#deskPanel')
   switch('S','child')
   goto('4')
   tab.click('[data-op=tutor]')
   tab.click('.voiceCoach [data-mode=start]')
   tab.wait_for_selector('.coachReply:has-text("الفاعل")')
   tab.click('.voiceCoach [data-mode=quiz]')
   tab.fill('#askBook','مريم')
   tab.click('.coachAsk')
   tab.wait_for_selector('.coachReply:has-text("أحسنت")')
   tab.click('#askReset')
   tab.fill('#askBook','الماء')
   tab.wait_for_selector('#citations:has-text("ص 2")')
   assert not tab.locator('#openDraft').count()
   tab.select_option('#difficulty',index=1)
   assert tab.locator('#studyCards details:visible').count()==1
   tab.select_option('#difficulty',index=0)
   assert tab.locator('#studyCards details:visible').count()>=2
   switch('T','Moustafa Fathalla')
   tab.select_option('#grade','0')
   goto('4')
   tab.click('[data-op=tutor]')
   tab.check('#choiceDraft')
   tab.check('[data-draft="0"]')
   tab.click('#openDraft')
   assert tab.input_value('#exam [name=lesson]')=='lesson-one'
   assert tab.input_value('#questions textarea')
   assert tab.locator('#questions fieldset input').count()==4
   assert tab.input_value('#questions select')=='1'
   tab.click('dialog [data-op=dismiss]')
   goto('0')
   goto('21')
   tab.click('[data-op=automation]')
   tab.wait_for_selector('a[href^="https://t.me/share"]')
   assert 'حجوزات جديدة' in tab.inner_text('dialog')
   tab.click('dialog [data-op=dismiss]')
   goto('0')
   print('PDF Arabic citations, draft, appointment, teacher and assistant task OK')
   tab.wait_for_selector('.setupPanel')
   goto('17')
   tab.click('[data-followup] summary')
   assert tab.locator('[data-followup][open]').count()==1
   goto('0')
   tab.wait_for_selector('.setupPanel')
   for width in [360,1280]:
    tab.set_viewport_size(dict(width=width,height=920))
    tab.evaluate("document.fonts.ready")
    assert tab.locator('.setupPanel button').count()==3
    assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
    tab.locator('.setupPanel').screenshot(path=str(Path(sys.argv[1])/('panel'+str(width)+'.png'))) if len(sys.argv)>1 else None
   tab.evaluate("document.documentElement.dataset.mode='dark'")
   tab.locator('.setupPanel').screenshot(path=str(Path(sys.argv[1])/'dark.png')) if len(sys.argv)>1 else None
   tab.locator('.setupPanel button').first.click()
   tab.click('[data-op=finance]')
   tab.wait_for_selector('.financePanel')
   assert tab.locator('[data-evaluation]').count()==1
   tab.click('.decision > summary')
   before=tab.inner_text('.finTop')
   tab.click('[data-calculate]')
   assert 'فتح مجموعة واحدة' in tab.inner_text('.modelResult')
   assert 'الاختيار المتوازن' in tab.inner_text('.modelResult')
   tab.select_option('[data-budget]','3')
   tab.click('[data-calculate]')
   assert 'اختبرنا 8 حالات' in tab.inner_text('.modelResult')
   tab.fill('[data-model=p0]','55')
   assert 'تغيّرت' in tab.inner_text('.modelResult')
   tab.click('[data-calculate]')
   assert 'مجموع الاحتمالات' in tab.inner_text('.modelResult')
   assert tab.inner_text('.finTop')==before
   tab.click('.decision > summary')
   tab.fill('[data-ask]','مين أكتر مدرس بيحقق أرباح؟')
   assert 'صافي' in tab.inner_text('[data-answer]')
   tab.on('dialog',lambda d:d.accept())
   def action(k):
    form=tab.locator('[data-ledger='+k+']')
    form.locator('..').locator('summary').first.click()
    form.locator('[name=note]').fill('test')
    if k=='adjust':form.locator('[name=amount]').fill('150')
    form.locator('button').click()
    tab.wait_for_selector('.financePanel [role=status]')
    tab.wait_for_timeout(350)
   action('adjust')
   action('close')
   assert not tab.locator('[data-ledger=adjust]').count()
   with tab.expect_download() as d:tab.click('[data-fin=excel]')
   import zipfile
   with zipfile.ZipFile(d.value.path()) as z:assert b'150' in z.read('xl/worksheets/sheet1.xml')
   if len(sys.argv)>1:
    import openpyxl,io
    assert openpyxl.load_workbook(io.BytesIO(d.value.path().read_bytes())).active['I3'].value==150
   assert len(tab.pdf(format='A4'))>5000
   action('reopen')
   assert tab.locator('[data-ledger=adjust]').count()
   assert not errors,errors
   print('Mobile, desktop, finance controls, XLSX, PDF and reopening OK')
   browser.close()
 finally:
  proc.terminate();proc.wait()
