from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded')
 def enter():
  page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);return stage,page.locator('canvas[data-city-canvas]')
 stage,cv=enter();measured={}
 for value in ['slow','standard','fast']:
  page.locator('[data-city-follow-toggle]').click();panel=page.locator('#city-follow-options');expect(panel).to_be_visible();panel.locator('[data-city-look-sensitivity]').select_option(value);expect(cv).to_have_attribute('data-look-sensitivity',value);expect(panel.locator('[data-city-look-sensitivity]')).to_have_value(value)
  if value=='fast':
   c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/'sensitivity-panel.png').write_bytes(base64.b64decode(cap['data']));c.detach()
  panel.locator('[data-city-follow-close]').click();page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(stage).to_be_focused();expect(cv).to_have_attribute('data-camera-yaw','1.5708',timeout=30000);page.wait_for_timeout(350)
  before=float(cv.get_attribute('data-camera-yaw'));r=cv.bounding_box();x=r['x']+r['width']*.53;y=r['y']+r['height']*.45
  page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+80,y,steps=8);page.mouse.up()
  expected=80*.006*{"slow":.55,"standard":1,"fast":1.55}[value];page.wait_for_function("s=>Math.abs((s[0]-+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw)-s[1])<.035",arg=[before,expected],timeout=30000)
  after=float(cv.get_attribute('data-camera-yaw'));measured[value]=abs(math.atan2(math.sin(after-before),math.cos(after-before)))
 assert measured['slow']<measured['standard']<measured['fast'],measured;assert measured['fast']/measured['slow']>2,measured
 page.reload(wait_until='domcontentloaded');stage,cv=enter();expect(cv).to_have_attribute('data-look-sensitivity','fast');assert not errs,errs;assert not any('/models/' in u for u in req);print('Desktop actual drag sensitivity deltas',measured,'persisted fast on reload; no models',flush=True);page.close()
 m=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');m.goto(BASE+'/ar/',wait_until='domcontentloaded');m.locator('[data-city-start="lite"]').tap();stage=m.locator('.city-stage');cv=m.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);m.locator('[data-city-follow-toggle]').tap();panel=m.locator('#city-follow-options');expect(panel).to_be_visible();panel.locator('[data-city-look-sensitivity]').select_option('slow');expect(cv).to_have_attribute('data-look-sensitivity','slow');assert m.evaluate('document.documentElement.scrollWidth<=innerWidth+2');panel.locator('[data-city-follow-close]').tap();m.locator('[data-scenery="coast"]').tap();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-camera-yaw','1.5708',timeout=30000);m.wait_for_timeout(350);page=m;r=cv.bounding_box();x=r['x']+r['width']*.5;y=r['y']+r['height']*.47;before=float(cv.get_attribute('data-camera-yaw'));c=m.context.new_cdp_session(m);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});c.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+60,'y':y}]});c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach();m.wait_for_function("s=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw-s)>.04",arg=before,timeout=20000);print('Mobile actual drag uses slow sensitivity; no horizontal overflow',flush=True);b.close()
