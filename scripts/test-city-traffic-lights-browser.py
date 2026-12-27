from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_TRAFFIC_LIGHT_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def traffic(cv):return json.loads(cv.get_attribute('data-traffic-visuals'))
def taxi(cv):return next(v for v in traffic(cv) if v['kind']=='taxi')
def pos(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def photo(page,cv,name,yaw=-105,distance=5,height=3.5,fov=47):
 before=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,value in [('yaw',yaw),('distance',distance),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(value),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=60000);expect(cv).to_have_attribute('data-photo-fov',str(fov),timeout=60000)
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
 page.wait_for_timeout(500);cv.scroll_into_view_if_needed(timeout=90000)
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click(timeout=90000)
 expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=60000)
 page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&!v.local)",timeout=120000)
 position=pos(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 before=taxi(cv)
 page.locator('[data-city-light="morning"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','sunset',timeout=60000)
 page.locator('[data-city-light="sunset"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','night',timeout=60000)
 if FINAL:
  page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.beamVisible&&v.lights.front>2)",timeout=90000)
 photo(page,cv,'taxi-night')
 night=taxi(cv);assert pos(cv)==position and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 if FINAL:
  assert not before['beamVisible'] and night['beamVisible'] and night['lights']['front']>before['lights']['front']
  tier(page,cv,'hd','lite');page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').every(v=>v.local&&!v.beamVisible)",timeout=90000)
  tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd');page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.beamVisible&&!v.local)",timeout=90000)
  assert pos(cv)==position and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  # Walk into the taxi's existing yield zone. Reduced motion keeps ambient
  # vehicle coordinates fixed while the user's physical controls still work.
  board.focus();page.keyboard.down('d')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>7.6",timeout=60000)
  finally:page.keyboard.up('d')
  board.focus();page.keyboard.down('s')
  try:page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.yielding&&v.lights.rear>2)",timeout=60000)
  finally:page.keyboard.up('s')
  stopped=taxi(cv);assert stopped['yielding'] and stopped['lights']['rear']>night['lights']['rear']
  assert stopped['x']==night['x'] and stopped['z']==night['z'];photo(page,cv,'taxi-yield',135,8,4.5,55)
  (OUT/'traffic-light-results.json').write_text(json.dumps({'before':before,'night':night,'yielding':stopped},indent=2))
  print('PASS actual nighttime headlights, HD/Lite switch, physical walk into yielding zone brightens brake lamps; fixed traffic position',flush=True)
 else: print('PASS actual V207 night taxi baseline',night,flush=True)
 assert not errs,errs;page.close()
 if FINAL:
  page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,reduced_motion='reduce',has_touch=True,is_mobile=True)
  requests=[];page.on('request',lambda q:requests.append(q.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000)
  cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
  expect(page.locator('.city-tools')).to_have_attribute('data-city-tools','compact');page.locator('[data-city-tools-toggle]').tap()
  page.locator('[data-city-light="morning"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','sunset',timeout=60000)
  page.locator('[data-city-light="sunset"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','night',timeout=60000)
  page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').length===3&&JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals).every(v=>!v.beamVisible)",timeout=60000)
  assert not any('/models/' in u for u in requests);print('PASS fresh mobile Lite night zero model downloads',flush=True);page.close()
 b.close()
