from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');err=[];page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
 page.locator('[data-city-guide="skills"]').click();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=40000);expect(cv).to_have_attribute('data-player-z','89.00')
 def shot(n):
  board.scroll_into_view_if_needed();page.wait_for_timeout(500);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']));cdp.detach()
 shot('route-hd-spawn.png');board.focus()
 for k in ['r','r','r']:page.keyboard.press(k)
 page.wait_for_timeout(400);shot('route-hd-residential-orbit.png')
 before=page.locator('.crh-bearing svg').get_attribute('style');board.focus();page.keyboard.press('q');page.wait_for_timeout(350);after=page.locator('.crh-bearing svg').get_attribute('style');assert before!=after,"direction arrow did not update after camera orbit"
 print('Actual HD route, avatar/Roadster/PBR, rendered orbit and bearing change; house triangles',cv.get_attribute('data-residential-triangles'),flush=True)
 assert not err,err;b.close()
