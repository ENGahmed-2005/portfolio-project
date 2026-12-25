from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,time
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 cdp=page.context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':250,'downloadThroughput':50000,'uploadThroughput':25000,'connectionType':'cellular3g'});req={};sizes={};err=[]
 cdp.on('Network.requestWillBeSent',lambda e:req.update({e['requestId']:e['request']['url']}));cdp.on('Network.loadingFinished',lambda e:sizes.update({e['requestId']:e.get('encodedDataLength',0)}));page.on('pageerror',lambda e:err.append(str(e)))
 t=time.monotonic();page.goto(BASE+'/ar/',wait_until='domcontentloaded',timeout=120000);page.locator('[data-city-start="lite"]').tap(timeout=120000);begin=time.monotonic()
 expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000);world=round((time.monotonic()-begin)*1000)
 expect(page.locator('.city-local-map')).to_be_visible(timeout=90000);expect(page.locator('.city-courier-hud')).to_be_visible(timeout=90000);ready=round((time.monotonic()-begin)*1000)
 page.wait_for_timeout(700);assert not any('/models/' in u for u in req.values());assert not err,err
 data={'world_ms_after_choice':world,'world_and_core_hud_ms_after_choice':ready,'total_navigation_ms':round((time.monotonic()-t)*1000),'requests':len(req),'bytes':sum(sizes.values()),'model_requests':[],'top':sorted([(u.split('/')[-1],sizes.get(i,0)) for i,u in req.items()],key=lambda x:-x[1])[:14]}
 (OUT/'lite-budget.json').write_text(json.dumps(data,indent=2));print(json.dumps(data),flush=True);page.screenshot(path=str(OUT/'lite-slow.png'));b.close()
