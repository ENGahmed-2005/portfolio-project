from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,base64,math,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(400);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def state(cv):
 return {k:cv.get_attribute('data-'+k) for k in ['player-x','player-z','travel-distance','travel-epoch','player-mode']}
def open_world(page,quality,ar=True):
 page.goto(base+('/ar/' if ar else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=60000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);return board,page.locator('canvas[data-city-canvas]')
def open_photo(page,cv):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(page.locator('.city-photo-hud')).to_be_visible(timeout=30000);expect(cv).to_have_attribute('data-photo-subject','player')
def png(page,cv,name):
 with page.expect_download(timeout=30000) as event:page.locator('[data-photo-capture]').click()
 d=event.value;assert d.suggested_filename.startswith('AMK-Creative-City-') and d.suggested_filename.endswith('.png');d.save_as(out/name)
 im=Image.open(out/name);im.load();assert im.format=='PNG';size=cv.evaluate('(c)=>[c.width,c.height]');assert im.size==tuple(size),(im.size,size)
 # Real, nonblank render: a resized image should have many independent pixel colors.
 rgb=im.convert('RGB').resize((64,64));assert len(set(rgb.getdata()))>70,len(set(rgb.getdata()))
 return {'file':name,'pixels':size,'bytes':(out/name).stat().st_size,'sample_colors':len(set(rgb.getdata()))}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
 board,cv=open_world(page,'lite');page.locator('[data-city-next-guide="experience"]').click();route=page.locator('.city-route-hud');expect(route).to_have_attribute('data-route-status','active',timeout=40000);expect(cv).to_have_attribute('data-photo-mode','no')
 before=state(cv);progress_before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 open_photo(page,cv);expect(route).to_have_count(0);board.focus();page.keyboard.down('w');page.wait_for_timeout(1300);page.keyboard.up('w');assert state(cv)==before,(before,state(cv))
 page.keyboard.press('e');assert state(cv)==before and page.locator('.city-detail-overlay').count()==0
 page.locator('[data-photo-axis="yaw"]').fill('90');expect(cv).to_have_attribute('data-photo-yaw','90')
 page.locator('[data-photo-axis="fov"]').fill('45');expect(cv).to_have_attribute('data-photo-fov','45')
 shot(page,'photo-controls-lite.png',board)
 shotdata=[png(page,cv,'export-lite.png')]
 assert state(cv)==before
 board.focus();page.keyboard.press('Escape');expect(cv).to_have_attribute('data-photo-mode','no');expect(route).to_have_attribute('data-route-status','active')
 board.focus();start=float(cv.get_attribute('data-player-z'));page.keyboard.down('w')
 try:page.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>1",arg=start,timeout=15000)
 finally:page.keyboard.up('w')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress_before
 page.locator('[data-scenery="garage"]').click();expect(cv).to_have_attribute('data-player-x','12.15');expect(cv).to_have_attribute('data-camera-framing','nominal');expect(cv).to_have_attribute('data-camera-wide','true');expect(cv).to_have_attribute('data-camera-arm','9.20');shot(page,'garage-camera-fixed-lite.png',board)
 assert not any('/models/' in u for u in requests),requests;assert not errors,errors;page.close()
 # Actual full HD coastal scene and genuine pedestrian movement.
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));board,cv=open_world(page,'hd');expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
 page.locator('[data-scenery="garage"]').click();expect(cv).to_have_attribute('data-camera-framing','nominal');shot(page,'garage-camera-fixed-hd.png',board)
 page.locator('[data-scenery="overlook"]').click();expect(cv).to_have_attribute('data-player-x','-116.15');expect(cv).to_have_attribute('data-overlook-triangles','2556');shot(page,'coastal-overlook-shade-hd.png',board)
 epoch=cv.get_attribute('data-travel-epoch');start=float(cv.get_attribute('data-travel-distance'));board.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<-121.6",timeout=24000)
 finally:page.keyboard.up('w')
 assert cv.get_attribute('data-travel-epoch')==epoch and float(cv.get_attribute('data-travel-distance'))>start+5
 shot(page,'coastal-overlook-walk-hd.png',board)
 open_photo(page,cv);page.locator('[data-photo-axis="yaw"]').fill('30');expect(cv).to_have_attribute('data-photo-yaw','30');page.locator('[data-photo-axis="distance"]').fill('16');page.locator('[data-photo-axis="height"]').fill('7');page.locator('[data-photo-axis="fov"]').fill('43');expect(cv).to_have_attribute('data-photo-fov','43');shot(page,'photo-coast-hd.png',board);shotdata.append(png(page,cv,'export-coast-hd.png'))
 before=state(cv);page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','sunset');assert float(cv.get_attribute('data-sun-direction-x'))<-.90;page.wait_for_timeout(300);shotdata.append(png(page,cv,'export-coast-golden.png'));shot(page,'photo-golden-hd.png',board)
 page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','night');page.wait_for_timeout(300);shotdata.append(png(page,cv,'export-coast-night.png'));assert state(cv)==before
 assert (out/'export-coast-hd.png').read_bytes()!=(out/'export-coast-golden.png').read_bytes()
 page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','morning')
 assert (out/'export-coast-hd.png').read_bytes()!=(out/'export-coast-night.png').read_bytes()
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');assert not errors,errors;page.close()
 # Touch: no horizontal overflow, controls usable; no model requests in Lite.
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce',accept_downloads=True);req=[];mobile.on('request',lambda r:req.append(r.url));board,cv=open_world(mobile,'lite');open_photo(mobile,cv)
 mobile.locator('[data-photo-subject="car"]').tap();expect(cv).to_have_attribute('data-photo-subject','car')
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 shot(mobile,'photo-mobile.png',board);mobile.locator('[data-photo-panel]').tap();expect(mobile.locator('.cph-panel')).to_have_count(0)
 shotdata.append(png(mobile,cv,'export-mobile.png'));mobile.locator('[data-photo-close]').tap();expect(cv).to_have_attribute('data-photo-mode','no');expect(mobile.locator('.city-joystick')).to_be_visible()
 assert not any('/models/' in u for u in req),req;mobile.close();b.close()
 (out/'photo-tests.json').write_text(json.dumps(shotdata,indent=2));print(json.dumps(shotdata,indent=2));print('PASS real canvas PNG; pause, route, resume, coastal walk, garage nominal, HD day/night, touch, Lite network',flush=True)
