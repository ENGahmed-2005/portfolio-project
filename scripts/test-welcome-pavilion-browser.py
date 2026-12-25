from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);assert int(cv.get_attribute('data-welcome-triangles'))>=2802
 page.locator('.city-directory button').filter(has_text='بداية الرحلة').first.click();expect(cv).to_have_attribute('data-player-x','-7.00');expect(page.locator('.city-location')).to_contain_text('بداية الرحلة')
 cdp=page.context.new_cdp_session(page)
 def shot(n):board.scroll_into_view_if_needed();page.wait_for_timeout(350);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
 shot('welcome-hd-front.png')
 # Real keys around kiosk to enter the open pavilion: no teleport into interior.
 board.focus()
 def walk(key,axis,sign,amount):
  page.keyboard.down(key)
  try:page.wait_for_function("([a,s,v])=>s*Number(document.querySelector('canvas[data-city-canvas]').dataset[a])>=s*v",arg=[axis,sign,amount],timeout=30000)
  finally:page.keyboard.up(key)
  page.wait_for_timeout(160)
 walk('d','playerZ',-1,31.78)
 walk('w','playerX',-1,-10.95)
 walk('a','playerZ',1,32.35)
 walk('w','playerX',-1,-17.1)
 walk('a','playerZ',1,33.8)
 assert float(cv.get_attribute('data-player-x'))<-16.5
 assert float(cv.get_attribute('data-travel-distance'))>7
 shot('welcome-hd-interior.png')
 assert not errors,errors;print('HD welcome pavilion, actual walking around kiosk into interior x',cv.get_attribute('data-player-x'),'; no page errors.',flush=True);b.close()
