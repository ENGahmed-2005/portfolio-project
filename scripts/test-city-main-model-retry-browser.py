from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_MAIN_MODEL_RECOVERY_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def phase(page,key,state,attempts):
 page.wait_for_function("([key,state,n])=>{const d=document.querySelector('canvas[data-city-canvas]')?.dataset.mainModelLoads;if(!d)return false;const e=JSON.parse(d)[key];return e.phase===state&&e.attempts===n}",arg=[key,state,attempts],timeout=150000)
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def online(page):page.evaluate("window.dispatchEvent(new Event('online'))")
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 calls={'avatar-hd':0,'roadster':0};held=[];errors=[];failed=[];requests=[]
 def route(kind,r):
  calls[kind]+=1
  if kind=='avatar-hd' and calls[kind]==2 and FINAL:held.append(r)
  else:r.abort()
 page.route('**/models/amk-real-avatar.glb',lambda r:route('avatar-hd',r))
 page.route('**/models/amk-roadster.glb',lambda r:route('roadster',r))
 page.on('request',lambda r:requests.append(r.url));page.on('requestfailed',lambda r:failed.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 expect(cv).to_have_attribute('data-real-avatar-model','fallback',timeout=150000);expect(cv).to_have_attribute('data-car-model','fallback',timeout=150000)
 # Actual generic/local fallback is still a playable world.
 for _ in range(120):
  if calls=={'avatar-hd':1,'roadster':1} and any('amk-real-avatar.glb' in u for u in failed) and any('amk-roadster.glb' in u for u in failed):break
  page.wait_for_timeout(250)
 assert calls=={'avatar-hd':1,'roadster':1},calls
 assert any('amk-real-avatar.glb' in u for u in failed) and any('amk-roadster.glb' in u for u in failed)
 start=pos(cv);saved=progress(page)
 board.scroll_into_view_if_needed(timeout=120000);shot(page,'main-fallback')
 if FINAL:
  phase(page,'avatar-hd','failed',1);phase(page,'roadster','failed',1)
  online(page);phase(page,'avatar-hd','loading',2);phase(page,'roadster','exhausted',2)
  for _ in range(3):online(page)
  assert calls=={'avatar-hd':2,'roadster':2} and len(held)==1
  tier(page,cv,'hd','lite');held[0].continue_()
  phase(page,'avatar-hd','ready',2);expect(cv).to_have_attribute('data-avatar-model','lite',timeout=150000)
  online(page);assert calls=={'avatar-hd':2,'roadster':2}
  tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
  expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000);phase(page,'roadster','exhausted',2)
  assert calls=={'avatar-hd':2,'roadster':2},calls;board.scroll_into_view_if_needed(timeout=120000);shot(page,'main-avatar-recovered')
  for _ in range(3):online(page)
  assert calls=={'avatar-hd':2,'roadster':2}
 else:
  online(page);page.wait_for_timeout(1500);assert calls=={'avatar-hd':1,'roadster':1},calls
  print('CONFIRMED main model first failures sticky on actual online event',calls,flush=True)
 assert pos(cv)==start and progress(page)==saved and not errors,(pos(cv),start,errors)
 (OUT/'main-model-retry.json').write_text(json.dumps({'final':FINAL,'calls':calls,'position':start,'progress':True,'failed':failed},indent=2))
 print('PASS actual main optional model fallback/recovery final='+str(FINAL),calls,flush=True);page.close()
 if FINAL:
  page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=120000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000);online(page);page.wait_for_timeout(500)
  assert not any('/models/' in u for u in req),req;print('PASS fresh Lite reconnect no model requests',flush=True);page.close()
 b.close()
