"""Real matched bridge viewpoint and physical road movement, time transitions and street-lamp material."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
baseline=bool(os.environ.get('CITY_STREET_LAMP_BASELINE'))
TIERS=os.environ.get('CITY_STREET_LAMP_TIERS','lite,hd').split(',')
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):return cv.evaluate("c=>{const d=c.dataset;return [d.playerX,d.playerZ,d.travelDistance,d.travelEpoch]}")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for tier in TIERS:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' and ('Shader Error' in m.text or 'GL_INVALID' in m.text) else None)
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000)
  if not baseline:
   expect(cv).to_have_attribute('data-street-lamp-count','60');expect(cv).to_have_attribute('data-street-lamp-batches','3');assert 40<int(cv.get_attribute('data-street-lamp-pool-count'))<60;assert 0<int(cv.get_attribute('data-street-lamp-triangles'))<23000;expect(cv).to_have_attribute('data-street-lamp-emissive','0.00')
  page.locator('[data-scenery="bridge"]').click();expect(cv).to_have_attribute('data-player-x','3.40',timeout=90000);expect(cv).to_have_attribute('data-player-z','25.70',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);origin=state(cv);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  # Matched fixed photo framing from the honest scenic viewpoint (not a teleport into a model).
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,val in [('yaw','0'),('distance','5'),('height','3'),('fov','49')]:page.locator('[data-photo-axis="'+axis+'"]').fill(val)
  expect(cv).to_have_attribute('data-photo-yaw','0');expect(cv).to_have_attribute('data-photo-arm','5.00',timeout=60000);expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov','49');expect(cv).to_have_attribute('data-photo-height','3');page.wait_for_timeout(2500)
  for i,(mode,em) in enumerate([('morning','0.00'),('sunset','0.38'),('night','1.60')]):
   if i:
    page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode',mode,timeout=60000)
   if not baseline:
    expect(cv).to_have_attribute('data-street-lamp-emissive',em);expect(cv).to_have_attribute('data-street-lamp-pool-opacity',['0.00','0.06','0.28'][i])
   page.wait_for_timeout(2200 if tier=='lite' else 5500);shot(page,f'{tier}-{mode}.png');assert state(cv)==origin
  # Actual close, back to morning, walk forward on the avenue past the existing lamp and route signs.
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');assert state(cv)==origin;page.locator('[data-city-light="night"]').click();expect(cv).to_have_attribute('data-light-mode','morning');stage.focus();page.keyboard.down('w')
  try:page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<19",timeout=120000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);assert state(cv)[3]==origin[3] and float(state(cv)[2])>float(origin[2])+6;expect(cv).to_have_attribute('data-camera-confirmed','true');expect(cv).to_have_attribute('data-wayfinding-count','10')
  assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')");assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req)
  report.append(dict(tier=tier,baseline=baseline,pos=origin,final=state(cv),triangles=cv.get_attribute('data-triangles'),drawCalls=cv.get_attribute('data-draw-calls'),streetLamps=cv.get_attribute('data-street-lamp-count')));print(tier,baseline,report[-1],flush=True);page.close()
 (OUT/'street-lamps.json').write_text(json.dumps(report,indent=2));b.close()
