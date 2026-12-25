from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
seed='localStorage.setItem("amk-city-progress-v2",JSON.stringify({visited:["experience","khotwa","menupilot"],completed:["experience","khotwa","menupilot"],collected:[],destroyed:[]}))'
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,element=None):
 if element:element.scroll_into_view_if_needed()
 page.wait_for_timeout(200)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.add_init_script(seed);requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000)
 page.locator('.city-directory button').filter(has_text='مكتبة رُكزة').click()
 lab=page.locator('.rukza-lab');expect(lab).to_be_visible(timeout=30000)
 def click(name):lab.get_by_role('button',name=name).click()
 def phase(v):expect(lab).to_have_attribute('data-lab-phase',v,timeout=20000)
 def finish(test=True):
  click('ابدأ جلسة التركيز');phase('running');click('اكتب مخططًا أوليًا')
  if test:
   click('أوقف الجلسة مؤقتًا');phase('paused');content=lab.locator('.rl-timeline').inner_text();page.wait_for_timeout(1500);assert lab.locator('.rl-timeline').inner_text()==content;click('استأنف الجلسة')
  phase('decision');click('استراحة مقصودة');phase('break')
  if test:shot(page,'rukza-break.png',lab.locator('.rl-heading'));pause=lab.locator('.rl-timeline').inner_text();page.wait_for_timeout(1300);assert lab.locator('.rl-timeline').inner_text()==pause
  click('أنا مستعد للعودة');phase('running')
  phase('decision');click('مهمة استعادة قصيرة');phase('recovery');expect(lab.get_by_role('button',name='عُد بهذه الخطة')).to_be_disabled()
  lab.get_by_role('radio').first.check();click('عُد بهذه الخطة');phase('running');click('جهّز مثالًا واحدًا للواجهة البرمجية')
  phase('decision');click('تابع المهمة');phase('running')
  phase('decision');click('تابع المهمة');phase('running')
  phase('reflection');expect(lab.get_by_role('button',name='أنه المحاكاة')).to_be_disabled()
  lab.get_by_role('radio').first.check();click('أنه المحاكاة');phase('complete');expect(lab).to_have_attribute('data-lab-complete','yes')
 finish();page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.includes('rukza')")
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='rukza').length")==1
 shot(page,'rukza-complete.png',lab.locator('.rl-heading'));click('جرّب نهجًا آخر');phase('idle')
 finish(False);assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='rukza').length")==1
 assert not any('/models/' in u or '/api/' in u for u in requests),requests
 print('Map: real 24-second timeline, pause/resume, break, recovery selection guard, two task steps, reflection & completion, XP once/replay, zero API/model requests.',flush=True)
 page.get_by_role('button',name='أغلق المحطة').click();page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=page.locator('canvas[data-city-canvas]');assert int(canvas.get_attribute('data-school-triangles'))>2000;assert int(canvas.get_attribute('data-camera-cells'))>100
 page.locator('.city-directory button').filter(has_text='مدرسة خطوة').click();expect(page.locator('.city-location')).to_contain_text('مدرسة خطوة');shot(page,'school-lite.png',page.locator('.city-stage'))
 page.locator('.city-directory button').filter(has_text='مطعم MenuPilot').click();expect(page.locator('.city-location')).to_contain_text('مطعم MenuPilot');shot(page,'cafe-lite.png',page.locator('.city-stage'))
 page.locator('.city-directory button').filter(has_text='مكتبة رُكزة').click();page.locator('.city-action button').first.click();expect(lab).to_be_visible(timeout=30000);assert not any('/models/' in u or '/api/' in u for u in requests);assert not errors,errors
 print('Lite: real school/cafe camera entry and Rukza 3D lab, zero model/API requests; no errors.',flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mobile.add_init_script(seed);mobile.goto(base+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000)
 mobile.locator('.city-directory button').filter(has_text='مكتبة رُكزة').tap();ml=mobile.locator('.rukza-lab');expect(ml).to_be_visible(timeout=30000)
 ml.get_by_role('button',name='ابدأ جلسة التركيز').tap();expect(ml).to_have_attribute('data-lab-phase','running');ml.get_by_role('button',name='أوقف الجلسة مؤقتًا').tap();expect(ml).to_have_attribute('data-lab-phase','paused')
 assert ml.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),"horizontal overflow"
 shot(mobile,'mobile-rukza.png',ml.locator('.rl-heading'));print('Mobile touch start/pause, no horizontal overflow.',flush=True)
 b.close()
