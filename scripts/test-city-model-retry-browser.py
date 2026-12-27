from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_MODEL_RECOVERY_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def phase(page,field,key,state,attempts):
 page.wait_for_function("([field,key,state,n])=>{const d=document.querySelector('canvas[data-city-canvas]')?.dataset[field];if(!d)return false;const e=JSON.parse(d)[key];return e.phase===state&&e.attempts===n}",arg=[field,key,state,attempts],timeout=90000)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
def taxi_photo(page,cv,name):
 before=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,value in [('yaw','-105'),('distance','5'),('height','3.5'),('fov','47')]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(value,timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw','-105',timeout=60000);expect(cv).to_have_attribute('data-photo-fov','47',timeout=60000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
 cv.scroll_into_view_if_needed(timeout=90000);shot(page,name)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def online(page):page.evaluate("window.dispatchEvent(new Event('online'))")
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=60000)
def taxi_local(page,want):
 page.wait_for_function("(want)=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.local===want)",arg=want,timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 calls={'taxi':0,'apartment':0};held=[];errors=[];failed=[];requests=[]
 def route(kind,r):
  calls[kind]+=1
  if kind=='taxi' and calls[kind]==2 and FINAL:held.append(r)
  else:r.abort()
 page.route('**/models/environment/traffic/yellow-taxi.glb',lambda r:route('taxi',r))
 page.route('**/models/environment/architecture/apartment-block.glb',lambda r:route('apartment',r))
 page.on('request',lambda r:requests.append(r.url));page.on('requestfailed',lambda r:failed.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=120000)
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000)
 page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]')?.dataset; return d?.showcaseModels?.includes('shop')&&d?.trafficModels?.includes('sedan')}",timeout=120000)
 for _ in range(50):
  if calls['taxi']==1 and calls['apartment']==1 and len([f for f in failed if 'yellow-taxi' in f or 'apartment-block' in f])>=2:break
  page.wait_for_timeout(200)
 assert calls=={'taxi':1,'apartment':1},calls
 taxi_local(page,True)
 start=pos(cv);saved=progress(page);board.scroll_into_view_if_needed();taxi_photo(page,cv,'local-model-fallback')
 if FINAL:
  phase(page,'trafficModelLoads','taxi','failed',1);phase(page,'showcaseModelLoads','apartment','failed',1)
  online(page);phase(page,'trafficModelLoads','taxi','loading',2);phase(page,'showcaseModelLoads','apartment','exhausted',2)
  for _ in range(3):online(page)
  assert calls=={'taxi':2,'apartment':2} and len(held)==1,calls
  tier(page,cv,'hd','lite');held[0].continue_()
  phase(page,'trafficModelLoads','taxi','ready',2);taxi_local(page,True);online(page)
  tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
  taxi_local(page,False);phase(page,'showcaseModelLoads','apartment','exhausted',2)
  assert 'apartment' not in cv.get_attribute('data-showcase-models')
  assert calls=={'taxi':2,'apartment':2},calls
  taxi_photo(page,cv,'recovered-traffic-hd')
 else:
  online(page);tier(page,cv,'hd','lite');online(page);tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
  page.wait_for_timeout(1500);assert calls=={'taxi':1,'apartment':1},calls;taxi_local(page,True)
  print('CONFIRMED first failures sticky after actual HD re-entry and online',calls,flush=True)
 assert pos(cv)==start and progress(page)==saved and not errors,(pos(cv),start,errors)
 report={'final':FINAL,'calls':calls,'position':start,'progress_preserved':True,'request_failed':failed}
 (OUT/'model-retry.json').write_text(json.dumps(report,indent=2))
 print('PASS bounded network recovery and fallback, final='+str(FINAL),calls,flush=True);page.close()
 if FINAL:
  page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000);online(page);page.wait_for_timeout(500)
  assert not any('/models/' in u for u in req),req
  print('PASS fresh Lite reconnect no model request',flush=True);page.close()
 b.close()
