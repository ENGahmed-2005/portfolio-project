from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_ROADSTER_LIGHT_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def wait(page,expr,timeout=120000):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+expr+"}",timeout=timeout)
def lamps(cv):return json.loads(cv.get_attribute('data-roadster-lights'))
def state(cv):return cv.evaluate("c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,speed:+d.playerSpeed,travel:+d.travelDistance,epoch:d.travelEpoch,heading:+d.playerHeading}}")
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def photo(page,cv,name,yaw):
 before=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 page.locator('button[data-photo-subject="car"]').click(timeout=120000)
 for axis,value in [('distance','6'),('height','2.5'),('yaw',str(yaw)),('fov','47')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value,timeout=120000)
 wait(page,"d.photoConfirmed==='true'&&d.photoSubject==='car'&&+d.photoYaw==="+str(yaw)+"&&+d.photoFov===47")
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=120000)
 cv.scroll_into_view_if_needed(timeout=120000);shot(page,name)
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_ROADSTER_LIGHT_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=120000)
  board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=150000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000)
  page.locator('[data-scenery="commons"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','53.00',timeout=120000)
  board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=120000);wait(page,"+d.playerSpeed===0")
  start=state(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  day=lamps(cv) if FINAL else None
  if FINAL:
   assert day['representation']==('hd' if tier=='hd' else 'local') and not day['braking'] and day['actualFront']==day['front'] and day['actualRear']==day['rear'],day
   if tier=='hd':assert (day['frontMeshes'],day['rearMeshes'],day['tailMeshes'])==(3,3,1),day
  photo(page,cv,tier+'-day-rear',24)
  page.locator('[data-city-light="morning"]').click(timeout=120000);expect(cv).to_have_attribute('data-light-mode','sunset',timeout=120000)
  page.locator('[data-city-light="sunset"]').click(timeout=120000);expect(cv).to_have_attribute('data-light-mode','night',timeout=120000)
  if FINAL:wait(page,"JSON.parse(d.roadsterLights).actualFront>2&&JSON.parse(d.roadsterLights).actualRear>.7")
  night=lamps(cv) if FINAL else None
  photo(page,cv,tier+'-night-rear',24);photo(page,cv,tier+'-night-front',-156)
  assert state(cv)==start and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  if FINAL:assert night['front']>day['front'] and night['tail']>day['tail'] and not night['braking']
  events=int(cv.get_attribute('data-roadster-brake-events') or 0) if FINAL else 0
  board.focus();page.keyboard.down('w');page.keyboard.down('d')
  try:
   wait(page,"+d.travelDistance>"+str(start['travel']+.7)+"&&+d.playerSpeed>"+("2.5" if FINAL else ".8"))
   if FINAL:page.keyboard.down('s')
  finally:page.keyboard.up('d');page.keyboard.up('w')
  if not FINAL:board.focus();page.keyboard.down('s')
  try:
   if FINAL:
    wait(page,"+d.roadsterBrakeEvents>"+str(events)+"&&+d.roadsterLastBrakeRear>2.5",timeout=120000)
    brake={'appliedEvents':int(cv.get_attribute('data-roadster-brake-events')),'lastActualRear':float(cv.get_attribute('data-roadster-last-brake-rear')),'current':lamps(cv)}
   else:wait(page,"+d.playerSpeed<.3",timeout=120000);brake=None
   shot(page,tier+'-brake-motion')
  finally:page.keyboard.up('s')
  if FINAL:wait(page,"Math.abs(+d.playerSpeed)<.05&&!JSON.parse(d.roadsterLights).braking",timeout=150000);assert lamps(cv)['actualRear']==night['actualRear']
  else:wait(page,"Math.abs(+d.playerSpeed)<.05",timeout=150000)
  assert state(cv)['travel']>start['travel'] and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  if FINAL and tier=='hd':
   page.locator('[data-city-quality-toggle="hd"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=120000);wait(page,"JSON.parse(d.roadsterLights).representation==='local'")
   page.locator('[data-city-quality-toggle="lite"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=120000)
   page.locator('[data-city-quality-toggle="balanced"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=120000);wait(page,"JSON.parse(d.roadsterLights).representation==='hd'")
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not errs,errs;report[tier]={'day':day,'night':night,'brake':brake,'start':start,'end':state(cv),'progressPreserved':True};print('PASS actual roadster lamp and drive',tier,report[tier],flush=True);page.close()
 (OUT/'roadster-light.json').write_text(json.dumps(report,indent=2));b.close()
