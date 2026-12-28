from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,element=None):
 if element:element.scroll_into_view_if_needed()
 page.wait_for_timeout(300);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)));cdp=page.context.new_cdp_session(page);cdp.send('Network.enable');cdp.send('Network.setCacheDisabled',{'cacheDisabled':True})
 req={};by={};cdp.on('Network.requestWillBeSent',lambda e:req.update({e['requestId']:e['request']['url']}));cdp.on('Network.loadingFinished',lambda e:by.update({e['requestId']:e.get('encodedDataLength',0)}))
 def models():return {u.rsplit('/',1)[-1]:by.get(k,0) for k,u in req.items() if '/models/' in u}
 def assert_balanced(roadster=False):
  m=models();allowed={'amk-real-avatar-balanced.glb','amk-roadster.glb'} if roadster else {'amk-real-avatar-balanced.glb'};assert set(m)==allowed,m;return m
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="balanced"]')).to_be_enabled(timeout=90000);assert not models()
 shot(page,'quality-choices.png',page.locator('[data-city-start="balanced"]'))
 page.locator('[data-city-start="balanced"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-quality-tier','balanced');expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-balanced',timeout=120000);expect(cv).to_have_attribute('data-car-model','lite');page.wait_for_timeout(500)
 before=assert_balanced(False);assert 0<before['amk-real-avatar-balanced.glb']<437000,before;expect(cv).to_have_attribute('data-pbr-materials','0');shot(page,'balanced-before-car.png',board)
 # F enters stylized car immediately; actual requested mesh upgrades in place.
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving');expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000);expect(cv).to_have_attribute('data-model-wheels','4')
 after=assert_balanced(True);shot(page,'balanced-car-ready.png',board)
 start=float(cv.get_attribute('data-player-z'));board.focus();page.keyboard.down('w')
 try:page.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>2",arg=start,timeout=20000)
 finally:page.keyboard.up('w')
 assert_balanced(True);board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking')
 # Explicit upgrade allows HDR and textures; downgrade uses cached fallback/no new model fetch.
 page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-quality-tier','hd');expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=120000);assert 'amk-real-avatar.glb' in models();expect(cv).to_have_attribute('data-resident-model','ready',timeout=120000);assert 0<models().get('amk-resident.glb',0)<437000 and 'gaza-avatar.glb' not in models(),models()
 page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite');expect(cv).to_have_attribute('data-avatar-model','lite');expect(cv).to_have_attribute('data-car-model','lite')
 page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-quality-tier','balanced');expect(cv).to_have_attribute('data-avatar-model','animated-human');expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-balanced');expect(cv).to_have_attribute('data-car-model','tesla-roadster')
 assert not errors,errors;data={'balanced_initial_models':before,'balanced_after_car_demand_models':after,'hd_models_after_explicit_upgrade':models()};(out/'balanced-network.json').write_text(json.dumps(data,indent=2));print(json.dumps(data),flush=True);page.close()
 # Cold portrait mobile should retain all four choices, Lite uses no models.
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');mr=[];mobile.on('request',lambda r:mr.append(r.url))
 mobile.goto(base+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="balanced"]')).to_be_enabled(timeout=90000)
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 mobile.locator('[data-city-start="balanced"]').scroll_into_view_if_needed();shot(mobile,'quality-choices-mobile.png')
 mobile.locator('[data-city-start="lite"]').tap();mboard=mobile.locator('.city-stage');expect(mboard).to_have_attribute('data-city-mode','world',timeout=90000);mcv=mobile.locator('canvas[data-city-canvas]');expect(mcv).to_have_attribute('data-quality-tier','lite')
 mobile.locator('[data-city-next-guide="experience"]').tap();expect(mobile.locator('.city-route-hud')).to_have_attribute('data-route-status','active',timeout=40000)
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not any('/models/' in u for u in mr),mr
 shot(mobile,'quality-lite-mobile-route.png',mboard);print('Portrait choices and touch route, Lite no model downloads.',flush=True);b.close()
