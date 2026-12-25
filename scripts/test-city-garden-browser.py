from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="hd"]')).to_be_enabled(timeout=90000);page.locator('[data-city-start="hd"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=page.locator('canvas[data-city-canvas]');expect(canvas).to_have_attribute('data-garden-triangles','10884');expect(canvas).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(canvas).to_have_attribute('data-pbr-materials','4',timeout=120000)
 page.locator('[data-scenery="garden"]').click();expect(canvas).to_have_attribute('data-player-x','134.20',timeout=30000);assert float(canvas.get_attribute('data-ground-y'))>3
 page.locator('.city-stage').scroll_into_view_if_needed();page.wait_for_timeout(900)
 cdp=page.context.new_cdp_session(page)
 def shot(n): cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
 shot('garden-hd.png')
 page.keyboard.down('w');page.wait_for_timeout(1000);page.keyboard.up('w');page.wait_for_timeout(500);shot('garden-hd-walk.png')
 assert not errors,errors;print('HD actual scene captured, detailed human and 4 PBR materials, correct elevated location; no JS errors.')
 b.close()
