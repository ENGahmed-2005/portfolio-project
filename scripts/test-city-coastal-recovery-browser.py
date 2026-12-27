from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_COASTAL_RECOVERY_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
FILES=[f'coastal-{kind}-{part}.webp' for kind in ['pavers','pier'] for part in ['albedo','normal']]
def phase(page,key,state,n):
 page.wait_for_function("([key,state,n])=>{const v=document.querySelector('canvas[data-city-canvas]')?.dataset.coastalFinishLoads;if(!v)return false;const d=JSON.parse(v)[key];return d.phase===state&&d.attempts===n}",arg=[key,state,n],timeout=150000)
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000)
def online(page):page.evaluate("window.dispatchEvent(new Event('online'))")
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def shot(page,cv,name):
 page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
 n=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=150000)
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
def start(b,fail='pavers',persistent=False,mobile=False):
 page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',is_mobile=mobile,has_touch=mobile)
 counts=dict.fromkeys(FILES,0);held=[];errors=[];requests=[]
 def route(r):
  f=r.request.url.rsplit('/',1)[-1]
  if f not in counts:return r.continue_()
  counts[f]+=1
  if f==f'coastal-{fail}-normal.webp':
   if counts[f]==1 or persistent:return r.abort()
   if FINAL and counts[f]==2:held.append(r);return
  r.continue_()
 page.route('**/models/environment/coastal-*.webp',route);page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+('lite' if mobile else 'hd')+'"]').click(timeout=120000)
 expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
 return page,page.locator('canvas[data-city-canvas]'),counts,held,errors,requests
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page,cv,counts,held,errors,req=start(b)
 expect(cv).to_have_attribute('data-coastal-finish','partial',timeout=150000)
 expect(cv).to_have_attribute('data-coastal-finish-materials','1')
 assert counts==dict.fromkeys(FILES,1),counts
 page.locator('[data-scenery="plaza"]').click(timeout=120000)
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000)
 startpos=pos(cv);saved=progress(page);shot(page,cv,'coastal-partial')
 if FINAL:
  phase(page,'pavers','failed',1);phase(page,'pier','ready',1)
  expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','partial',timeout=120000)
  online(page);phase(page,'pavers','loading',2)
  for _ in range(3):online(page)
  page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.coastalFinishLoads).pavers.attempts===2")
  for _ in range(60):
   if len(held)==1:break
   page.wait_for_timeout(100)
  assert len(held)==1,counts
  tier(page,cv,'hd','lite');held[0].continue_();phase(page,'pavers','ready',2)
  expect(cv).to_have_attribute('data-coastal-finish','flat');expect(cv).to_have_attribute('data-coastal-finish-materials','0')
  tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd');expect(cv).to_have_attribute('data-coastal-finish','world-scaled-pbr')
  expect(cv).to_have_attribute('data-coastal-finish-materials','3');expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','ready',timeout=120000)
  shot(page,cv,'coastal-recovered')
  for _ in range(3):online(page)
  assert counts=={'coastal-pavers-albedo.webp':2,'coastal-pavers-normal.webp':2,'coastal-pier-albedo.webp':1,'coastal-pier-normal.webp':1},counts
 else:
  online(page);page.wait_for_timeout(1500);assert counts==dict.fromkeys(FILES,1),counts
  print('CONFIRMED partial coastal finish remains after reconnect',flush=True)
 assert pos(cv)==startpos and progress(page)==saved and not errors,(pos(cv),startpos,errors)
 (OUT/'coastal-recovery.json').write_text(json.dumps({'final':FINAL,'counts':counts,'position':startpos,'progress':True},indent=2))
 print('PASS actual coastal pair recovery '+str(FINAL),counts,flush=True);page.close()
 if FINAL:
  page,cv,counts,held,errors,req=start(b,fail='pier',persistent=True)
  phase(page,'pier','failed',1);phase(page,'pavers','ready',1);expect(cv).to_have_attribute('data-coastal-finish-materials','2')
  online(page);phase(page,'pier','exhausted',2)
  for _ in range(3):online(page)
  tier(page,cv,'hd','lite');tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
  expect(cv).to_have_attribute('data-coastal-finish','partial');expect(cv).to_have_attribute('data-coastal-finish-materials','2')
  expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','partial',timeout=120000)
  assert counts=={'coastal-pavers-albedo.webp':1,'coastal-pavers-normal.webp':1,'coastal-pier-albedo.webp':2,'coastal-pier-normal.webp':2} and not errors,(counts,errors)
  page.close()
  page,cv,counts,held,errors,req=start(b,mobile=True);online(page);page.wait_for_timeout(500)
  assert not any('/models/' in u for u in req) and not any(counts.values()) and not errors,(counts,errors)
  print('PASS permanent partial status and fresh mobile Lite model-free',flush=True);page.close()
 b.close()
