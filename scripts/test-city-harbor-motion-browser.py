from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def state(cv):
 return cv.evaluate("(e)=>({phase:+e.dataset.harborMotionPhase,count:+e.dataset.harborMotionCount,id:+e.dataset.harborMotionId,y:+e.dataset.harborMotionY,roll:+e.dataset.harborMotionRoll,x:+e.dataset.playerX,z:+e.dataset.playerZ,hd:+e.dataset.hdVisibleBoats,triangles:+e.dataset.harborBoatTriangles})")
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality,reduced in [('lite','no-preference'),('lite','reduce'),('hd','no-preference')]:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion=reduced);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  expect(cv).to_have_attribute('data-harbor-motion-count','0');assert state(cv)['phase']==0
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  if quality=='hd':
   page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleBoats)>=1",timeout=120000)
  else:
   expect(cv).to_have_attribute('data-hd-visible-boats','0')
  if reduced=='no-preference':
   page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.harborMotionPhase)>.25",timeout=30000)
   s=state(cv);page.wait_for_function("old=>Number(document.querySelector('canvas[data-city-canvas]').dataset.harborMotionPhase)>old+.6",arg=s['phase'],timeout=30000);n=state(cv)
   assert s['count']>0 and n['count']>0 and s['x']==n['x'] and s['z']==n['z'] and (s['y']!=n['y'] or s['roll']!=n['roll']),[s,n]
  else:
   page.wait_for_timeout(1300);s=state(cv);assert s['phase']==0 and s['count']==0 and s['y']==0 and s['roll']==0,s
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');f=state(cv)
  page.wait_for_timeout(1100);assert state(cv)==f,[f,state(cv)]
  for axis,val in [('distance','10'),('height','3'),('fov','51'),('yaw','0')]:page.locator('[data-photo-axis="'+axis+'"]').fill(val)
  expect(cv).to_have_attribute('data-photo-confirmed','true')
  assert state(cv)['phase']==f['phase'] and state(cv)['y']==f['y']
  print(quality,reduced,'state',json.dumps(s), 'frozen',json.dumps(f),flush=True)
  shot(page,quality+'-'+reduced+'-photo.png')
  if quality=='lite':
   with page.expect_download(timeout=30000) as d:page.locator('[data-photo-capture]').click()
   d.value.save_as(OUT/(quality+'-'+reduced+'-harbor.png'))
  else: print('HD screenshot via browser surface; HD photo download not asserted on software renderer.',flush=True)
  assert not errors,errors
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 b.close()
