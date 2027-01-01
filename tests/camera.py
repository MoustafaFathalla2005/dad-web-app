"""Two Chromium peers with synthetic video and an ephemeral SQLite school only."""
import os, sys, json, hashlib, secrets, sqlite3, time, tempfile, shutil, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

def worker(role, root):
    student = role == 'pupil'
    port = '32941' if student else '32942'
    env = {k:v for k,v in os.environ.items() if not k.startswith('BAYAN_')}
    srv = subprocess.Popen(['node','server.js'], cwd=root, env={**env,'PORT':port}, stdout=subprocess.PIPE)
    try:
        assert srv.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
            page = browser.new_page(permissions=['camera'])
            page.set_default_timeout(24000)
            page.goto('http://127.0.0.1:'+port)
            page.select_option('[name=role]','S' if student else 'F')
            for field, value in [('username','pupil' if student else 'Fathalla Omar'),('code',(root/'sample.local').read_text())]:
                if field=='code':page.click('#login button.primary')
                page.click('[name='+field+']')
                page.locator('[name='+field+']').press_sequentially(value)
            page.click('#login button.primary')
            if page.is_visible('.menuSwitch[aria-expanded=false]'):page.click('.menuSwitch')
            target=page.locator('aside [data-id="3"]')
            if not target.is_visible():target.locator('xpath=ancestor::details/summary').click()
            page.click('aside [data-id="3"]')
            if not student:page.select_option('#grade',value='0')
            if student:
                page.click('[data-op=start]')
                page.click('[data-op=share]')
                page.wait_for_selector('#solve')
                (root/'started').touch()
                for _ in range(150):
                    if (root/'received').exists():break
                    page.wait_for_timeout(250)
                assert (root/'received').exists(), 'No remote frames'
                page.context.set_offline(True)
                page.fill('#solve textarea','pending answer')
                page.wait_for_selector('.resumeNotice')
                page.context.set_offline(False)
                page.click('[data-op=share]')
                page.wait_for_selector('#solve')
                assert page.input_value('#solve textarea')=='pending answer'
                page.wait_for_selector('#saveState:text("أكّد"),#saveState:text("الخادم")')
                print('Camera reconnect and offline answer restored',flush=True)
            else:
                for _ in range(100):
                    if (root/'started').exists():break
                    page.wait_for_timeout(250)
                page.click('[data-op=monitor]')
                page.select_option('.markTools select','waiting')
                assert not page.locator('[data-op=watch]:visible').count()
                page.select_option('.markTools select','live')
                assert page.locator('[data-op=watch]:visible').count()>0
                start=time.monotonic()
                page.click('[data-op=watch]')
                page.wait_for_function('''()=>{const v=document.querySelector('dialog video');return v && v.srcObject?.active && v.videoWidth>0 && v.currentTime>0}''')
                delay=round((time.monotonic()-start)*1000)
                video=page.locator('dialog video')
                v=video.evaluate('v=>[v.videoWidth,v.videoHeight,v.currentTime,v.srcObject.getAudioTracks().length]')
                page.wait_for_timeout(3500)
                frames=video.evaluate("v=>[v.currentTime,v.getVideoPlaybackQuality().totalVideoFrames]")
                assert v[3]==0 and frames[0]>v[2]+1 and frames[1]>1
                (root/'received').touch()
                print(f'VIDEO {v[0]}x{v[1]} start={delay}ms frames={frames[1]} audio=0',flush=True)
            browser.close()
    finally:
        srv.terminate();srv.wait()

def main():
    src=Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        for n in ('public','api'):shutil.copytree(src/n,root/n)
        shutil.copytree(Path(__file__).resolve().parents[1]/'node_modules/@virustotal/yara-x',root/'node_modules/@virustotal/yara-x')
        for n in ('server.js','package.json'):shutil.copyfile(src/n,root/n)
        # Only swap local JPEG transport for the real WebRTC code in this disposable test.
        f=root/'api/school.js'
        code=f.read_text(encoding='utf8')
        assert "if(local?!" in code and "if(local){" in code
        f.write_text(code.replace('if(local){','if(false){').replace('localVideo:!!local','localVideo:false').replace('if(local?!streams.has(key):','if(false?!streams.has(key):'),encoding='utf8')
        key=secrets.token_urlsafe(30)
        (root/'sample.local').write_text(key)
        (root/'teacher.local').write_text(secrets.token_hex(20))
        (root/'vault.local').write_text(secrets.token_hex(32))
        h=hashlib.sha256(key.encode()).hexdigest()
        data=dict(students=[dict(id='sid',name='Test',username='pupil',hash=h,g=0,fees={},days={},work={})],facultyHash=h,events=[],slots=[],lessons=[],exams=[dict(id='exam',g=0,title='Camera test',minutes=5,q=[dict(text='Test',options=[])])])
        db=sqlite3.connect(root/'bayan.sqlite')
        db.execute('pragma journal_mode=WAL')
        db.execute('create table school(id integer primary key,v integer,body text)')
        db.execute('insert into school values(1,0,?)',(json.dumps(data),))
        db.commit();db.close()
        procs=[]
        for role in ('pupil','teacher'):
            prefix=[]
            if '--netns' in sys.argv:
                prefix=['sudo','ip','netns','exec','bayan-'+role,'sudo','-H','-u',os.environ['USER'],'--','env','PATH='+os.environ['PATH']]
            procs.append(subprocess.Popen(prefix+[sys.executable,str(Path(__file__).resolve()),'worker',role,tmp]))
            time.sleep(.5)
        results=[x.wait(timeout=95) for x in procs]
        assert results==[0,0],results
if __name__=='__main__':
    if 'worker' in sys.argv:worker(sys.argv[2],Path(sys.argv[3]))
    else:main()
