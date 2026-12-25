from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,time,os
root=Path(__file__).resolve().parent.parent
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-city-network'));qa.mkdir(parents=True,exist_ok=True)
ports={'before':int(os.environ.get('BEFORE_PORT','4420')),'after':int(os.environ.get('AFTER_PORT','4421'))}
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
results={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=args)
 for key,port in ports.items():
  page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True)
  cdp=page.context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':250,'downloadThroughput':50000,'uploadThroughput':25000,'connectionType':'cellular3g'})
  req={};bytes_by={}
  cdp.on('Network.requestWillBeSent',lambda e:req.update({e['requestId']:e['request']['url']}))
  cdp.on('Network.loadingFinished',lambda e:bytes_by.update({e['requestId']:e.get('encodedDataLength',0)}))
  start=time.monotonic()
  page.goto(f'http://127.0.0.1:{port}/explore/',wait_until='domcontentloaded',timeout=120000)
  dcl=round((time.monotonic()-start)*1000)
  board=page.locator('.city-stage')
  expect(board).to_be_visible(timeout=30000)
  mode='world' if key=='before' else 'ready'
  expect(board).to_have_attribute('data-city-mode',mode,timeout=90000)
  ready=round((time.monotonic()-start)*1000)
  # Compare requests by a fixed total duration of 12 s from navigation when feasible.
  if time.monotonic()-start<12:page.wait_for_timeout((12-(time.monotonic()-start))*1000)
  model_req=[u for u in req.values() if '/models/amk-roadster.glb' in u]
  results[key]={'domcontentloaded_ms':dcl,'mode_visible_ms':ready,'request_count':len(req),'bytes_completed':sum(bytes_by.values()),'model_requested':bool(model_req),'model_bytes_completed':sum(bytes_by.get(i,0) for i,u in req.items() if '/models/amk-roadster.glb' in u)}
  if key=='after':
   assert not model_req
   expect(page.locator('[data-city-start="map"]')).to_be_visible()
   assert page.locator('canvas[data-car-model]').count()==0
   page.screenshot(path=str(qa/'slow-instant-map.png'),full_page=True)
  print(key,results[key],flush=True)
  page.close()
 print('slow-network initial load results',json.dumps(results),flush=True)
 # Final build, fast environment: instant map missions, lightweight mode, real pickup, HD model on demand, sound and camera.
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1)
 req=[];errors=[]
 page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{ports["after"]}/explore/',wait_until='domcontentloaded')
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','ready')
 assert not any('/models/' in u for u in req)
 page.locator('.city-directory button').filter(has_text='The beginning').click();expect(page.locator('.city-detail h2')).to_be_visible()
 page.locator('.city-answers button').nth(1).click();expect(page.locator('.city-success')).to_be_visible();page.locator('.city-detail .city-panel-head button').click()
 page.locator('[data-city-start="lite"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=60000);canvas=board.locator('canvas[data-car-model]');expect(canvas).to_have_attribute('data-car-model','lite')
 assert not any('/models/' in u for u in req)
 board.focus();page.keyboard.down('ArrowUp')
 try:
  expect(page.locator('.city-progression .city-chips').first).not_to_contain_text('0/12',timeout=15000)
 finally:page.keyboard.up('ArrowUp')
 print('lightweight driving collected a chip',flush=True)
 # real roadster downloads only when explicitly enabled
 page.locator('.city-tools button').filter(has_text='HD').click();expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000);expect(canvas).to_have_attribute('data-model-wheels','4')
 assert any('/models/amk-roadster.glb' in u for u in req)
 page.get_by_role('button',name='Inspect car').click();board.screenshot(path=str(qa/'hd-roadster-preview.png'));page.get_by_role('button',name='Inspect car').click()
 page.locator('.city-tools button').filter(has_text='Camera').click();board.screenshot(path=str(qa/'hd-city-overview.png'));page.locator('.city-tools button').filter(has_text='Camera').click()
 assert not errors,errors
 print('map → lite → HD, chip, mission and 4 model wheels validated',flush=True)
 b.close()
(root/'qa-city-v2'/'network-results.json').write_text(json.dumps(results,indent=2))
