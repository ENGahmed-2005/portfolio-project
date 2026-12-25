from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="lite"]')).to_be_enabled(timeout=90000);page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=page.locator('canvas[data-city-canvas]');assert int(canvas.get_attribute('data-plaza-triangles'))>6000
 page.locator('[data-scenery="plaza"]').click();expect(canvas).to_have_attribute('data-player-x','-94.10',timeout=30000);expect(canvas).to_have_attribute('data-player-z','49.20')
 cdp=page.context.new_cdp_session(page)
 def shot(n): board.scroll_into_view_if_needed();page.wait_for_timeout(250);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/n).write_bytes(base64.b64decode(cap['data']))
 shot('plaza-lite.png');prev=int(canvas.get_attribute('data-visibility-refreshes'));board.focus()
 for _ in range(4):page.keyboard.press('r')
 expect(canvas).to_have_attribute('data-visibility-refreshes',str(prev));print('No expensive tile visibility refresh for four stationary orbits',flush=True)
 for _ in range(4):page.keyboard.press('q')
 board.focus();page.keyboard.down('w')
 try: page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)>51.2",timeout=30000)
 finally:page.keyboard.up('w')
 assert int(canvas.get_attribute('data-visibility-refreshes'))>prev;shot('plaza-walk.png')
 print('Actual walking in plaza advances >2m and refreshes tiles only on position threshold.',flush=True)
 assert not any('/models/' in u for u in requests)
 # Harbor trail unaffected: 3 actual checkpoints, not waypoint jumps.
 page.locator('[data-scenery="harborwalk"]').click();expect(page.locator('.city-walk-hud')).to_contain_text('1/3')
 board.focus();page.keyboard.down('w')
 try:expect(page.locator('.city-walk-hud')).to_contain_text('اكتملت الجولة',timeout=90000)
 finally:page.keyboard.up('w')
 assert float(canvas.get_attribute('data-player-x'))<-126;shot('harbor-complete.png');assert not errors,errors
 print('Original harbour trail 3/3 actual walk, no model requests; JS error-free.',flush=True)
 page.close()
 hd=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 hd.goto(base+'/ar/',wait_until='domcontentloaded');hd.locator('[data-city-start="hd"]').click();expect(hd.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=hd.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 hd.locator('[data-scenery="plaza"]').click();expect(cv).to_have_attribute('data-player-x','-94.10',timeout=30000);hd.locator('.city-stage').scroll_into_view_if_needed();hd.wait_for_timeout(700)
 cdp=hd.context.new_cdp_session(hd);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/'plaza-hd.png').write_bytes(base64.b64decode(cap['data']))
 print('HD plaza screenshot captured with actual human mesh and four PBR pairs.',flush=True);b.close()
