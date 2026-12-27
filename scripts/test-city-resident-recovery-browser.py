from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_RESIDENT_RECOVERY_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def phase(page,state,attempts):
 page.wait_for_function("([state,n])=>{const d=document.querySelector('canvas[data-city-canvas]')?.dataset.residentModelLoad;if(!d)return false;const e=JSON.parse(d).resident;return e.phase===state&&e.attempts===n}",arg=[state,attempts],timeout=150000)
def rows(page,kind,count):
 page.wait_for_function("([kind,count])=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]')?.dataset.pedestrians||'[]');return p.length===count&&new Set(p.map(n=>n.id)).size===count&&p.every(n=>n.representation===kind)}",arg=[kind,count],timeout=120000)
 return page.locator('canvas[data-city-canvas]').evaluate("c=>JSON.parse(c.dataset.pedestrians)")
def physical(rows):return [{k:n[k] for k in ['id','x','z','speed','yielding','motion']} for n in rows]
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def online(page):page.evaluate("window.dispatchEvent(new Event('online'))")
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000)
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def start(b,quality='hd',mobile=False):
 page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',is_mobile=mobile,has_touch=mobile);calls=[];errors=[];requests=[];held=[]
 def route(r):
  calls.append(r.request.url)
  if FINAL and len(calls)==2 and not mobile:held.append(r)
  else:r.abort()
 page.route('**/models/amk-resident.glb',route);page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 return page,board,cv,calls,errors,requests,held
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page,board,cv,calls,errors,requests,held=start(b)
 expect(cv).to_have_attribute('data-resident-model','fallback',timeout=150000)
 page.locator('[data-scenery="coast"]').click(timeout=120000)
 before=rows(page,'local',1);pos0=pos(cv);saved=progress(page);assert len(calls)==1
 shot(page,'resident-local-fallback')
 if FINAL:
  phase(page,'failed',1)
  online(page);phase(page,'loading',2)
  for _ in range(3):online(page)
  assert len(calls)==2 and len(held)==1,(calls,held)
  tier(page,cv,'hd','lite');held[0].continue_()
  phase(page,'ready',2);assert physical(rows(page,'local',1))==physical(before)
  tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
  after=rows(page,'hd',1);assert physical(after)==physical(before),(before,after)
  shot(page,'resident-hd-recovered')
  for _ in range(3):online(page)
  assert len(calls)==2
 else:
  online(page);page.wait_for_timeout(1400);assert len(calls)==1,calls
  print('CONFIRMED resident fallback remains after reconnect',flush=True)
 assert pos(cv)==pos0 and progress(page)==saved and not errors,(pos(cv),pos0,errors)
 (OUT/'resident-recovery.json').write_text(json.dumps({'final':FINAL,'count':len(calls),'position':pos0,'fallback':before,'restored':after if FINAL else None,'progress':True},indent=2))
 print('PASS actual resident recovery '+str(FINAL),len(calls),flush=True);page.close()
 if FINAL:
  page,board,cv,calls,errors,requests,held=start(b)
  phase(page,'failed',1);online(page);phase(page,'loading',2);assert len(held)==1;held[0].abort();phase(page,'exhausted',2)
  for _ in range(3):online(page)
  tier(page,cv,'hd','lite');tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd');rows(page,'local',2);assert len(calls)==2 and not errors,(calls,errors)
  page.close()
  page,board,cv,calls,errors,requests,held=start(b,'lite',True);online(page);page.wait_for_timeout(600);rows(page,'local',2)
  assert not any('/models/' in u for u in requests) and not calls and not errors,(calls,errors)
  print('PASS persistent failure bounded and fresh Lite mobile no models',flush=True);page.close()
 b.close()
