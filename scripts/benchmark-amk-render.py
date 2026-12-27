from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,time,json,base64
qa=Path(os.environ['CITY_QA_DIR']);qa.mkdir(parents=True,exist_ok=True)
base=os.environ['CITY_BASE']
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if 'THREE.WebGLProgram' in e.text or 'GL_INVALID' in e.text else None)
 page.goto(base+'/ar/',wait_until='domcontentloaded',timeout=90000)
 board=page.locator('.city-stage')
 page.locator('[data-city-start="hd"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=board.locator('canvas[data-city-canvas]');expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=120000);expect(canvas).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(canvas).to_have_attribute('data-pbr-materials','4',timeout=120000)
 page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('olive') && document.querySelector('canvas[data-city-canvas]').dataset.showcaseModels?.includes('apartment') && document.querySelector('canvas[data-city-canvas]').dataset.showcaseModels?.includes('shop') && document.querySelector('canvas[data-city-canvas]').dataset.trafficModels?.includes('sedan')",timeout=120000)
 board.scroll_into_view_if_needed();board.focus();capture=page.context.new_cdp_session(page)
 def record(name):
  data=canvas.evaluate('(c)=>({...c.dataset,width:c.width,height:c.height})');results[name]=data;print(name,{k:data.get(k) for k in ('drawCalls','triangles','renderProfile','renderMs','shadowRefresh','vehicleMeshesBefore','vehicleMeshesAfter','width','height')},flush=True)
 def shot(name):
  d=capture.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(qa/name).write_bytes(base64.b64decode(d['data']))
 # settle without additional assets. Q then R forces a same-position/angle draw, not player movement/shadow reposition.
 page.keyboard.press('q');page.keyboard.press('r');record('same_spawn_no_move');shot('spawn.png')
 for _ in range(5):page.keyboard.press('r')
 record('same_market_orbit');shot('market.png')
 page.locator('[data-scenery=coast]').click();page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('palm') && document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('boat')",timeout=120000)
 board.focus();page.keyboard.press('q');page.keyboard.press('r');record('same_coast_no_move');shot('coast.png')
 # Test the new guided walk with actual keyboard locomotion (not teleporting between checkpoints).
 if os.environ.get('TEST_HARBOR_WALK')=='1':
  expect(canvas).to_have_attribute('data-model-wheels','4')
  assert int(canvas.get_attribute('data-vehicle-meshes-after'))<int(canvas.get_attribute('data-vehicle-meshes-before'))
  page.locator('.city-bottom button').click();board.focus();page.keyboard.press('f');expect(canvas).to_have_attribute('data-player-mode','driving',timeout=20000)
  z=float(canvas.get_attribute('data-player-z'));page.keyboard.down('w')
  try:page.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>1.2",arg=z,timeout=20000)
  finally:page.keyboard.up('w')
  expect(canvas).to_have_attribute('data-model-wheels','4');print('batched HD Roadster actual driving and 4 wheel pivots retained',flush=True)
  page.locator('.city-tools button').filter(has_text='جودة').click()
  page.locator('[data-scenery=harborwalk]').click();expect(page.locator('.city-walk-hud')).to_contain_text('1/3',timeout=15000)
  board.focus();page.keyboard.down('w')
  try:expect(page.locator('.city-walk-hud')).to_contain_text('اكتملت الجولة',timeout=90000)
  finally:page.keyboard.up('w')
  assert float(canvas.get_attribute('data-player-x'))<-126;record('walk_completed');shot('walk-completed.png');print('actual keyboard promenade 3/3 complete, pedestrian deck reached',flush=True)
 assert not errors,errors;page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 cdp=mobile.context.new_cdp_session(mobile);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':250,'downloadThroughput':50000,'uploadThroughput':25000,'connectionType':'cellular3g'})
 requests={};received={};cdp.on('Network.requestWillBeSent',lambda e:requests.update({e['requestId']:e['request']['url']}));cdp.on('Network.loadingFinished',lambda e:received.update({e['requestId']:e.get('encodedDataLength',0)}))
 start=time.monotonic();mobile.goto(base+'/ar/',wait_until='domcontentloaded',timeout=120000);expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','ready');elapsed=round((time.monotonic()-start)*1000);expect(mobile.locator('[data-city-start="map"]')).to_be_visible();assert mobile.locator('canvas[data-city-canvas]').count()==0
 expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000);mobile.locator('[data-city-start="map"]').click();expect(mobile.locator('.city-map-panel')).to_be_visible(timeout=120000);interactive=round((time.monotonic()-start)*1000)
 result={'map_ready_ms':elapsed,'map_interactive_ms':interactive,'bytes_completed':sum(received.values()),'model_requests':[v for v in requests.values() if '/models/' in v]};assert not result['model_requests'];results['slow_map']=result;print('400-kbps map',result,flush=True)
 if os.environ.get('TEST_HARBOR_WALK')=='1':
  cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':0,'downloadThroughput':-1,'uploadThroughput':-1,'connectionType':'wifi'})
  mobile.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();mobile.locator('[data-city-start="lite"]').click();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
  joystick=mobile.locator('.city-joystick');joystick.scroll_into_view_if_needed();expect(joystick).to_be_visible();r=joystick.bounding_box();cv=mobile.locator('canvas[data-city-canvas]');start_z=float(cv.get_attribute('data-player-z'))
  x=r['x']+r['width']/2;y=r['y']+r['height']/2-38
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  try:mobile.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>0.4",arg=start_z,timeout=20000)
  finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  mobile.locator('.city-mobile-actions button').first.tap();expect(cv).not_to_have_attribute('data-jump-height','0.00',timeout=12000)
  assert not any('/models/' in v for v in requests.values());print('Lite joystick/jump actual, no HD requests',flush=True)
 mobile.close();b.close()
(qa/'benchmark.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))
