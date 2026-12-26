from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,el):
 el.scroll_into_view_if_needed()
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
cases=[('validation',400,1,201),('session',401,0,200),('permission',403,2,200),('missing',404,1,200),('conflict',409,0,201),('service',503,2,200)]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);result={}
 for width,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce',device_scale_factor=1);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  def act(loc):loc.tap() if mobile else loc.click()
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');act(page.locator('[data-city-start="map"]'));act(page.locator('[data-city-map-guide="skills"]'));expect(page.locator('.auth-lab')).to_be_visible(timeout=90000);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  act(page.locator('[data-pern-tab="debug"]'));lab=page.locator('[data-api-debug-lab]');expect(lab).to_be_visible();expect(lab.get_by_role('progressbar')).to_have_attribute('max','6');shot(page,f'debug-intro-{width}.png',lab.locator('header'))
  for i,(id,status,right,recovery) in enumerate(cases):
   expect(lab).to_have_attribute('data-debug-incident',id);expect(lab.locator('[data-debug-status]')).to_have_text('HTTP '+str(status))
   wrong=(right+1)%3;act(lab.locator(f'[data-debug-choice="{wrong}"]'));expect(lab.locator('[data-debug-feedback]')).to_have_attribute('data-debug-feedback','wrong');expect(lab).to_have_attribute('data-debug-count',str(i));expect(lab.locator('[data-debug-recovery]')).to_have_count(0)
   if i==2 and width==1280:shot(page,'desktop-wrong-403.png',lab.locator('[data-debug-feedback]'))
   act(lab.locator(f'[data-debug-choice="{right}"]'));expect(lab.locator('[data-debug-recovery]')).to_contain_text('HTTP '+str(recovery));expect(lab.locator('[data-debug-feedback]')).to_have_attribute('data-debug-feedback','correct');expect(lab).to_have_attribute('data-debug-count',str(i+1));expect(lab.locator(f'[data-debug-choice="{right}"]')).to_be_disabled();expect(lab.locator(f'[data-debug-choice="{right}"]')).to_contain_text('✓')
   if i==2 and width==1280:shot(page,'desktop-correct-403.png',lab.locator('[data-debug-recovery]'))
   if i!=5:act(lab.locator('[data-debug-next]'))
  expect(lab.locator('[data-debug-complete]')).to_be_visible();shot(page,f'complete-{width}.png',lab.locator('[data-debug-complete]'))
  act(page.locator('[data-pern-tab="pern"]'));expect(page.locator('[data-pern-lab]')).to_be_visible();act(page.locator('[data-pern-tab="debug"]'));expect(lab).to_have_attribute('data-debug-count','6')
  act(lab.locator('[data-debug-case="session"]'));expect(lab.locator('[data-debug-recovery]')).to_contain_text('HTTP 200');expect(lab.locator('[data-debug-choice="0"]')).to_be_disabled()
  act(lab.locator('[data-debug-reset]'));expect(lab).to_have_attribute('data-debug-count','0');expect(lab).to_have_attribute('data-debug-incident','validation')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  assert not errors,errors;assert not any('/api/' in u or '/auth/' in u or '/models/' in u for u in req),req
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  result[str(width)]={'language':lang,'cases':len(cases),'noRealRequests':True,'noAward':True,'tabRetainsState':True,'reset':True};print(width,result[str(width)],flush=True);page.close()
 # Physical E navigation to the existing academy; same lab inside 3D world.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('.city-destination:has([data-city-guide="skills"]) > button:first-child').click();expect(cv).to_have_attribute('data-player-x','49.00');page.wait_for_function("()=>document.querySelector('.city-action')?.textContent.includes('مختبر المصادقة')",timeout=60000)
 stage.focus();page.keyboard.press('e');expect(page.locator('.auth-lab')).to_be_visible(timeout=60000);page.locator('[data-pern-tab="debug"]').click();expect(page.locator('[data-api-debug-lab]')).to_be_visible();page.locator('[data-debug-choice="1"]').click();expect(page.locator('[data-debug-recovery]')).to_contain_text('HTTP 201')
 result['world']={'physicalE':True,'case':'validation','success':201};print(result['world'],flush=True);page.close();(OUT/'api-debug.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));b.close()
