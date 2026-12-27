"""Actual browser checks for bounded optional HD asset recovery.
Only the olive request is interrupted. Movement, progress and fallback stay usable.
"""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def phase(page,state,attempts):
 page.wait_for_function("([state,n])=>{const d=document.querySelector('canvas[data-city-canvas]')?.dataset.hdPropLoads;if(!d)return false;const e=JSON.parse(d).olive;return e.phase===state&&e.attempts===n}",arg=[state,attempts],timeout=120000)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
def setup(b,handler):
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='reduce')
 attempts=[];errs=[];held=[];failed=[]
 def route(r):
  attempts.append(r.request.url)
  handler(r,len(attempts),held)
 page.route('**/models/environment/olive-tree.glb',route);page.on('requestfailed',lambda r:failed.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
 page.locator('[data-scenery="plaza"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-94.10',timeout=60000)
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 phase(page,'failed',1);expect(cv).to_have_attribute('data-plaza-olive','local-organic')
 assert len(attempts)==1 and any('olive-tree.glb' in u for u in failed),(attempts,failed)
 return page,cv,attempts,held,errs
def location(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def online(page):page.evaluate("window.dispatchEvent(new Event('online'))")
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=90000)
 expect(cv).to_have_attribute('data-quality-tier',new,timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 # First request aborted, second deliberately held while quality changes.
 def temporary(r,n,held):
  if n==1:r.abort()
  else:held.append(r)
 page,cv,attempts,held,errs=setup(b,temporary)
 pos=location(cv);saved=progress(page);shot(page,'temporary-fallback')
 online(page);phase(page,'loading',2)
 # Multiple recovery events while a request is still in flight cannot duplicate it.
 for _ in range(3):online(page)
 page.wait_for_timeout(500);assert len(attempts)==2 and len(held)==1,(attempts,held)
 tier(page,cv,'hd','lite')
 expect(cv).to_have_attribute('data-plaza-olive','local-organic')
 held[0].continue_();phase(page,'ready',2)
 expect(cv).to_have_attribute('data-plaza-olive','local-organic')
 online(page);assert len(attempts)==2
 shot(page,'late-result-lite')
 tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
 expect(cv).to_have_attribute('data-plaza-olive','licensed-hd',timeout=90000)
 assert len(attempts)==2 and location(cv)==pos and progress(page)==saved and not errs,(attempts,errs)
 shot(page,'recovered-hd')
 result={'successful_recovery':{'requests':len(attempts),'phase':'ready','position':pos,'progress_preserved':True,'late_result_hidden_in_lite':True}}
 print('PASS actual first failure, bounded in-flight retry, late completion hidden in Lite and reused in HD',flush=True);page.close()
 # Two permanent failures. Lite online event must neither retry nor consume the recovery.
 page,cv,attempts,held,errs=setup(b,lambda r,n,h:r.abort())
 pos=location(cv);saved=progress(page)
 tier(page,cv,'hd','lite');online(page);page.wait_for_timeout(500);assert len(attempts)==1
 phase(page,'failed',1)
 tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd');phase(page,'exhausted',2)
 for _ in range(4):online(page)
 page.wait_for_timeout(500);assert len(attempts)==2
 tier(page,cv,'hd','lite');tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
 phase(page,'exhausted',2);expect(cv).to_have_attribute('data-plaza-olive','local-organic')
 assert len(attempts)==2 and location(cv)==pos and progress(page)==saved and not errs,(attempts,errs)
 shot(page,'permanent-fallback')
 result['permanent_failure']={'requests':len(attempts),'phase':'exhausted','position':pos,'progress_preserved':True}
 (OUT/'recovery.json').write_text(json.dumps(result,indent=2))
 print('PASS permanent failure remains playable; two-request cap preserved across reconnects and HD toggles',flush=True);page.close()
 # Fresh Lite network remains model-free even on reconnect.
 page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,reduced_motion='reduce',has_touch=True,is_mobile=True)
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
 online(page);page.wait_for_timeout(500);assert not any('/models/' in u for u in req),req;assert not errs,errs
 print('PASS fresh Lite reconnect has zero model requests',flush=True);b.close()
