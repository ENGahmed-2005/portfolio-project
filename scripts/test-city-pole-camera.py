from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();cv=page.locator('canvas[data-city-canvas]');stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  def move(key,expr):
   page.keyboard.down(key)
   try:page.wait_for_function(expr,timeout=90000)
   finally:page.keyboard.up(key)
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
  move('d','+document.querySelector("canvas[data-city-canvas]").dataset.playerX>=5.65')
  move('w','+document.querySelector("canvas[data-city-canvas]").dataset.playerZ<=86.65')
  print(tier,cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,arm:c.dataset.cameraArm,confirmed:c.dataset.cameraConfirmed,framing:c.dataset.cameraFraming,checks:c.dataset.cameraChecks})'),flush=True)
  shot(page,tier+'-near-pole.png')
  expect(cv).to_have_attribute('data-camera-confirmed','true',timeout=30000)
  assert int(cv.get_attribute('data-camera-checks'))<=28;assert not errs,errs
  old=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'))
  box=cv.bounding_box();x=box['x']+box['width']*.5;y=box['y']+box['height']*.52
  page.mouse.move(x,y);page.mouse.down(button='right');page.mouse.move(x+45,y,steps=6);page.mouse.up(button='right');page.wait_for_timeout(400)
  assert old==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'))
  shot(page,tier+'-orbit.png')
  print(tier,'confirmed actual near pole, camera-only orbit',flush=True);page.close()
 b.close()
