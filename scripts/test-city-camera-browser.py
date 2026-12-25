from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="hd"]')).to_be_enabled(timeout=90000);page.locator('[data-city-start="hd"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=page.locator('canvas[data-city-canvas]');expect(canvas).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(canvas).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
 print('Camera spatial cells/candidate max',canvas.get_attribute('data-camera-cells'),canvas.get_attribute('data-camera-max-candidates'),flush=True)
 cdp=page.context.new_cdp_session(page)
 def shot(n):
  page.locator('.city-stage').scroll_into_view_if_needed();page.wait_for_timeout(600);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
 for project,name in [('مدرسة خطوة','school-hd.png'),('مطعم MenuPilot','cafe-hd.png'),('مكتبة رُكزة','rukza-hd.png')]:
  page.locator('.city-directory button').filter(has_text=project).click();expect(page.locator('.city-location')).to_contain_text(project);shot(name)
 page.locator('[data-scenery="garden"]').click();expect(canvas).to_have_attribute('data-player-x','134.20',timeout=30000);shot('garden-hd-north.png')
 page.locator('[data-scenery=coast]').click();shot('coast-hd.png')
 page.locator('.city-stage').focus();page.keyboard.press('r');shot('coast-hd-orbit.png')
 assert not errors,errors;print('HD school, cafe, Rukza, garden and coast/orbit captured without page errors.',flush=True);b.close()
