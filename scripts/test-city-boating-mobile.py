from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');errs=[];req=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap()
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="coast"]').tap();expect(cv).to_have_attribute('data-player-x','-122.00')
 joy=page.locator('.city-joystick');expect(joy).to_be_visible();r=joy.bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']*.19
 c=page.context.new_cdp_session(page)
 c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:expect(cv).to_have_attribute('data-boat-board','true',timeout=40000)
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 c.detach();expect(cv).to_have_attribute('data-player-speed','0.000',timeout=20000)
 page.locator('.city-action button').first.tap();expect(cv).to_have_attribute('data-boating','true',timeout=20000);expect(cv).to_have_attribute('data-camera-mode','boat',timeout=20000);shot(page,'mobile-boat.png')
 joy=page.locator('.city-joystick');r=joy.bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']*.19
 c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:
  expect(cv).to_have_attribute('data-boat-wake-visible','true',timeout=30000);expect(cv).to_have_attribute('data-boat-wake-static','true');expect(cv).to_have_attribute('data-boat-wake-phase','0.000');expect(cv).to_have_attribute('data-boat-wake-offset','1.95');page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerSpeed>3.5",timeout=30000);shot(page,'mobile-boat-static-wake.png')
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
 page.locator('[data-city-return-pier]').tap();expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-boat-wake-visible','false');assert not errs,errs;assert not any('/models/' in u for u in req);print('390 mobile emulation: actual touch joystick pier walk, tap embark and return',flush=True);b.close()
