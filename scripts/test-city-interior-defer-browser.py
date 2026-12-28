"""Actual lazy room code download, cancellation, error/reconnect, cached offline reuse."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
chunks=[p.name for p in Path('.next/static/chunks').rglob('*.js') if b'AMK original Rukza study desk' in p.read_bytes()]
assert len(chunks)==1,chunks
chunk=chunks[0]
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def snapshot(page,cv):
 return [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]
def initial(b):
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errs=[]
 page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
 stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]')
 expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(cv).to_have_attribute('data-interior-factory','idle')
 page.locator('.city-destination:has([data-city-guide="rukza"]) > button:first-child').click(timeout=90000)
 expect(cv).to_have_attribute('data-player-x','-8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-5.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 assert not any(chunk in u for u in req),req
 return page,stage,cv,req,errs
def enter(page):
 page.locator('[data-city-enter-interior]').click(timeout=90000)
def close(page,stage,cv,before):
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000);assert snapshot(page,cv)==before
def noextra(req,errs):
 assert not errs,errs
 assert not any('/models/' in u or '/api/' in u for u in req),req
 assert all(u.startswith(BASE) or u.startswith('data:') or u.startswith('blob:') for u in req),req
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page,stage,cv,req,errs=initial(b);before=snapshot(page,cv);held=[]
 page.route('**/'+chunk,lambda r:held.append(r))
 enter(page);expect(stage).to_have_attribute('data-city-interior-loading','yes');expect(cv).to_have_attribute('data-interior-factory','loading',timeout=90000)
 page.wait_for_timeout(300);assert len(held)==1,held;expect(cv).to_have_attribute('data-simulation-paused','true');expect(cv).to_have_attribute('data-interior-id','')
 shot(page,'download-pending.png')
 page.locator('.city-interior-loading button').click();expect(stage).to_have_attribute('data-city-interior-loading','no');expect(cv).to_have_attribute('data-simulation-paused','false');assert snapshot(page,cv)==before
 held[0].continue_();expect(cv).to_have_attribute('data-interior-factory','ready',timeout=90000);page.wait_for_timeout(700)
 expect(cv).to_have_attribute('data-interior-id','');assert snapshot(page,cv)==before;shot(page,'cancelled-outside.png')
 page.unroute('**/'+chunk);page.context.set_offline(True);page.wait_for_function('()=>!navigator.onLine')
 enter(page);expect(cv).to_have_attribute('data-interior-id','rukza',timeout=90000);expect(cv).to_have_attribute('data-interior-rukza','study-desk-v1');expect(stage).to_have_attribute('data-city-interior-loading','no');shot(page,'cached-room-offline.png')
 close(page,stage,cv,before);assert len([u for u in req if chunk in u])==1
 noextra(req,errs);page.close();print('Actual chunk delayed, cancel did not enter, completed code reusable offline exactly once.',flush=True)
 page,stage,cv,req,errs=initial(b);before=snapshot(page,cv)
 page.context.set_offline(True);page.wait_for_function('()=>!navigator.onLine');enter(page)
 expect(cv).to_have_attribute('data-interior-factory','error',timeout=90000)
 expect(stage).to_have_attribute('data-city-interior-loading','no');expect(cv).to_have_attribute('data-simulation-paused','false')
 expect(page.locator('.city-toast')).to_contain_text('أعد الاتصال');expect(cv).to_have_attribute('data-interior-id','');assert snapshot(page,cv)==before
 shot(page,'cold-offline-outside.png');page.context.set_offline(False);page.wait_for_function('()=>navigator.onLine');enter(page)
 expect(cv).to_have_attribute('data-interior-id','rukza',timeout=90000);expect(cv).to_have_attribute('data-interior-factory','ready');expect(stage).to_have_attribute('data-city-interior-loading','no')
 shot(page,'reconnected-room.png');close(page,stage,cv,before);noextra(req,errs);page.close();print('Cold offline entry stayed outside and reconnect recovered without reload.',flush=True)
 page,stage,cv,req,errs=initial(b);before=snapshot(page,cv);page.route('**/'+chunk,lambda r:r.abort('failed'))
 enter(page);expect(cv).to_have_attribute('data-interior-factory','error',timeout=90000);expect(stage).to_have_attribute('data-city-interior-loading','no')
 expect(page.locator('.city-toast')).to_contain_text('حاول مرة أخرى');expect(cv).to_have_attribute('data-interior-id','');assert snapshot(page,cv)==before
 page.unroute('**/'+chunk);enter(page);expect(cv).to_have_attribute('data-interior-id','rukza',timeout=90000);expect(cv).to_have_attribute('data-interior-factory','ready')
 close(page,stage,cv,before);assert len([u for u in req if chunk in u])==2;noextra(req,errs);page.close();b.close()
(OUT/'room-defer.json').write_text(json.dumps({'chunk':chunk,'initialRoomDownloads':0,'delayedCancellation':True,'cachedOffline':True,'coldOfflineRecovery':True,'onlineChunkFailureRecovery':True,'noApiOrModel':True},indent=2))
print('PASS online chunk error/retry, cold offline/reconnect, cancellation, cached offline room and no model/API.',flush=True)
