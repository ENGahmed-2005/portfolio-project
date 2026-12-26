from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in ['lite','balanced']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();st=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(st).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='balanced':expect(cv).to_have_attribute('data-real-avatar-quality','balanced',timeout=120000)
  def move(key,expr):
   page.keyboard.down(key)
   try:page.wait_for_function(expr,timeout=60000)
   finally:page.keyboard.up(key)
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
  move('d','Number(document.querySelector("canvas[data-city-canvas]").dataset.playerX)>=5.3')
  move('w','Number(document.querySelector("canvas[data-city-canvas]").dataset.playerZ)<=87')
  # Frame timing can leave the player a few centimetres either side of
  # the canopy ray. Orbit via actual mouse input until that ray intersects.
  for _ in range(24):
   if int(cv.get_attribute('data-local-foliage-occluded') or 0)>0:break
   box=cv.bounding_box();mx=box['x']+box['width']*.5;my=box['y']+box['height']*.52
   page.mouse.move(mx,my);page.mouse.down(button='right');page.mouse.move(mx+50,my,steps=6);page.mouse.up(button='right');page.wait_for_timeout(300)
  print(tier,'near tree',cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,hidden:c.dataset.localFoliageOccluded,arm:c.dataset.cameraArm,framing:c.dataset.cameraFraming})'),flush=True)
  shot(page,tier+'-approach.png')
  page.wait_for_function('Number(document.querySelector("canvas[data-city-canvas]").dataset.localFoliageOccluded)>=1',timeout=30000)
  expect(cv).to_have_attribute('data-foliage-occluded','0')
  old=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'))
  shot(page,tier+'-follow.png');assert old==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'))
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-local-foliage-occluded','0');shot(page,tier+'-photo.png')
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  page.wait_for_function('Number(document.querySelector("canvas[data-city-canvas]").dataset.localFoliageOccluded)>=1',timeout=30000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-local-foliage-occluded','0')
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not errors,errors;print(tier, 'actual local foliage occlusion, no movement, photo restores canopy, leaving restores',old,flush=True);page.close()
 b.close()
