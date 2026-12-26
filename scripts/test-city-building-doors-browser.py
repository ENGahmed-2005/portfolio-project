from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(cv).to_have_attribute('data-building-doors','128');expect(cv).to_have_attribute('data-building-door-detail','framed-v2-numbered');expect(cv).to_have_attribute('data-building-door-numbers','128')
 old_frame=int(cv.get_attribute('data-render-count') or 0);page.locator('[data-scenery="harborwalk"]').click();expect(cv).to_have_attribute('data-player-z','44.00');expect(stage).to_be_focused();page.wait_for_function("()=>Number(document.querySelector('.city-local-map')?.dataset.localDoorCount)>0",timeout=30000);page.wait_for_function("n=>Number(document.querySelector('canvas[data-city-canvas]').dataset.renderCount)>n",arg=old_frame,timeout=30000);expect(cv).to_have_attribute('data-camera-yaw','1.5708',timeout=30000);page.wait_for_timeout(350);shot(page,'nearby-door-markers.png')
 page.keyboard.down('d')
 try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=30000)
 finally:page.keyboard.up('d')
 expect(page.locator('[data-local-door="building-89"]')).to_be_visible();assert 1<=int(page.locator('.city-local-map').get_attribute('data-local-door-count'))<=5;expect(page.locator('[data-city-ordinary-door="building-89"]')).to_be_visible();expect(cv).to_have_attribute('data-player-speed','0.000');page.wait_for_timeout(350);shot(page,'ordinary-door.png')
 x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-city-ordinary-door="building-89"]').click();expect(cv).to_have_attribute('data-interior-id','building-89');expect(cv).to_have_attribute('data-interior-decor','home-terracotta');expect(cv).to_have_attribute('data-camera-mode','interior',timeout=30000);expect(stage).to_be_focused()
 page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-interior-light','true');shot(page,'ordinary-room-lit.png')
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-interior-light','false');shot(page,'ordinary-room-dim.png')
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-interior-light','true')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-interior-decor','');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z);expect(page.locator('[data-local-door="building-89"]')).to_be_visible()
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 assert not errors,errors;print('Actual outdoor approach, physical B entry to ordinary house, W desk, E light off/on, B restores position, no XP',flush=True)
 b.close()
