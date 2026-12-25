from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  expect(cv).to_have_attribute("data-commons-visible","yes");assert 1000<int(cv.get_attribute("data-commons-triangles"))<9000
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00');expect(cv).to_have_attribute('data-player-z','-68.00')
  board.focus();page.keyboard.down('ArrowRight')
  try:page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)>=-56.2",timeout=45000)
  finally:page.keyboard.up('ArrowRight')
  page.keyboard.down('ArrowUp')
  try:page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)>=52.9",timeout=20000)
  finally:page.keyboard.up('ArrowUp')
  r=cv.evaluate("(e)=>({x:e.dataset.playerX,z:e.dataset.playerZ,travel:e.dataset.travelDistance})");assert 51.5<float(r['x'])<55 and -58<float(r['z'])<-54,r
  board.scroll_into_view_if_needed();page.wait_for_timeout(300)
  cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(tier+'-walk.png')).write_bytes(base64.b64decode(cap['data']));cdp.detach()
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('yaw','-24'),('distance','14'),('height','5'),('fov','65')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value)
  expect(cv).to_have_attribute('data-photo-yaw','-24')
  with page.expect_download(timeout=60000) as d:page.locator('[data-photo-capture]').click()
  d.value.save_as(OUT/(tier+'-photo.png'));r.update(cv.evaluate("(e)=>({arm:e.dataset.photoArm,yaw:e.dataset.photoYaw,fov:e.dataset.photoFov,confirmed:e.dataset.photoConfirmed})"))
  im=Image.open(OUT/(tier+'-photo.png'));im.load();assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00');expect(cv).to_have_attribute('data-player-z','-56.00');expect(cv).to_have_attribute('data-camera-confirmed','true')
  assert page.locator('[data-local-commons]').count()==1
  assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')"),'scenery grants no story progress'
  board.focus();page.keyboard.down('ArrowUp')
  try:
   page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)>=57.6",timeout=30000);page.wait_for_timeout(1800)
  finally:page.keyboard.up('ArrowUp')
  edge=float(cv.get_attribute('data-player-x'));assert 57.6<=edge<58.0,edge
  page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00')
  board.scroll_into_view_if_needed();page.wait_for_timeout(300)
  cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(tier+'-scenic.png')).write_bytes(base64.b64decode(cap['data']));cdp.detach()
  if tier=='hd':
   page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset')
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
   for axis,value in [('yaw','-24'),('distance','14'),('height','5'),('fov','65')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value)
   with page.expect_download(timeout=60000) as d:page.locator('[data-photo-capture]').click()
   d.value.save_as(OUT/'hd-golden.png')
   page.locator('[data-photo-close]').click()
  r.update({'basinStopX':edge,'triangles':int(cv.get_attribute('data-commons-triangles'))})
  report[tier]=r;print(tier,r,flush=True);assert not err,err
  if tier=='lite':assert not any('/models/' in u for u in req)
  page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');errors=[];req=[];mobile.on('pageerror',lambda e:errors.append(str(e)));mobile.on('request',lambda r:req.append(r.url))
 mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');mobile.locator('[data-city-start="lite"]').tap();mc=mobile.locator('canvas[data-city-canvas]');mb=mobile.locator('.city-stage');expect(mb).to_have_attribute('data-city-mode','world',timeout=90000)
 mobile.locator('[data-scenery="commons"]').tap();expect(mc).to_have_attribute('data-player-x','53.00')
 expect(mc).to_have_attribute('data-camera-confirmed','true');assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 mobile.locator('.city-mobile-actions button').first.tap();expect(mc).not_to_have_attribute('data-jump-height','0.00',timeout=15000)
 assert not errors,errors;assert not any('/models/' in u for u in req)
 mb.scroll_into_view_if_needed();cdp=mobile.context.new_cdp_session(mobile);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/'mobile.png').write_bytes(base64.b64decode(cap['data']));cdp.detach()
 (OUT/'commons-tests.json').write_text(json.dumps(report,indent=2));b.close()
 print('Actual keyboard approach, bounded basin, scenic no reward, local map, golden photo, portrait touch and no Lite models verified.',flush=True)
