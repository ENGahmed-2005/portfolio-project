from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,time
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1);cdp=page.context.new_cdp_session(page)
 cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True});cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':250,'downloadThroughput':50000,'uploadThroughput':25000,'connectionType':'cellular3g'})
 req={};by={};cdp.on('Network.requestWillBeSent',lambda e:req.update({e['requestId']:e['request']['url']}));cdp.on('Network.loadingFinished',lambda e:by.update({e['requestId']:e.get('encodedDataLength',0)}))
 t=time.monotonic();page.goto(base+'/ar/',wait_until='domcontentloaded',timeout=120000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','ready');visible=round((time.monotonic()-t)*1000)
 page.locator('[data-city-start="map"]').click(timeout=120000);expect(page.locator('.city-map-panel')).to_be_visible(timeout=120000);interactive=round((time.monotonic()-t)*1000)
 fonts=[(u,by.get(k,0)) for k,u in req.items() if '/fonts/' in u];models=[u for u in req.values() if '/models/' in u]
 family=page.locator('.city-intro h1').evaluate('(e)=>getComputedStyle(e).fontFamily');assert 'Plex City' in family,family
 assert not any('600.woff2' in u or '700.woff2' in u for u,_ in fonts),fonts
 assert not models and page.locator('canvas[data-city-canvas]').count()==0
 resources=sorted([(u.rsplit('/',1)[-1],by.get(k,0)) for k,u in req.items()],key=lambda x:-x[1])
 data={'visible_ms':visible,'map_interactive_ms':interactive,'total_bytes':sum(by.values()),'fonts':fonts,'requests':len(req),'top_resources':resources[:8],'font_family':family,'model_requests':models}
 assert data['total_bytes']<270000,data
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 (out/'font-budget.json').write_text(json.dumps(data,indent=2));print(json.dumps(data),flush=True)
 page.screenshot(path=str(out/'map-mobile-slow.png'));page.close()
 # Traditional Arabic portfolio must retain original design family; no global weight removal.
 regular=b.new_page(viewport={'width':1280,'height':900});regular.goto(base+'/ar/profile/',wait_until='networkidle');f=regular.locator('main h1').first.evaluate('(e)=>getComputedStyle(e).fontFamily')
 assert 'Plex Arabic' in f and 'Plex City' not in f,f
 regular.screenshot(path=str(out/'profile-unchanged.png'));print('Traditional profile still uses full Plex Arabic family.',flush=True)
 b.close()
