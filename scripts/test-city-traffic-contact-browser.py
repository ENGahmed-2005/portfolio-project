from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_TRAFFIC_CONTACT_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def photo(page,cv,name):
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,value in [('yaw',-105),('distance',5),('height',3.5),('fov',47)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(value),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw','-105',timeout=60000);expect(cv).to_have_attribute('data-photo-fov','47',timeout=60000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
 page.wait_for_timeout(800);cv.scroll_into_view_if_needed(timeout=90000)
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 return cv.evaluate("e=>({traffic:JSON.parse(e.dataset.trafficVisuals),contacts:JSON.parse(e.dataset.trafficContacts||'[]'),triangles:+e.dataset.triangles,calls:+e.dataset.drawCalls,x:e.dataset.playerX,z:e.dataset.playerZ})")
def close_photo(page,cv):
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['hd','lite']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
  expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click(timeout=90000)
  expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=60000)
  page.wait_for_function("tier=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.visible&&v.local===(tier==='lite'))",arg=tier,timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  day=photo(page,cv,tier+'-day');close_photo(page,cv)
  print(tier,'day',day,flush=True)
  if FINAL:
   t=next(v for v in day['traffic'] if v['kind']=='taxi');c=next(v for v in day['contacts'] if v['kind']=='taxi');assert c['x']==t['x'] and c['z']==t['z'] and c['opacity']>0,(c,t)
  page.locator('[data-city-light="morning"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','sunset',timeout=60000)
  page.locator('[data-city-light="sunset"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','night',timeout=60000)
  night=photo(page,cv,tier+'-night');close_photo(page,cv);print(tier,'night',night,flush=True)
  if FINAL:
   assert next(v for v in night['contacts'] if v['kind']=='taxi')['opacity']<c['opacity']
  assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'day':day,'night':night};page.close()
 b.close();(OUT/'results.json').write_text(json.dumps(report,indent=2));print('PASS',flush=True)
