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
    if tab.is_visible('.menuSwitch'):tab.click('.menuSwitch')
    tab.click('.openAll')
    if not tab.is_visible('aside button[data-id="'+i+'"]'):tab.click('.openAll')
    tab.click('aside button[data-id="'+i+'"]')
   def pay():
    goto('5')
    tab.click('[data-op=schoolPayroll]')
    tab.fill('[name=period]','2025-04')
    tab.wait_for_timeout(300)
    tab.click('.teacherPay>summary')
   def save(k):
    tab.click('[data-pay='+k+'] button')
    tab.wait_for_selector('.payPanel [role=status]:text("تم الحفظ")')
    tab.wait_for_timeout(250)
   login('T','Moustafa Fathalla',pw)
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
