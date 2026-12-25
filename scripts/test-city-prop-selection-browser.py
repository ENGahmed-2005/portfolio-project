from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,re
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(400);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def state(cv):
 return {k:cv.get_attribute('data-'+k) for k in ['player-x','player-z','travel-distance','travel-epoch','player-mode','prop-selection-refreshes','hd-visible-palms','hd-visible-olives','hd-visible-boats','hd-quiet-palm','hd-selected-props','draw-calls','triangles']}
def caps(cv):
 for label,limit in [('palms',5),('olives',3),('boats',2)]:
  assert 0<=int(cv.get_attribute('data-hd-visible-'+label))<=limit
def open_world(page,quality):
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=60000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);return board,page.locator('canvas[data-city-canvas]')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 board,cv=open_world(page,'lite');expect(page.locator('[data-local-chip="f13"]')).to_have_count(1);expect(page.locator('[data-local-cache="c01"]')).to_have_count(1)
 shot(page,'local-map-collectibles-before.png',board)
 board.focus();page.keyboard.down('w')
 try:expect(page.locator('[data-local-chip="f13"]')).to_have_count(0,timeout=20000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
 expect(page.locator('.city-level')).to_contain_text('25 XP')
 # An actual nearby code cache can only be opened within its normal proximity radius.
 board.focus();page.keyboard.down('d')
 try:expect(page.locator('.city-action button').first).to_contain_text('صندوق الكود',timeout=15000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
 print('Settled cache action',state(cv),page.locator('.city-action').inner_text(),flush=True)
 expect(page.locator('.city-action button').first).to_contain_text('صندوق الكود')
 board.focus();page.keyboard.press('e');expect(page.locator('[data-local-cache="c01"]')).to_have_count(0,timeout=20000);expect(page.locator('.city-level')).to_contain_text('65 XP')
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).destroyed.includes('c01')")
 shot(page,'local-map-collectibles-earned.png',board)
 assert not any('/models/' in u for u in req);assert not errors,errors;page.close()
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));board,cv=open_world(page,'hd')
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 page.locator('[data-scenery="overlook"]').click();expect(cv).to_have_attribute('data-player-x','-116.15');expect(cv).to_have_attribute('data-hd-quiet-palm','yes',timeout=120000);expect(cv).to_have_attribute('data-hd-props',re.compile('boat'),timeout=120000);caps(cv)
 page.wait_for_timeout(900);before=state(cv);shot(page,'quiet-coast-detailed-palm-hd.png',board)
 page.wait_for_timeout(850);rest=state(cv);assert rest['prop-selection-refreshes']==before['prop-selection-refreshes'],(before,rest)
 # Stationary camera rotation changes which detailed props deserve resources.
 board.focus()
 for _ in range(5):page.keyboard.press('r');page.wait_for_timeout(220)
 after=state(cv);caps(cv)
 assert int(after['prop-selection-refreshes'])>int(rest['prop-selection-refreshes'])
 assert after['travel-epoch']==rest['travel-epoch'] and after['travel-distance']==rest['travel-distance']
 assert after['player-x']==rest['player-x'] and after['player-z']==rest['player-z']
 assert after['hd-selected-props']!=rest['hd-selected-props'],(rest,after)
 shot(page,'quiet-coast-hd-orbit.png',board)
 # Same scenic location and golden-hour actual rendering; no teleport required to change light.
 page.locator('[data-scenery="overlook"]').click();expect(cv).to_have_attribute('data-hd-quiet-palm','yes',timeout=30000)
 page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset')
 shot(page,'quiet-coast-golden-with-detailed-palm.png',board);caps(cv)
 # Quality downgrade hides all HD scenic props and exposes the original light fallback.
 page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite')
 for label in ['palms','olives','boats']:expect(cv).to_have_attribute('data-hd-visible-'+label,'0')
 expect(cv).to_have_attribute('data-hd-quiet-palm','no')
 assert not errors,errors
 (out/'prop-selection.json').write_text(json.dumps({'rest':rest,'orbit':after},indent=2));print('PASS actual chip/cache map markers and XP, HD palm at z87, bounded props, stable idle, orbit selection, Lite downgrade',flush=True)
 b.close()
