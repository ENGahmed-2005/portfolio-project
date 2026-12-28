from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import math,os,json
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,arm:+d.photoArm,yaw:+d.photoYaw,height:+d.photoHeight,fov:+d.photoFov,framing:d.photoFraming,confirmed:d.photoConfirmed,triangles:+d.triangles,calls:+d.drawCalls,traffic:JSON.parse(d.trafficVisuals||"[]"),models:d.trafficModels}}""")
def photo(page,cv,name,yaw,dist=5,height=3.5,fov=47):
 before=state(cv)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(val))
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=30000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=30000);expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-height',str(height))
 with page.expect_download(timeout=120000) as e:page.locator('[data-photo-capture]').click(timeout=90000)
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);print(name,s,flush=True)
 assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode']), (s,before)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
 return s
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,val in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,val,timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click();expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  if tier=='hd':
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals).some(v=>v.kind==='taxi'&&!v.local)",timeout=120000)
  else:
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').length===3")
  shop=photo(page,cv,tier+'-shop.png',-105,5,3.5,47)
  taxi=next(v for v in shop['traffic'] if v['kind']=='taxi');assert taxi['local']==(tier=='lite') and taxi['z']==5 and taxi['x']==2.8 and taxi['phase']==0 and taxi['wheels']==4,taxi
  if tier=='hd':
   page.locator('[data-city-quality-toggle="hd"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=60000)
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals).every(v=>v.local)",timeout=90000)
   downgrade=photo(page,cv,'hd-downgrade-shop.png',-105,5,3.5,47);assert downgrade['traffic'][1]['local']
   page.locator('[data-city-quality-toggle="lite"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=60000)
   page.locator('[data-city-quality-toggle="balanced"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=60000)
   page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals).some(v=>v.kind==='taxi'&&!v.local)",timeout=120000)
  before=state(cv);board.focus();page.keyboard.down('a')
  try:page.wait_for_function("(start)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.travelDistance)>start+2",arg=before['travel'],timeout=90000)
  finally:page.keyboard.up('a')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);after=state(cv);assert after['epoch']==before['epoch'] and after['travel']>before['travel']+2
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'shop':shop,'walking':after}
  if tier=='hd':report[tier]['downgrade']=downgrade
  page.close()
 # Real-time browser-rendered traffic motion: no synthetic setters.
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='no-preference');req=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click();expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.speed>1&&v.local&&v.visible)",timeout=90000)
 a=state(cv);t0=a['traffic'][1]
 page.wait_for_function("(z)=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.z>z+1)",arg=t0['z'],timeout=90000)
 d=state(cv);t1=d['traffic'][1];assert t1['phase']!=t0['phase'] and t1['wheels']==4,(t0,t1)
 assert not errors and not any('/models/' in u for u in req),(errors,req)
 report['moving']={'before':a,'after':d};print('actual moving traffic',t0,t1,flush=True);page.close()
 b.close();(OUT/'traffic-results.json').write_text(json.dumps(report,indent=2));print('PASS actual ambient traffic photo, HD upgrade/downgrade, actual player and traffic motion; unchanged progress',flush=True)
