from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);assert int(cv.get_attribute('data-canal-crossing-triangles'))>=5800
 page.locator('[data-scenery="bridge"]').click();expect(cv).to_have_attribute('data-player-z','25.70');board.scroll_into_view_if_needed();page.wait_for_timeout(500)
 cdp=page.context.new_cdp_session(page)
 def shot(n):cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
 shot('bridge-hd.png');board.focus()
 for i in range(5):page.keyboard.press('r')
 page.wait_for_timeout(450);shot('bridge-hd-orbit.png')
 assert not errors,errors;print('HD bridge details, actual animated human and 4 PBR pairs; orbit captured, no page errors.',flush=True);b.close()
