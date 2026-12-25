from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
base=os.environ['CITY_BASE']; out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
seed='localStorage.setItem("amk-city-progress-v2",JSON.stringify({visited:["experience"],completed:["experience"],collected:[],destroyed:[]}))'
def shot(page,name,element=None):
 if element:element.scroll_into_view_if_needed()
 page.wait_for_timeout(180)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.add_init_script(seed);requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000)
 page.locator('.city-directory button').filter(has_text='مدرسة خطوة').click()
 lab=page.locator('.khotwa-lab');expect(lab).to_be_visible(timeout=30000)
 def click(name):lab.get_by_role('button',name=name).click()
 def phase(v):expect(lab).to_have_attribute('data-lab-phase',v)
 def bad():expect(lab.locator('.kl-feedback')).to_have_attribute('data-feedback-ok','no')
 def flow(test_bad=True):
  lab.locator('.kl-evidence input').first.check()
  if test_bad:
   lab.get_by_role('radio').nth(1).check();click('احفظ الأدلة المختارة');bad();phase('evidence')
  lab.get_by_role('radio').first.check()
  if test_bad:shot(page,'evidence.png',lab.locator('.kl-card-head'))
  click('احفظ الأدلة المختارة');phase('draft')
  lab.get_by_role('combobox').first.select_option('8');lab.get_by_role('combobox').nth(1).select_option('4')
  click('احفظ المسودة للمراجعة');phase('review')
  if test_bad:click('سجّل الاعتماد التجريبي');bad();phase('review')
  lab.get_by_role('checkbox').first.check();lab.get_by_role('checkbox').nth(1).check()
  click('سجّل الاعتماد التجريبي');phase('sessions')
  nums=lab.get_by_role('spinbutton')
  if test_bad:
   nums.first.fill('10');nums.nth(1).fill('8');click('احفظ الجلسة الوهمية');bad();phase('sessions')
  for correct in ['5','6']:
   nums.first.fill('10');nums.nth(1).fill(correct);click('احفظ الجلسة الوهمية')
  phase('complete');expect(lab).to_have_attribute('data-lab-complete','yes')
  for n in ['40%','50%','60%']:expect(lab.locator('.kl-bars')).to_contain_text(n)
 flow()
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.includes('khotwa')")
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='khotwa').length")==1
 shot(page,'khotwa-progress.png',lab.locator('.kl-bars'))
 click('أعد المختبر');phase('evidence');flow(False)
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='khotwa').length")==1
 assert not any('/models/' in u or '/api/' in u or 'gemini' in u for u in requests),requests
 print('Map: evidence, incorrect unobserved score rejected, review required, exaggerated score rejected, actual 40/50/60, XP once and replay. No model/API request.',flush=True)
 page.get_by_role('button',name='أغلق المحطة').click()
 page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=page.locator('canvas[data-city-canvas]')
 expect(canvas).to_have_attribute('data-garden-triangles','7514')
 page.locator('.city-directory button').filter(has_text='مدرسة خطوة').click();expect(page.locator('.city-location')).to_contain_text('مدرسة خطوة')
 shot(page,'school.png',page.locator('.city-stage'));page.locator('.city-action button').first.click();expect(lab).to_be_visible(timeout=30000)
 page.get_by_role('button',name='أغلق المحطة').click()
 page.locator('[data-scenery="garden"]').click();expect(canvas).to_have_attribute('data-player-x','134.20',timeout=30000)
 expect(canvas).to_have_attribute('data-player-z','155.30');assert float(canvas.get_attribute('data-ground-y'))>3
 shot(page,'garden.png',page.locator('.city-stage'));page.keyboard.down('w');page.wait_for_timeout(1200);page.keyboard.up('w');page.wait_for_timeout(400)
 x=float(canvas.get_attribute('data-player-x'));z=float(canvas.get_attribute('data-player-z'));assert math.hypot(x-134.2,z-155.3)>.5,(x,z)
 shot(page,'garden-walk.png',page.locator('.city-stage'))
 assert not any('/models/' in u or '/api/' in u for u in requests);assert not errors,errors
 print('Lite 3D: school opens real lab, garden at terrain height, actual keyboard walking, no model/API requests.',flush=True)
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mobile.add_init_script(seed);mobile.goto(base+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000)
 mobile.locator('.city-directory button').filter(has_text='مدرسة خطوة').tap();ml=mobile.locator('.khotwa-lab');expect(ml).to_be_visible(timeout=30000)
 ml.locator('.kl-evidence input').first.tap();ml.get_by_role('radio').first.tap();ml.get_by_role('button',name='احفظ الأدلة المختارة').tap();expect(ml).to_have_attribute('data-lab-phase','draft')
 assert ml.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),"horizontal lab overflow"
 shot(mobile,'mobile-draft.png',ml.locator('.kl-card-head'))
 print('Mobile emulated touch: evidence validated and draft opens without horizontal overflow.',flush=True)
 b.close()
