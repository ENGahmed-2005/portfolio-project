from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_TANK_RIB_FINAL')=='1'
expect.set_options(timeout=120000)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality in os.environ.get('CITY_ROOF_TIERS','hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  if quality=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  expect(cv).to_have_attribute('data-neighbourhood-sidewalks','517');expect(cv).to_have_attribute('data-neighbourhood-courts','6');expect(cv).to_have_attribute('data-neighbourhood-ground-triangles','1046');expect(cv).to_have_attribute('data-roof-solar-arrays','15');expect(cv).to_have_attribute('data-roof-solar-panels','38');expect(cv).to_have_attribute('data-roof-solar-triangles','1252');expect(cv).to_have_attribute('data-ordinary-junctions','76');expect(cv).to_have_attribute('data-marked-crossings','20');expect(cv).to_have_attribute('data-junction-mark-triangles','2298');expect(cv).to_have_attribute('data-street-finish-triangles','1844');expect(cv).to_have_attribute('data-graded-road-patches','15')
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00')
  epoch=cv.get_attribute('data-travel-epoch');start=float(cv.get_attribute('data-travel-distance'))
  for key,condition in [('ArrowDown',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<=45.1"),('ArrowLeft',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<=-75")]:
   board.focus();page.keyboard.down(key)
   try:page.wait_for_function(condition,timeout=60000)
   finally:page.keyboard.up(key)
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
  assert cv.get_attribute('data-travel-epoch')==epoch and float(cv.get_attribute('data-travel-distance'))>start+10
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('distance','15'),('height','12'),('fov','65'),('yaw','90')]:
   page.locator('[data-photo-axis="'+axis+'"]').fill(value);expect(cv).to_have_attribute('data-photo-'+axis,value) if axis in ('fov','yaw') else expect(page.locator('[data-photo-axis="'+axis+'"]')).to_have_value(value)
  expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-arm','15.00');page.wait_for_timeout(350)
  before=int(cv.get_attribute('data-render-count'));page.locator('[data-photo-grid]').click(timeout=120000);page.locator('[data-photo-panel]').click(timeout=120000)
  page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
  c=page.context.new_cdp_session(page);(OUT/(quality+'-roof.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
  page.locator('[data-photo-panel]').click(timeout=120000)
  page.locator('[data-photo-axis="yaw"]').fill('60');expect(cv).to_have_attribute('data-photo-yaw','60');expect(cv).to_have_attribute('data-photo-confirmed','true')
  page.locator('[data-photo-panel]').click(timeout=120000);page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
  c=page.context.new_cdp_session(page);(OUT/(quality+'-roof-angle.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
  print(quality,cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'),cv.get_attribute('data-photo-confirmed'),cv.get_attribute('data-photo-arm'),cv.get_attribute('data-triangles'),cv.get_attribute('data-draw-calls'),flush=True)
  tank=cv.evaluate('c=>({count:+(c.dataset.roofTankCount||0),batches:+(c.dataset.roofTankDetailBatches||0),triangles:+(c.dataset.roofTankDetailTriangles||0),enabled:c.dataset.roofTankDetailEnabled})')
  if FINAL:assert tank['count']>0 and tank['batches']>0 and tank['triangles']>0 and tank['enabled']==('true' if quality=='hd' else 'false'),tank
  else:assert tank['count']==0,tank
  (OUT/(quality+'-tank.json')).write_text(json.dumps(tank,indent=2))
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
  if FINAL and quality=='hd':
   page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no')
   position=cv.evaluate('c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch]')
   page.locator('[data-city-quality-toggle="hd"]').click(timeout=120000);expect(cv).to_have_attribute('data-roof-tank-detail-enabled','false')
   page.locator('[data-city-quality-toggle="lite"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','balanced');expect(cv).to_have_attribute('data-roof-tank-detail-enabled','false')
   page.locator('[data-city-quality-toggle="balanced"]').click(timeout=120000);expect(cv).to_have_attribute('data-roof-tank-detail-enabled','true')
   assert cv.evaluate('c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch]')==position and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
  assert not errors,errors
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 b.close()
