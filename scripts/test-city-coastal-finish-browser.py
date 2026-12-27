from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
final=os.environ.get('CITY_EXPECT_V201')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None)
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click()
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 if final:expect(cv).to_have_attribute('data-coastal-finish','world-scaled-pbr',timeout=120000);expect(cv).to_have_attribute('data-coastal-finish-materials','3')
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 def shot(name):
  c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
 def frame(before):
  page.wait_for_function("(before)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>before",arg=before,timeout=30000)
 def scene(name,x):
  before=int(cv.get_attribute('data-render-count') or 0);page.locator('[data-scenery="'+name+'"]').click();expect(cv).to_have_attribute('data-player-x',x,timeout=40000);frame(before);shot(name)
 scene('coast','-122.00')
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes',timeout=40000)
 for axis,val in [('yaw','0'),('distance','13'),('height','4'),('fov','51')]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(val)
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=40000);shot('coast-wide')
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no',timeout=40000)
 # Plaza is a separately composed world surface; preserve geometry and map.
 before=int(cv.get_attribute('data-render-count') or 0);page.locator('[data-scenery="plaza"]').click();frame(before);shot('plaza')
 if final:
  coords=cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]")
  page.locator('[data-city-weather="clear"]').click();expect(cv).to_have_attribute('data-weather-mode','overcast');before=int(cv.get_attribute('data-render-count') or 0);page.locator('[data-city-weather="overcast"]').click();expect(cv).to_have_attribute('data-coastal-finish-wet','true');frame(before);shot('plaza-rain')
  page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-coastal-finish','flat');expect(cv).to_have_attribute('data-coastal-finish-wet','false')
  page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-coastal-finish','flat')
  page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-coastal-finish','world-scaled-pbr');expect(cv).to_have_attribute('data-coastal-finish-wet','true')
  page.locator('[data-city-weather="rain"]').click();expect(cv).to_have_attribute('data-coastal-finish-wet','false')
  assert coords==cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]")
  maps=[u for u in req if '/models/environment/coastal-' in u and u.endswith('.webp')];assert len(maps)==4 and len(set(maps))==4,maps
  print('PASS three surfaces, four HD-only assets, wet/dry and tier restoration without new requests or movement',flush=True)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 assert not errs,errs
 page.close()
 if final:
  page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
  requests=[];page.on('request',lambda r:requests.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap();cv=page.locator('canvas[data-city-canvas]')
  expect(cv).to_have_attribute('data-quality-tier','lite',timeout=120000);expect(cv).to_have_attribute('data-coastal-finish','flat')
  assert not any('/models/' in u for u in requests),requests;print('PASS fresh mobile Lite no model/texture downloads',flush=True)
 b.close()
