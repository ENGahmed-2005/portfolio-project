from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();st=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(st).to_have_attribute('data-city-mode','world',timeout=120000)
 expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 def move(key,expr):
  page.keyboard.down(key)
  try:page.wait_for_function(expr,timeout=60000)
  finally:page.keyboard.up(key)
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
 move('d','Number(document.querySelector("canvas[data-city-canvas]").dataset.playerX)>=5.3')
 move('w','Number(document.querySelector("canvas[data-city-canvas]").dataset.playerZ)<=87')
 page.wait_for_function('Number(document.querySelector("canvas[data-city-canvas]").dataset.hdVisibleOlives)>=1',timeout=90000)
 page.wait_for_function('Number(document.querySelector("canvas[data-city-canvas]").dataset.foliageOccluded)>=1',timeout=30000)
 count=int(cv.get_attribute('data-foliage-occluded'));trunks=int(cv.get_attribute('data-foliage-occluded-trunks'))
 trees=cv.get_attribute('data-foliage-occluded-trees');assert count==trunks and 'olive:6.9,87.2' in trees,(count,trunks,trees)
 old=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'))
 shot(page,'after.png');assert old==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'))
 print('Actual follow occlusion',old,trees,'retained trunks',trunks,'camera',cv.get_attribute('data-camera-framing'),flush=True)
 # Photo view keeps original full scenery rather than modifying a deliberate composition.
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-foliage-occluded','0')
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
 page.wait_for_function('Number(document.querySelector("canvas[data-city-canvas]").dataset.foliageOccluded)>=1',timeout=30000)
 # Leave via existing safe scenic stop; restore foliage and retain original HD prop behavior.
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-foliage-occluded','0')
 assert not errors,errors
 print('Photo restores canopy; follow and leaving the obstructed area restore the expected visibility.',flush=True);b.close()
