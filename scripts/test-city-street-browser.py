from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-street-finish-triangles','1844')
 cdp=page.context.new_cdp_session(page)
 def shot(n):board.scroll_into_view_if_needed();page.wait_for_timeout(350);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
 shot('street-hd-spawn.png')
 page.locator('.city-directory button').filter(has_text='بداية الرحلة').first.click();expect(page.locator('.city-location')).to_contain_text('بداية الرحلة');shot('street-hd-experience.png')
 page.locator('[data-city-guide="khotwa"]').click();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=40000)
 assert int(cv.get_attribute('data-guide-markers'))>0;shot('street-hd-route.png')
 assert not errs,errs;print('HD street surfaces loaded, actual project entry and route still working; no page errors.',flush=True);b.close()
