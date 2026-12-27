from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,time,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 cdp=page.context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':250,'downloadThroughput':50000,'uploadThroughput':25000,'connectionType':'cellular3g'})
 req={};sizes={};err=[];cdp.on('Network.requestWillBeSent',lambda e:req.update({e['requestId']:e['request']['url']}));cdp.on('Network.loadingFinished',lambda e:sizes.update({e['requestId']:e.get('encodedDataLength',0)}));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded',timeout=120000);page.locator('[data-city-start="map"]').tap(timeout=120000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','map')
 prep=page.locator('[data-city-prepare-world]');expect(prep).to_have_attribute('data-city-prepare-world','idle');expect(page.locator('canvas[data-city-canvas]')).to_have_count(0);initial=set(req)
 # Explicit background import: world stays uninstantiated and Map remains interactive.
 t=time.monotonic();prep.tap();expect(prep).to_have_attribute('data-city-prepare-world','loading');shot(page,'preparing.png');expect(stage).to_have_attribute('data-city-mode','map')
 expect(page.locator('canvas[data-city-canvas]')).to_have_count(0)
 page.locator('[data-host="wave"]').tap();expect(page.locator('.host-chat')).to_be_visible();page.locator('.host-chat [data-topic="1"]').tap();shot(page,'map-while-preparing.png');page.keyboard.press('Escape')
 expect(prep).to_have_attribute('data-city-prepare-world','ready',timeout=150000);prepared_ms=round((time.monotonic()-t)*1000)
 expect(stage).to_have_attribute('data-city-mode','map');assert page.locator('canvas[data-city-canvas]').count()==0
 assert not any('/models/' in u for u in req.values())
 prep.scroll_into_view_if_needed();shot(page,'prepared.png')
 before_enter=set(req);t=time.monotonic();prep.tap();expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(page.locator('.city-local-map')).to_be_visible(timeout=90000);expect(page.locator('.city-courier-hud')).to_be_visible(timeout=90000)
 enter_ms=round((time.monotonic()-t)*1000)
 assert not any('/models/' in u for u in req.values());new_js=[req[i] for i in set(req)-before_enter if '.js' in req[i]];assert not new_js,new_js
 # The historical 9s end-to-end target includes device/software rendering,
 # not just network. Keep the original strict check by default. The explicit
 # comparison mode records the target result and still exercises offline.
 new_css=[req[i] for i in set(req)-before_enter if '.css' in req[i]];assert not new_css,new_css
 target_met=enter_ms<9000
 if os.environ.get('CITY_PREPARE_COMPARE')!='1':assert target_met,enter_ms
 assert not err,err
 data={'map_start_bytes':sum(sizes.get(i,0) for i in initial),'explicit_prepare_ms':prepared_ms,'entry_after_prepare_ms':enter_ms,'total_bytes':sum(sizes.values()),'entry_new_js':new_js,'entry_new_css':new_css,'historic_9s_goal_met':target_met,'requests':len(req)}
 (OUT/'prepared-budget.json').write_text(json.dumps(data,indent=2));print(json.dumps(data),flush=True);page.close()
 # Separate fresh context: offline preparation disabled, then explicit reconnect/preparation,
 # finally the already-loaded Lite world is usable after disconnect.
 off=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 off.goto(BASE+'/ar/',wait_until='domcontentloaded');off.locator('[data-city-start="map"]').tap(timeout=90000);pr=off.locator('[data-city-prepare-world]');off.context.set_offline(True);expect(pr).to_be_disabled();expect(off.locator('.city-map-panel')).to_be_visible()
 off.context.set_offline(False);expect(pr).to_be_enabled();pr.tap();expect(pr).to_have_attribute('data-city-prepare-world','ready',timeout=90000);off.context.set_offline(True);expect(pr).to_be_enabled();pr.tap();expect(off.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);assert off.locator('canvas[data-city-canvas]').count()==1
 expect(off.locator('.city-local-map')).to_be_visible(timeout=90000);expect(off.locator('.city-courier-hud')).to_be_visible(timeout=90000)
 assert off.locator('.city-topbar').evaluate("e=>getComputedStyle(e).backgroundColor")=="rgb(20, 43, 37)"
 assert not off.evaluate("navigator.onLine")
 print('Fresh offline Map blocked initial preparation, reconnect prepared, disconnected Lite entry succeeded.',flush=True);off.close();b.close()
