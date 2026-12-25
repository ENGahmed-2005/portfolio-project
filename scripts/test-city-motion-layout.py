from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,cdp):(OUT/name).write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
def measured(page,hint,panel):
 r=hint.bounding_box();q=panel.bounding_box();assert r and q and r['y']+r['height']+4<=q['y'],(r,q);return round(q['y']-r['y']-r['height'],1)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results=[]
 for lang,width in [('ar',390),('en',320)]:
  page=b.new_page(viewport={'width':width,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=1);err=[];page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات' if lang=='ar' else 'Quick visit Creative workshop').tap();expect(cv).to_have_attribute('data-player-x','50.00')
  j=page.locator('.city-joystick');r=j.bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']/2;cdp=page.context.new_cdp_session(page)
  def hold():
   r=j.bounding_box();cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2-35,'id':1}]})
  def release():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  hold()
  try:
   expect(cv).to_have_attribute('data-path-blocked','true',timeout=60000);expect(cv).to_have_attribute('data-player-speed','0.000')
   hint=page.locator('.city-blocked-hint');expect(hint).to_be_visible();gap=measured(page,hint,page.locator('.city-next-story'));shot(page,f'{lang}-{width}-blocked.png',cdp)
  finally:release()
  expect(cv).to_have_attribute('data-path-blocked','false');expect(page.locator('.city-blocked-hint')).to_have_count(0)
  page.locator('[data-city-training-toggle]').tap();expect(page.locator('.city-training-hud')).to_be_visible();hold()
  try:
   expect(cv).to_have_attribute('data-path-blocked','true',timeout=60000);trainingGap=measured(page,page.locator('.city-blocked-hint'),page.locator('.city-training-hud'));shot(page,f'{lang}-{width}-training-blocked.png',cdp)
  finally:release()
  expect(cv).to_have_attribute('data-path-blocked','false');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not err,err
  results.append({'lang':lang,'width':width,'storyClearancePx':gap,'trainingClearancePx':trainingGap});print(results[-1],flush=True);page.close()
 (OUT/'motion-layout.json').write_text(json.dumps(results,indent=2));b.close()
