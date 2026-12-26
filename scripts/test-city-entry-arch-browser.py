from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def photo(page,cv,name):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,value in [('yaw','0'),('distance','8'),('height','3.5'),('fov','49')]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(value);page.wait_for_timeout(160)
 with page.expect_download(timeout=60000) as d:page.locator('[data-photo-capture]').click()
 d.value.save_as(OUT/name);page.locator('[data-photo-close]').click()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1366,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
 req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-entry-arch-style','limestone-bilingual');tris=int(cv.get_attribute('data-entry-arch-triangles'));assert 300<tris<2400,tris
 expect(cv).to_have_attribute('data-player-x','0.00');expect(cv).to_have_attribute('data-player-z','89.00');expect(cv).to_have_attribute('data-camera-confirmed','true')
 stage.scroll_into_view_if_needed();shot(page,'entry-morning.png');photo(page,cv,'entry-photo-morning.png')
 page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset');page.locator('[data-city-light="sunset"]').click();expect(cv).to_have_attribute('data-light-mode','night');stage.scroll_into_view_if_needed();shot(page,'entry-night.png');photo(page,cv,'entry-photo-night.png')
 page.locator('[data-city-light="night"]').click();expect(cv).to_have_attribute('data-light-mode','morning')
 # Real keyboard passage under the beam down the center of the unchanged roadway.
 stage.focus();page.keyboard.down('w')
 try:page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<82.5",timeout=30000)
 finally:page.keyboard.up('w')
 page.wait_for_timeout(300)
 x=float(cv.get_attribute('data-player-x'));z=float(cv.get_attribute('data-player-z'));assert abs(x)<.2 and z<82.5,(x,z)
 expect(cv).to_have_attribute('data-camera-confirmed','true');shot(page,'entry-passage.png')
 assert not any('/models/' in u or '/api/' in u or not u.startswith(BASE) for u in req),req
 assert not err,err
 print('Actual entry',tris,'triangles, morning/night PNG, real walk under arch from z89 to',z,'camera confirmed.',flush=True);b.close()
