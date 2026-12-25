from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,time,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 cdp=page.context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':250,'downloadThroughput':50000,'uploadThroughput':25000,'connectionType':'cellular3g'})
 req={};bytes_by={};cdp.on('Network.requestWillBeSent',lambda e:req.update({e['requestId']:e['request']['url']}));cdp.on('Network.loadingFinished',lambda e:bytes_by.update({e['requestId']:e.get('encodedDataLength',0)}))
 t=time.monotonic();page.goto(base+'/ar/',wait_until='domcontentloaded',timeout=120000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','ready');visible=round((time.monotonic()-t)*1000)
 target=page.locator('[data-city-start="map"]');expect(target).to_be_enabled(timeout=120000);hydration=round((time.monotonic()-t)*1000);target.click();expect(page.locator('.city-map-panel')).to_be_visible(timeout=120000);interactive=round((time.monotonic()-t)*1000)
 models=[v for v in req.values() if '/models/' in v];assert not models,models;assert page.locator('canvas[data-city-canvas]').count()==0
 r={'map_visible_ms':visible,'controls_enabled_ms':hydration,'map_open_interactive_ms':interactive,'bytes_received_until_interactive':sum(bytes_by.values()),'model_requests':models}
 print(json.dumps(r),flush=True);(out/'slow-map.json').write_text(json.dumps(r,indent=2))
 page.screenshot(path=str(out/'slow-map.png'));b.close()
