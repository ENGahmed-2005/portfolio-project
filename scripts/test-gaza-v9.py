from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,time,base64
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-gaza-world'));qa.mkdir(parents=True,exist_ok=True)
base=os.environ.get('CITY_BASE','http://127.0.0.1:4429')
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 errors=[];gl=[];requests=[]
 capture=page.context.new_cdp_session(page)
 def shot(name):
  result=capture.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(qa/name).write_bytes(base64.b64decode(result['data']))
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:gl.append(e.text) if 'THREE.WebGLProgram' in e.text or 'GL_INVALID' in e.text else None);page.on('request',lambda r:requests.append(r.url))
 page.goto(base+'/ar/',wait_until='domcontentloaded',timeout=90000);board=page.locator('.city-stage')
 expect(board).to_have_attribute('data-city-mode','ready');assert not any('/models/' in u for u in requests);page.locator('[data-city-start="hd"]').click()
 expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=board.locator('canvas[data-city-canvas]')
 expect(canvas).to_have_attribute('data-avatar-model','animated-human',timeout=90000);expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000)
 expect(canvas).to_have_attribute('data-environment-assets','ready',timeout=120000);expect(canvas).to_have_attribute('data-pbr-materials','4',timeout=120000);print('sky+4 PBR materials ready',flush=True);page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('olive')",timeout=120000);page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.showcaseModels?.includes('apartment') && document.querySelector('canvas[data-city-canvas]').dataset.showcaseModels?.includes('shop')",timeout=120000);page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.trafficModels?.includes('sedan')",timeout=120000);print('HD avatar, models and sedan traffic ready',flush=True);board.scroll_into_view_if_needed();page.wait_for_timeout(300);shot('gaza-avatar.png')
 print('HD avatar/car/sky/olive loaded',canvas.get_attribute('data-buildings'),canvas.get_attribute('data-damaged-buildings'),'drawcalls:',canvas.get_attribute('data-draw-calls'),'tris:',canvas.get_attribute('data-triangles'),flush=True)
 board.focus();
 for _ in range(5):page.keyboard.press('r')
 page.wait_for_timeout(300);shot('gaza-market.png')
 page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').click();page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.trafficModels?.includes('van')",timeout=120000);page.wait_for_timeout(300);shot('gaza-traffic.png')
 page.locator('[data-scenery=coast]').click();page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('palm') && document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('boat')",timeout=120000);page.wait_for_timeout(300);shot('gaza-coast.png')
 page.locator('[data-scenery=memory]').click();page.wait_for_timeout(300);shot('gaza-memory.png')
 page.locator('.city-tools button').filter(has_text='الكاميرا').click();page.wait_for_timeout(300);shot('gaza-map.png')
 page.locator('[data-arena-start]').click();expect(page.locator('.city-arena-hud')).to_contain_text('تحدي البقاء البرمجي');board.focus();page.keyboard.press('Space');expect(canvas).not_to_have_attribute('data-jump-height','0.00',timeout=12000);print('arena jump height observed; skip active GPU screenshot to avoid software capture timeout',flush=True)
 expect(canvas).to_have_attribute('data-jump-height','0.00',timeout=15000);start_z=float(canvas.get_attribute('data-player-z'));page.keyboard.down('w')
 try:page.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>0.6",arg=start_z,timeout=15000)
 finally:page.keyboard.up('w')
 page.keyboard.press('e');expect(page.locator('.city-arena-hud')).to_contain_text('الطاقة');page.locator('.city-arena-hud button').filter(has_text='مغادرة').click();expect(page.locator('.city-arena-hud')).to_have_count(0)
 print('scenery, arena entry/exit, jump/pulse input dispatched; WebGL errors:',gl,'page errors:',errors,flush=True)
 assert not gl,gl
 assert not errors,errors
 page.close()
 mobile_requests=[];mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')
 mobile.on('request',lambda r:mobile_requests.append(r.url));mobile.goto(base+'/ar/',wait_until='domcontentloaded',timeout=90000);mobile.locator('[data-city-start="lite"]').click();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);expect(mobile.locator('.city-joystick')).to_be_visible();expect(mobile.locator('.city-mobile-actions button').first).to_be_visible()
 mobile.locator('.city-stage').scroll_into_view_if_needed();joystick=mobile.locator('.city-joystick');r=joystick.bounding_box();assert r is not None
 touch=mobile.context.new_cdp_session(mobile);cv=mobile.locator('canvas[data-city-canvas]');start=float(cv.get_attribute('data-player-z'));cx=r['x']+r['width']/2;cy=r['y']+r['height']/2-38
 touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
 try:mobile.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>0.4",arg=start,timeout=20000)
 finally:touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mobile.locator('.city-mobile-actions button').first.tap();expect(cv).not_to_have_attribute('data-jump-height','0.00',timeout=12000)
 print('mobile jump height observed',flush=True)
 assert not any('/models/' in url for url in mobile_requests),mobile_requests;print('mobile joystick movement/jump verified, no HD asset requests',flush=True);b.close()
