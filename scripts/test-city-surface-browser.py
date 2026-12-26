from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
BASELINE=os.environ.get('CITY_SURFACE_BASELINE')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def capture(page,cv,mode,pose,label):
 for axis,value in pose:page.locator('[data-photo-axis="'+axis+'"]').fill(str(value))
 expect(cv).to_have_attribute('data-photo-confirmed','true')
 for axis,value in pose:
  attr={'distance':'arm','height':'height','fov':'fov','yaw':'yaw'}[axis]
  if cv.get_attribute('data-photo-'+attr) is not None:
   print(mode,label,'confirming',attr,value,flush=True)
   page.wait_for_function("([attr,value])=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').getAttribute('data-photo-'+attr))-value)<.06",arg=[attr,value],timeout=30000)
 page.wait_for_timeout(350)
 with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=150000)
 d.value.save_as(OUT/(mode+'-'+label+'.png'))
 return cv.evaluate("""e=>({x:e.dataset.playerX,z:e.dataset.playerZ,arm:e.dataset.photoArm,height:e.dataset.photoHeight,fov:e.dataset.photoFov,yaw:e.dataset.photoYaw,confirmed:e.dataset.photoConfirmed,light:e.dataset.lightMode,triangles:e.dataset.triangles,calls:e.dataset.drawCalls,road:e.dataset.roadSurface,sand:e.dataset.beachSurface})""")
def run(b,tier,blocked=False):
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 if blocked:
  page.route('**/models/environment/sand-*.webp',lambda r:r.abort('failed'))
  page.route('**/models/environment/road-*.webp',lambda r:r.abort('failed'))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click()
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 if tier=='hd':
  expect(cv).to_have_attribute('data-environment-assets','ready',timeout=120000)
  expect(cv).to_have_attribute('data-pbr-materials','2' if blocked else '4',timeout=120000)
  expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
  expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
 if not BASELINE:
  expect(cv).to_have_attribute('data-road-surface','licensed-pbr' if tier=='hd' and not blocked else 'local-asphalt')
  expect(cv).to_have_attribute('data-beach-surface','licensed-pbr' if tier=='hd' and not blocked else 'local-sand')
 page.locator('[data-scenery="coast"]').click()
 expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-player-z','44.00')
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 mode=tier+('-fallback' if blocked else '')
 results={}
 road=[('distance',13),('height',2),('fov',71),('yaw',0)]
 beach=[('distance',16),('height',9),('fov',51),('yaw',30)]
 if os.environ.get('CITY_SURFACE_ONLY')!='beach':
  results['road']=capture(page,cv,mode,road,'road')
  results['harbor']=capture(page,cv,mode,beach,'harbor')
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
 page.locator('[data-scenery="overlook"]').click();expect(cv).to_have_attribute('data-player-x','-116.15');expect(cv).to_have_attribute('data-player-z','85.10')
 board.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<-121.6",timeout=120000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
 print(mode,'actual coast walk',cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'),flush=True)
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 coast=[('distance',16),('height',7),('fov',43),('yaw',30)]
 results['beach']=capture(page,cv,mode,coast,'shore')
 page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','sunset')
 results['sunset']=capture(page,cv,mode,coast,'shore-sunset')
 if not BASELINE and tier=='hd' and not blocked:
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite')
  expect(cv).to_have_attribute('data-road-surface','local-asphalt');expect(cv).to_have_attribute('data-beach-surface','local-sand')
  page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-quality-tier','balanced')
  page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-quality-tier','hd')
  expect(cv).to_have_attribute('data-road-surface','licensed-pbr');expect(cv).to_have_attribute('data-beach-surface','licensed-pbr')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 assert not errors,errors
 if tier=='lite':assert not any('/models/' in u for u in req),req
 print(mode,results,flush=True)
 page.close();return results
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 res={}
 for tier in os.environ.get('CITY_SURFACE_TIERS','lite,hd').split(','):res[tier]=run(b,tier)
 if not BASELINE and os.environ.get('CITY_SURFACE_FALLBACK')=='1':res['hd-fallback']=run(b,'hd',True)
 (OUT/'surface-results.json').write_text(json.dumps(res,indent=2));b.close()
