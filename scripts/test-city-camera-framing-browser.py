from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
 cdp=page.context.new_cdp_session(page)
 data=[]
 def shot(n):
  board.scroll_into_view_if_needed();page.wait_for_timeout(550);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
  item={k:cv.get_attribute('data-'+k) for k in ['camera-framing','camera-arm','camera-wide','camera-confirmed','camera-checks','player-x','player-z','render-ms','draw-calls']};data.append({'name':n,**item});print(n,item,flush=True)
 page.locator('.city-directory button').filter(has_text='بداية الرحلة').first.click();expect(cv).to_have_attribute('data-player-x','-7.00');shot('welcome-camera-v20.png')
 assert cv.get_attribute('data-camera-confirmed')=='true',data[-1]
 page.locator('.city-directory button').filter(has_text='مطعم MenuPilot').first.click();shot('cafe-camera-v20.png')
 page.locator('[data-scenery="garden"]').click();shot('garden-camera-v20.png')
 board.focus()
 for _ in range(4):page.keyboard.press('r')
 page.wait_for_timeout(300);shot('garden-camera-orbit-v20.png')
 assert not errors,errors;(out/'camera-framing.json').write_text(json.dumps(data,indent=2));b.close()
