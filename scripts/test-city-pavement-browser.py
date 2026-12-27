from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_PAVEMENT_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def pose(page,cv,name,distance,height,yaw,fov):
 n=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 for axis,value in [('distance',distance),('height',height),('yaw',yaw),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(value),timeout=120000)
 page.wait_for_function("([yaw,fov,n])=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return d.photoConfirmed==='true'&&+d.photoYaw===yaw&&+d.photoFov===fov&&+d.renderCount>n}",arg=[yaw,fov,n],timeout=150000)
 cv.scroll_into_view_if_needed(timeout=120000);shot(page,name);page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000)
def pos(cv):return cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def verify(cv,hd):
 if FINAL:
  expect(cv).to_have_attribute('data-base-ground-surface','original-pavement')
  expect(cv).to_have_attribute('data-base-ground-normal','micro-aggregate' if hd else 'off')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000);verify(cv,True)
 page.locator('[data-scenery="commons"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','53.00',timeout=120000);expect(cv).to_have_attribute('data-player-z','-56.00',timeout=120000)
 start=pos(cv);saved=progress(page)
 pose(page,cv,'hd-commons-pavement',14,5,-24,65)
 # The quiet neighbourhood view is fictional; do not treat it as a real map.
 page.locator('[data-scenery="memory"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','116.00',timeout=120000);expect(cv).to_have_attribute('data-player-z','-155.00',timeout=120000)
 memory=pos(cv);pose(page,cv,'hd-memory-pavement',14,5,-24,65)
 tier(page,cv,'hd','lite');verify(cv,False);pose(page,cv,'lite-memory-pavement',14,5,-24,65)
 tier(page,cv,'lite','balanced');verify(cv,False);tier(page,cv,'balanced','hd');verify(cv,True)
 assert pos(cv)==memory and progress(page)==saved
 if FINAL:
  expect(cv).to_have_attribute('data-base-ground-wet','false')
  page.locator('[data-city-weather="clear"]').click(timeout=120000);expect(cv).to_have_attribute('data-weather-mode','overcast')
  page.locator('[data-city-weather="overcast"]').click(timeout=120000);expect(cv).to_have_attribute('data-weather-mode','rain')
  expect(cv).to_have_attribute('data-base-ground-wet','true');expect(cv).to_have_attribute('data-base-ground-roughness','0.72')
  pose(page,cv,'hd-memory-rain',14,5,-24,65)
  page.locator('[data-city-weather="rain"]').click(timeout=120000);expect(cv).to_have_attribute('data-weather-mode','clear')
  expect(cv).to_have_attribute('data-base-ground-wet','false');expect(cv).to_have_attribute('data-base-ground-roughness','0.96')
 board.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.travelDistance>1",timeout=150000)
 finally:page.keyboard.up('w')
 assert pos(cv)[3]!=memory[3] and progress(page)==saved and not errors,errors
 report['hd']={'commons':start,'memory':memory,'end':pos(cv),'progress':True};page.close()
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=120000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
 cv=page.locator('canvas[data-city-canvas]');verify(cv,False);assert not any('/models/' in u for u in req),req;page.close();report['mobileLiteNoModel']=True
 # Permanent sky failure while four material pairs and models succeed must
 # give a partial-graphics label, not a forever-loading indicator.
 fail=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');calls=[];errs=[]
 def fail_sky(r):calls.append(r.request.url);r.abort()
 fail.route('**/models/environment/coastal-sky.hdr',fail_sky);fail.on('pageerror',lambda e:errs.append(str(e)))
 fail.goto(BASE+'/ar/',wait_until='domcontentloaded');fail.locator('[data-city-start="hd"]').click(timeout=120000);expect(fail.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000);fc=fail.locator('canvas[data-city-canvas]')
 expect(fc).to_have_attribute('data-environment-assets','partial',timeout=150000);expect(fc).to_have_attribute('data-pbr-materials','4',timeout=150000)
 for key,val in [('data-resident-model','ready'),('data-real-avatar-model','ready'),('data-real-avatar-quality','hd'),('data-car-model','tesla-roadster')]:expect(fc).to_have_attribute(key,val,timeout=150000)
 label=fail.locator('[data-city-graphics-status]')
 expect(label).to_have_attribute('data-city-graphics-status','partial' if FINAL else 'loading',timeout=150000)
 fail.evaluate("window.dispatchEvent(new Event('online'))");fail.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.hdEnvironmentLoads).sky.phase==='exhausted'",timeout=150000)
 expect(label).to_have_attribute('data-city-graphics-status','partial' if FINAL else 'loading',timeout=150000)
 assert len(calls)==2 and not errs,(calls,errs);report['permanentSkyBadge']=label.get_attribute('data-city-graphics-status');fail.close()
 (OUT/'pavement.json').write_text(json.dumps(report,indent=2));print('PASS actual local pavement, quality, motion and partial HUD final='+str(FINAL),report,flush=True);b.close()
