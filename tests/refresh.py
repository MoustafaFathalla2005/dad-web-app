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
 db=sqlite3.connect(root/'bayan.sqlite')
 db.execute('create table school(id integer primary key,v integer,body text)')
 db.execute('insert into school values(1,0,?)',(json.dumps(data),));db.commit();db.close()
 proc=subprocess.Popen(['node','server.js'],cwd=root,env={**os.environ,'PORT':'32782'},stdout=subprocess.PIPE)
 proc.stdout.readline()
 try:
  with sync_playwright() as play:
   browser=play.chromium.launch()
   tab=browser.new_context(viewport={'width':390,'height':840}).new_page()
   tab.set_default_timeout(5000)
   errors=[]
   tab.on('pageerror',lambda e:errors.append(str(e)))
   url='http://127.0.0.1:32782/'
   tab.goto(url)
   def locked(t):
    t.wait_for_selector('#login')
    assert not t.locator('aside,#bell,[name=username],[name=code],dialog[open]').count()
    assert t.input_value('[name=role]')==''
   def login(role,user):
    tab.select_option('[name=role]',role)
    assert not tab.input_value('[name=username]') and not tab.locator('[name=code]').count()
    tab.click('[name=username]');tab.locator('[name=username]').press_sequentially(user)
    tab.click('#login button.primary')
    assert tab.input_value('[name=code]')==''
    assert tab.locator('#savedLogin').is_visible()
    if role=='T':
     tab.evaluate('''()=>{navigator.credentials.get=async opts=>{
      if(!opts.password||opts.mediation!=='required')throw Error()
      return window.testChoice
     }}''')
     for choice in [None,dict(id='different',password='sample')]:
      tab.evaluate('choice=>window.testChoice=choice',choice)
      tab.click('#savedLogin')
      assert not tab.input_value('[name=code]')
     tab.evaluate('choice=>window.testChoice=choice',dict(id=user.upper(),password=pw))
     tab.click('#savedLogin')
    else:
     tab.click('[name=code]');tab.locator('[name=code]').press_sequentially(pw)
     tab.click('#login button.primary')
    tab.wait_for_selector('#bell')
   tab.select_option('[name=role]','S')
   for key in ['username']:
    tab.click('[name='+key+']')
    assert tab.locator('[name='+key+']').evaluate('x=>x.readOnly && x.autocomplete==="off"')
   tab.evaluate('''()=>{document.querySelector('[name=username]').value='child'}''')
   tab.click('#login button')
   tab.wait_for_selector('#loginError:text("بنفسك")')
   assert not tab.locator('[name=code]').count() and tab.input_value('[name=username]')==''
   tab.reload()
   def enter_pair(name,code):
    tab.locator('[name=username]').press_sequentially(name)
    tab.click('#login button.primary')
    tab.locator('[name=code]').press_sequentially(code)
    tab.click('#login button.primary')
   for role in ['T','F','S','A','P']:
    tab.select_option('[name=role]',role)
    enter_pair('admin','0000')
    if role in ['T','F']:
     tab.wait_for_selector('#loginError:text("المعاينة")')
     continue
    tab.wait_for_selector('#login .trialLabel')
    assert not tab.locator('#bell').count()
    enter_pair('Moustafa Fathalla',pw)
    tab.wait_for_selector('main > .trialLabel')
    assert not tab.locator('aside [data-id="21"],aside [data-id="13"],aside [data-id="14"]').count()
    if role=='S':
     tab.click('.bellBtn')
     tab.locator('[data-op=readOne]').first.click()
     tab.locator('[data-op=unreadOne]').first.click()
     assert tab.locator('[data-op=readOne]').count()
     count=tab.locator('[data-op=dismissNotice]').count()
     assert count>0
     tab.locator('[data-op=dismissNotice]').first.click()
     assert tab.locator('[data-op=dismissNotice]').count()==count-1
     tab.click('[data-op=dismiss]')
    if role=='P':
     assert tab.locator('.siblings button').count()==2
     tab.locator('.siblings button').last.click()
    else:
     tab.keyboard.press('Control+k')
     tab.locator('[data-go="19"]').first.click()
     tab.wait_for_selector('.bookTile')
     assert tab.locator('.bookTile').count()==2
     assert not tab.locator('[data-op=resource]').count()
     for width in [320,390,1280]:
      tab.set_viewport_size(dict(width=width,height=900))
      assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
     tab.click('[data-op=term][data-id="2"]')
     tab.wait_for_selector('.noBook')
    tab.reload()
    tab.wait_for_selector('main > .trialLabel')
    if role!='P':tab.wait_for_selector('.bookRoom [data-id="2"][aria-pressed=true]')
    tab.click('[data-op=logout]')
    locked(tab)
   tab.set_viewport_size(dict(width=390,height=840))
   print('Admin-only previews, role boundaries, book shelves, logout and reload OK',flush=True)
   for role,user in [('T','Moustafa Fathalla'),('F','Fathalla Omar'),('S','child'),('P','family'),('A','helper')]:
    locked(tab);login(role,user)
    assert not tab.locator('.chatLink,.webMail,[data-op=transfer]').count()
    assert tab.locator('.preferences').count()==1
    for width in [1280,320,390]:
     tab.set_viewport_size(dict(width=width,height=840))
     bar=tab.locator('#bell button,#bell .helpTool')
     assert bar.count()==4
     assert not tab.locator('#bell .helpTool').inner_text().strip()
     assert tab.locator('.helpFoot a svg').count()==1
     assert bar.evaluate_all('xs=>{const r=xs.map(x=>x.getBoundingClientRect());return r.every(x=>x.left>=0&&x.right<=innerWidth&&Math.abs(x.top-r[0].top)<2&&x.width===r[0].width)}')
    for action in ['theme','installApp']:
     tab.click('#bell [data-op='+action+']')
     tab.click('dialog [data-op=dismiss]')
    sidebar=tab.locator('aside [data-op=nav]').evaluate_all('items=>items.map(x=>x.dataset.id)')
    if role!='P':
     if tab.is_visible('.menuSwitch'):tab.click('.menuSwitch')
     tab.click('.openAll')
     assert not tab.locator('.rail details:not([open])').count()
     tab.locator('.rail summary').first.click()
     assert tab.locator('.rail details:not([open])').count()==1
     tab.fill('.routeSearch input','الإدارة')
     if role!='T':assert not tab.locator('.rail button[data-op=nav]:visible').count()
     tab.fill('.routeSearch input','')
     assert tab.locator('.rail details:not([open])').count()==1
     assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth")
    tab.click('.helpFoot a')
    tab.wait_for_selector('.aboutPage')
    listed=tab.locator('.guide li a').evaluate_all("items=>items.map(x=>x.hash.slice(6))")
    assert listed==(['0','20'] if role=='P' else sorted(sidebar,key=int)),(role,listed,sidebar)
    assert ('21' in listed)==(role=='T')
    if role=='A':assert '3' not in listed and '18' not in listed and '20' not in listed
    tab.click('.quickHelp')
    assert tab.get_attribute('.chatLink','href').startswith('https://wa.me/201203647599?')
    assert tab.is_visible('[data-op=transfer]')
    assert tab.evaluate('document.documentElement.scrollWidth<=innerWidth')
    tab.click('.guide a[href="#page-0"]')
    tab.wait_for_selector('#bell')
    if role!='T':
     tab.evaluate("location.hash='page-21'")
     tab.wait_for_url(url)
     assert not tab.locator('#contacts').count()

    if role=='T':
     tab.set_viewport_size({'width':1280,'height':820})
     tab.click('.shrink')
     assert tab.locator('.rail').bounding_box()['width']==78
     tab.locator('.rail summary').first.hover()
     tab.wait_for_selector('.railTip:visible')
     tab.locator('.rail summary').first.click()
     tab.click('aside [data-id="4"]')
     assert tab.is_visible('.rail.compact')
     tab.locator('.rail summary').last.click()
     tab.wait_for_selector('.flyTitle:visible')
     tab.keyboard.press('Escape')
     assert not tab.locator('[data-fly]').count()
     tab.click('.shrink')
     assert tab.locator('.rail').bounding_box()['width']==264
     tab.set_viewport_size({'width':390,'height':840})
     if tab.is_visible('.menuSwitch[aria-expanded=false]'):tab.click('.menuSwitch')
     target=tab.locator('aside [data-id="14"]')
     if not target.is_visible():target.locator('xpath=ancestor::details/summary').click()
     tab.click('aside [data-id="14"]');tab.click('[data-op=instructor][data-id=F]')
     tab.click('.passwordChange summary')
     tab.fill('[name=custom]',secrets.token_urlsafe(22))
     tab.click('button[value=save]')
     tab.wait_for_selector('dialog[open]',state='detached')
     if tab.is_visible('.menuSwitch[aria-expanded=false]'):tab.click('.menuSwitch')
     target=tab.locator('aside [data-id="1"]')
     if not target.is_visible():target.locator('xpath=ancestor::details/summary').click()
     tab.click('aside [data-id="1"]');tab.click('[data-op=account]')
     tab.fill('dialog [name=name]','Transient')
     tab.fill('dialog [name=username]','temporary')
     tab.fill('dialog [name=fee]','1')
     tab.click('#account button')
     tab.wait_for_selector('dialog input[readonly][dir=ltr]')
    two=tab.context.new_page();two.goto(url);locked(two);two.close()
    if tab.is_visible('dialog[open]'):tab.click('[data-op=dismiss]')
    if role!='P':
     tab.keyboard.press('Control+k')
     tab.locator('[data-go="19"]').first.click()
     tab.click('[data-op=term][data-id="2"]')
     assert bool(tab.locator('[data-op=resource]').count())==(role=='T')
    if role!='P':
     if role!='S':tab.select_option('#grade','0')
     sample=b'%PDF-1.4\n'+b' '*3200000+b'xref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n3200009\n%%EOF'
     if role=='T':
      for category in [0,1,2]:
       tab.click(f'[data-op=resource][data-id="{category}"]')
       tab.fill('#resource [name=title]',f'Example {category}')
       if category==2:
        tab.select_option('#materialType','file')
        tab.set_input_files('[name=material]',dict(name='notes.pdf',mimeType='application/pdf',buffer=sample))
       else:tab.fill('#resource [name=url]','https://example.org/book')
       tab.click('#resource button')
       tab.wait_for_selector('#resource',state='detached',timeout=15000)
     tab.wait_for_selector('[data-op=downloadMaterial]')
     with tab.expect_download(timeout=15000) as download:
      tab.click('[data-op=downloadMaterial]')
     assert download.value.path().read_bytes()==sample
     assert tab.locator('a[href="https://example.org/book"]').count()==2
    for _ in range(3):
     tab.reload()
     tab.wait_for_selector('#bell')
     if role=='P':tab.wait_for_selector('.familybar')
     else:tab.wait_for_selector('.bookRoom [data-id="2"][aria-pressed=true]')
    if role=='S':
     offline='''(() => {
      const original=window.fetch
      window.fetch=(url,opts)=>sessionStorage.testOffline && JSON.parse(opts?.body||'{}').op==='logout'
       ? Promise.reject(new TypeError('offline')) : original(url,opts)
     })()'''
     tab.add_init_script(offline)
     tab.evaluate(offline)
     tab.evaluate("sessionStorage.testOffline='1'")
     tab.click('[data-op=logout]')
     tab.wait_for_selector('.exit-status button')
     assert not tab.locator('#login,aside,#bell').count()
     tab.reload()
     tab.wait_for_selector('.exit-status button')
     tab.evaluate("sessionStorage.removeItem('testOffline')")
     tab.evaluate("window.dispatchEvent(new Event('online'))")
    elif role=='F':
     tab.evaluate('''() => {
      const original=window.fetch
      window.fetch=(url,opts)=>JSON.parse(opts?.body||'{}').op==='logout'
       ? new Promise(resolve=>{window.finishExit=()=>resolve(original(url,opts))})
       : original(url,opts)
     }''')
     tab.click('[data-op=logout]')
     assert tab.locator('.exit-status').count() and not tab.locator('#login,aside').count()
     tab.evaluate('window.finishExit()')
    else:tab.click('[data-op=logout]')
    locked(tab)
    assert not any(c['name']=='bayan' and c['value'] for c in tab.context.cookies())
    tab.reload();locked(tab)
    print(role,'reload x3, new tab, manual sign-in, logout OK',flush=True)
   login('T','Moustafa Fathalla')
   tab.click('.pageMenu summary')
   tab.click('[data-op=officeOpen]')
   form=tab.locator('#officePolicy')
   target=form.locator('[name=target]')
   target.select_option('A:assistant:F')
   assert not form.evaluate('form=>form.checkValidity()')
   for k in ['fees','settings','accounts']:form.locator('[name='+k+']').select_option('1')
   prompts=[]
   def cancel_policy(d):
    prompts.append(d.message)
    d.dismiss()
   tab.once('dialog',cancel_policy)
   form.locator('button.primary').click()
   assert len(prompts)==1 and 'helper' in prompts[0] and prompts[0].count('عرض فقط')==3
   assert form.is_visible()
   tab.once('dialog',lambda d:d.accept())
   form.locator('button.primary').click()
   form.wait_for(state='hidden')
   tab.reload()
   tab.click('.pageMenu summary')
   tab.click('[data-op=officeOpen]')
   target.select_option('A:assistant:F')
   assert form.locator('[name=accounts]').input_value()=='1'
   target.select_option('F:F')
   assert form.locator('[name=accounts]').input_value()==''
   tab.click('dialog [data-op=dismiss]')
   tab.keyboard.press('Control+k')
   tab.fill('#jumpSearch','صحة')
   tab.keyboard.press('Enter')
   tab.click('[data-op=identity]')
   tab.check('[name=scheme][value=blue]')
   tab.set_input_files('#newLogo',src/'public/bayan-192.png')
   tab.wait_for_selector('#logoPreview[src^="data:image/png"]')
   tab.click('#publishStyle')
   tab.wait_for_selector('html[data-scheme=blue] .brand img[src^="data:image/png"]')
   tab.click('[data-op=logout]')
   login('S','child')
   tab.keyboard.press('Control+k')
   assert not tab.locator('[data-go="21"]').count()
   for i in ['3','4']:
    tab.locator('[data-star="'+i+'"]').first.click()
    tab.wait_for_selector('#jumpState:text("تم الحفظ")')
   tab.click('#arrange')
   tab.click('[data-set=favorites] [data-move="1"]:enabled')
   tab.locator('[data-set=order] .sortRow').first.drag_to(tab.locator('[data-set=order] .sortRow').nth(1))
   tab.click('#sortSave')
   tab.wait_for_selector('#jumpSearch')
   assert tab.locator('.rail details').first.get_attribute('data-section')=='3'
   tab.locator('[data-go="4"]').first.click()
   tab.wait_for_selector('aside [data-id="4"].active',state='attached')
   tab.keyboard.press('Control+k')
   tab.wait_for_selector('#forget:visible')
   tab.click('[data-op=dismiss]')
   tab.wait_for_timeout(350)
   tab.click('[data-op=logout]')
   login('F','Fathalla Omar')
   tab.keyboard.press('Control+k')
   assert not tab.locator('[data-star][aria-pressed=true]').count()
   tab.click('[data-op=dismiss]')
   tab.click('[data-op=logout]')
   tab=browser.new_context(viewport={'width':390,'height':840},has_touch=True,is_mobile=True).new_page()
   tab.set_default_timeout(6000)
   tab.goto(url)
   login('S','child')
   tab.click('.menuSwitch')
   assert tab.locator('aside details').first.get_attribute('data-section')=='3'
   tab.click('.quickMenu')
   assert tab.locator('[data-go]').first.get_attribute('data-go')=='4'
   assert tab.locator('#forget').is_visible()
   assert tab.locator('[data-star="3"][aria-pressed=true]').count()
   assert tab.get_attribute('html','data-scheme')=='blue'
   assert tab.evaluate("document.documentElement.scrollWidth<=innerWidth")
   print('Manual sign-in, palettes, logo, search, recent, isolated preferences and cross-device ordering OK')
   assert not errors,errors
   browser.close()
 finally:
  proc.terminate();proc.wait()
