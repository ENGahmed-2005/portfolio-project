"""Actual optional environment failure and bounded recovery in local Chromium.
All requests are for already bundled licensed textures; controlled failure only."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_ENVIRONMENT_RECOVERY_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
FILES=['coastal-sky.hdr']+[kind+'-'+part+'.webp' for kind in ['road','sand','stone','concrete'] for part in ['albedo','normal']]
def phase(page,key,state,n):
 page.wait_for_function("([key,state,n])=>{const v=document.querySelector('canvas[data-city-canvas]')?.dataset.hdEnvironmentLoads;if(!v)return false;const d=JSON.parse(v)[key];return d.phase===state&&d.attempts===n}",arg=[key,state,n],timeout=150000)
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000)
def online(page):page.evaluate("window.dispatchEvent(new Event('online'))")
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def shot(page,cv,name):
 page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
 n=int(cv.get_attribute('data-render-count') or 0)
 # Photo mode asks the engine for a fresh frame without changing location.
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=150000)
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 counts={f:0 for f in FILES};held=[];errors=[];failed=[]
 def route(r):
  f=r.request.url.rsplit('/',1)[-1]
  if f not in counts:return r.continue_()
  counts[f]+=1
  if f=='coastal-sky.hdr' and counts[f]==1:return r.abort()
  if f=='stone-normal.webp':return r.abort()
  if f=='road-normal.webp':
   if counts[f]==1:return r.abort()
   if FINAL and counts[f]==2:held.append(r);return
  r.continue_()
 page.route('**/models/environment/*',route);page.on('requestfailed',lambda r:failed.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000)
 expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000);cv=page.locator('canvas[data-city-canvas]')
 if FINAL:
  phase(page,'sky','failed',1);phase(page,'road','failed',1);phase(page,'stone','failed',1);phase(page,'sand','ready',1);phase(page,'concrete','ready',1)
  expect(cv).to_have_attribute('data-pbr-materials','2')
 else:
  expect(cv).to_have_attribute('data-environment-assets','fallback',timeout=150000)
  assert counts['coastal-sky.hdr']==1 and sum(counts.values())==1,counts
  online(page);page.wait_for_timeout(1500)
  assert sum(counts.values())==1,counts
  print('CONFIRMED sky failure gates all four PBR pairs and online does not retry',counts,flush=True)
 expect(cv).to_have_attribute('data-road-surface','local-asphalt');expect(cv).to_have_attribute('data-sky-source','local-clouds')
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000)
 start=pos(cv);saved=progress(page);shot(page,cv,'environment-fallback')
 if FINAL:
  online(page);phase(page,'road','loading',2);phase(page,'stone','exhausted',2);phase(page,'sky','ready',2)
  assert len(held)==1,counts
  for _ in range(3):online(page)
  assert counts['road-normal.webp']==2 and counts['coastal-sky.hdr']==2 and counts['stone-normal.webp']==2,counts
  tier(page,cv,'hd','lite');held[0].continue_();phase(page,'road','ready',2)
  expect(cv).to_have_attribute('data-pbr-materials','3');expect(cv).to_have_attribute('data-road-surface','local-asphalt');expect(cv).to_have_attribute('data-beach-surface','local-sand');expect(cv).to_have_attribute('data-sky-source','local-clouds')
  online(page);tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
  expect(cv).to_have_attribute('data-road-surface','licensed-pbr');expect(cv).to_have_attribute('data-beach-surface','licensed-pbr');expect(cv).to_have_attribute('data-sky-source','licensed-hdr');expect(cv).to_have_attribute('data-stone-surface','local-masonry');expect(cv).to_have_attribute('data-concrete-surface','licensed-pbr')
  phase(page,'stone','exhausted',2)
  shot(page,cv,'environment-recovered')
  for _ in range(3):online(page)
  assert counts=={'coastal-sky.hdr':2,'road-albedo.webp':2,'road-normal.webp':2,'sand-albedo.webp':1,'sand-normal.webp':1,'stone-albedo.webp':2,'stone-normal.webp':2,'concrete-albedo.webp':1,'concrete-normal.webp':1},counts
 assert pos(cv)==start and progress(page)==saved and not errors,(pos(cv),start,errors)
 (OUT/'environment-recovery.json').write_text(json.dumps({'final':FINAL,'counts':counts,'position':start,'progress':True,'failed':failed},indent=2));print('PASS local actual environment recovery final='+str(FINAL),counts,flush=True);page.close()
 if FINAL:
  lite=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');req=[];lite.on('request',lambda r:req.append(r.url));lite.goto(BASE+'/ar/',wait_until='domcontentloaded');lite.locator('[data-city-start="lite"]').tap(timeout=120000);expect(lite.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000);online(lite);lite.wait_for_timeout(500);assert not any('/models/' in u for u in req),req;lite.close();print('PASS fresh mobile Lite zero model requests',flush=True)
 if FINAL:
  normal=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');normal_errors=[];normal.on('pageerror',lambda e:normal_errors.append(str(e)))
  normal.goto(BASE+'/ar/',wait_until='domcontentloaded');normal.locator('[data-city-start="hd"]').click(timeout=120000);expect(normal.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
  nc=normal.locator('canvas[data-city-canvas]');expect(nc).to_have_attribute('data-pbr-materials','4',timeout=150000);expect(nc).to_have_attribute('data-environment-assets','ready',timeout=150000)
  for key in ['road','beach','stone','concrete']:expect(nc).to_have_attribute('data-'+key+'-surface','licensed-pbr')
  expect(nc).to_have_attribute('data-sky-source','licensed-hdr',timeout=150000);assert not normal_errors,normal_errors;normal.close();print('PASS normal HD actual sky plus all four material pairs',flush=True)
 b.close()
