from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(400);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
seed={'visited':['experience','khotwa','menupilot','rukza','process','contact'],'completed':['experience','khotwa','menupilot','rukza','process','contact'],'collected':[],'destroyed':[],'courierCompleted':True}
def restore(page):
 page.add_init_script("if(!localStorage.getItem('amk-city-progress-v2'))localStorage.setItem('amk-city-progress-v2',"+json.dumps(json.dumps(seed))+");localStorage.setItem('amk-city-audio-muted','1')")
def open_world(page,kind):
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+kind+'"]').click(timeout=60000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);return board,page.locator('canvas[data-city-canvas]')
def garage(page,board,cv):
 page.locator('[data-scenery="garage"]').click();expect(cv).to_have_attribute('data-player-x','12.15');expect(cv).to_have_attribute('data-garage-triangles', '1858');shot(page,'garage-forecourt.png',board)
def open_paint(page):
 if page.locator('.city-tools').get_attribute('data-city-tools')=='compact':page.locator('[data-city-tools-toggle]').click()
 page.get_by_role('button',name='معاينة السيارة').click();expect(page.locator('.city-garage-hud')).to_be_visible(timeout=30000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));board,cv=open_world(page,'lite');garage(page,board,cv);open_paint(page)
 expect(page.locator('[data-garage-paint="crimson"]')).to_have_attribute('data-selected','yes')
 for id in ['olive','navy','bronze','teal']:expect(page.locator('[data-garage-paint="'+id+'"]')).to_be_disabled()
 expect(cv).to_have_attribute('data-garage-paint-actual','9b2535');shot(page,'garage-locked.png',board);assert not errors,errors;page.close()
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));restore(page);board,cv=open_world(page,'balanced');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 garage(page,board,cv);open_paint(page);expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
 assert int(cv.get_attribute('data-garage-paint-materials'))>0
 # DOMStringMap "garageHDColor" becomes data-garage-h-d-color.
 paintattr='data-garage-h-d-color'
 assert cv.get_attribute(paintattr)=='9b2535',cv.evaluate('(el)=>({...el.dataset})')
 for id in ['crimson','olive','navy','bronze','teal']:expect(page.locator('[data-garage-paint="'+id+'"]')).to_be_enabled()
 page.locator('[data-garage-paint="teal"]').click();expect(cv).to_have_attribute(paintattr,'248986');expect(cv).to_have_attribute('data-garage-paint-actual','248986');shot(page,'garage-teal.png',board)
 page.locator('[data-garage-paint="bronze"]').click();expect(cv).to_have_attribute(paintattr,'b47d48');shot(page,'garage-bronze.png',board)
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).garagePaint==='bronze'")
 state=json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')"));assert all(state[k]==v for k,v in seed.items()),state
 page.get_by_role('button',name='أغلق ورشة الألوان').click();expect(page.locator('.city-garage-hud')).to_have_count(0)
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving')
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(cv).to_have_attribute('data-garage-paint-actual','b47d48',timeout=90000);open_paint(page);expect(page.locator('[data-garage-paint="bronze"]')).to_have_attribute('data-selected','yes')
 assert not errors,errors;print('PASS locked fresh profile; actual both paints; local persistence without XP change; close then drive',flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');restore(mobile);board,cv=open_world(mobile,'lite');open_paint(mobile);mobile.locator('[data-garage-paint="olive"]').tap();expect(cv).to_have_attribute('data-garage-paint-actual','66754e');assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(mobile,'garage-mobile.png',board);mobile.get_by_role('button',name='أغلق ورشة الألوان').tap();expect(mobile.locator('.city-garage-hud')).to_have_count(0);print('PASS mobile touch and close, no horizontal overflow',flush=True);b.close()
