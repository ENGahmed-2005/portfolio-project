from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def begin(page,touch=False,startPractice=True):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');action=lambda e:e.tap() if touch else e.click()
 action(page.locator('[data-city-start="lite"]'));board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 if touch:expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','compact');action(page.locator('[data-city-tools-toggle]'))
 action(page.locator('[data-scenery="commons"]'));expect(cv).to_have_attribute('data-player-x','53.00');hud=page.locator('.city-training-hud')
 if startPractice:action(page.locator('[data-city-training-toggle]'));expect(hud).to_have_attribute('data-training-stage','walk')
 return board,cv,hud
def hold(page,board,keys,hud,nextstage):
 board.focus()
 for k in keys:page.keyboard.down(k)
 try:expect(hud).to_have_attribute('data-training-stage',nextstage,timeout=45000)
 finally:
  for k in reversed(keys):page.keyboard.up(k)
def position(cv):return {a:cv.get_attribute('data-player-'+a) for a in ['x','z','mode']}
def dist(cv):return float(cv.get_attribute('data-travel-distance'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 board,cv,hud=begin(page);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");start=dist(cv)
 shot(page,'training-walk.png');hold(page,board,['ArrowUp'],hud,'run');a=dist(cv);assert a-start>=3.8
 hold(page,board,['Shift','ArrowDown'],hud,'jump');r=dist(cv);assert r-a>=3.8
 shot(page,'training-jump.png');board.focus();page.keyboard.press('Space');expect(cv).not_to_have_attribute('data-jump-height','0.00',timeout=15000);expect(hud).to_have_attribute('data-training-stage','enter',timeout=15000);expect(cv).to_have_attribute('data-jump-height','0.00')
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=15000);expect(hud).to_have_attribute('data-training-stage','drive');d=dist(cv);shot(page,'training-drive.png')
 hold(page,board,['ArrowUp'],hud,'exit');e=dist(cv);assert e-d>=4.8
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');expect(hud).to_have_attribute('data-training-stage','complete')
 assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')"),'practice itself has no story reward'
 shot(page,'training-completed.png')
 hud.locator('[data-training-restart]').click();expect(hud).to_have_attribute('data-training-stage','walk');page.locator('[data-scenery="market"]').click();expect(hud).to_have_attribute('data-training-stage','interrupted')
 hud.locator('[data-training-close]').click();expect(hud).to_have_count(0)
 assert not errors,errors;assert not any('/models/' in u or '/api/' in u for u in req);page.close()
 # actual portrait touchscreen, two simultaneous pointers for held Run/joystick.
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=1);err=[];req2=[];mobile.on('pageerror',lambda e:err.append(str(e)));mobile.on('request',lambda r:req2.append(r.url))
 board,cv,hud=begin(mobile,True,False);cdp=mobile.context.new_cdp_session(mobile);before_req=len(req2);mobile.context.set_offline(True);mobile.wait_for_function("!navigator.onLine");mobile.locator('[data-city-training-toggle]').tap();expect(hud).to_have_attribute('data-training-stage','walk');j=mobile.locator('.city-joystick');rj=j.bounding_box();rx=rj['x']+rj['width']/2;ry=rj['y']+rj['height']/2
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rx,'y':ry-35,'id':1}]})
 try:expect(hud).to_have_attribute('data-training-stage','run',timeout=30000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 run=mobile.locator('.city-mobile-actions button').nth(1).bounding_box();bx=run['x']+run['width']/2;by=run['y']+run['height']/2
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rx,'y':ry+35,'id':1},{'x':bx,'y':by,'id':2}]})
 try:expect(hud).to_have_attribute('data-training-stage','jump',timeout=30000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mobile.locator('.city-mobile-actions button').first.tap();expect(hud).to_have_attribute('data-training-stage','enter',timeout=20000)
 cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/'training-portrait.png').write_bytes(base64.b64decode(cap['data']))
 mobile.locator('.city-action button').nth(1).tap();expect(cv).to_have_attribute('data-player-mode','driving',timeout=15000);expect(hud).to_have_attribute('data-training-stage','drive')
 rj=mobile.locator('.city-joystick').bounding_box();rx=rj['x']+rj['width']/2;ry=rj['y']+rj['height']/2
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':rx,'y':ry-35,'id':1}]})
 try:expect(hud).to_have_attribute('data-training-stage','exit',timeout=30000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mobile.locator('.city-action button').nth(1).tap();expect(cv).to_have_attribute('data-player-mode','walking');expect(hud).to_have_attribute('data-training-stage','complete')
 cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/'training-portrait-complete.png').write_bytes(base64.b64decode(cap['data']))
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not mobile.evaluate('navigator.onLine');assert not any('/_next/static/' in u for u in req2[before_req:])
 assert not err,err;assert not any('/models/' in u or '/api/' in u for u in req2)
 (OUT/'training-results.json').write_text(json.dumps({'desktop':{'walk_m':a-start,'run_m':r-a,'drive_m':e-d,'complete':True,'fastTravelInterrupted':True},'mobile':{'actualTouchSixSteps':True,'offline':True,'newStaticRequests':0,'stage':'complete'}},indent=2))
 b.close();print('Actual desktop six-step practice, no reward, fast-travel invalidation, actual offline portrait six-step multi-touch practice; no Lite API/model or uncaught errors.',flush=True)
