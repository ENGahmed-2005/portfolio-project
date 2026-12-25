from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,time
qa=Path(os.environ.get('CITY_QA_DIR','/tmp/amk-gaza-world'));qa.mkdir(parents=True,exist_ok=True)
base=os.environ.get('CITY_BASE','http://127.0.0.1:4429')
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1440,'height':1024},device_scale_factor=1)
 errors=[];gl=[];requests=[]
 page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:gl.append(e.text) if 'THREE.WebGLProgram' in e.text or 'GL_INVALID' in e.text else None);page.on('request',lambda r:requests.append(r.url))
 page.goto(base+'/ar/',wait_until='domcontentloaded',timeout=90000);board=page.locator('.city-stage')
 expect(board).to_have_attribute('data-city-mode','ready');assert not any('/models/' in u for u in requests);page.locator('[data-city-start="hd"]').click()
 expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 canvas=board.locator('canvas[data-city-canvas]')
 expect(canvas).to_have_attribute('data-avatar-model','animated-human',timeout=90000);expect(canvas).to_have_attribute('data-car-model','tesla-roadster',timeout=90000)
 board.scroll_into_view_if_needed();page.wait_for_timeout(300);board.screenshot(path=str(qa/'gaza-avatar.png'),timeout=90000)
 print('HD avatar/car loaded',canvas.get_attribute('data-buildings'),canvas.get_attribute('data-damaged-buildings'),flush=True)
 page.locator('[data-scenery=coast]').click();page.wait_for_timeout(300);board.screenshot(path=str(qa/'gaza-coast.png'),timeout=90000)
 page.locator('[data-scenery=memory]').click();page.wait_for_timeout(300);board.screenshot(path=str(qa/'gaza-memory.png'),timeout=90000)
 page.locator('.city-tools button').filter(has_text='الكاميرا').click();page.wait_for_timeout(300);board.screenshot(path=str(qa/'gaza-map.png'),timeout=90000)
 page.locator('[data-arena-start]').click();expect(page.locator('.city-arena-hud')).to_contain_text('تحدي البقاء البرمجي');board.focus();page.keyboard.press('Space');expect(canvas).not_to_have_attribute('data-jump-height','0.00',timeout=12000);board.screenshot(path=str(qa/'gaza-arena.png'),timeout=90000)
 expect(canvas).to_have_attribute('data-jump-height','0.00',timeout=15000);start_z=float(canvas.get_attribute('data-player-z'));page.keyboard.down('w')
 try:page.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>0.6",arg=start_z,timeout=15000)
 finally:page.keyboard.up('w')
 page.keyboard.press('e');expect(page.locator('.city-arena-hud')).to_contain_text('الطاقة');page.locator('.city-arena-hud button').filter(has_text='مغادرة').click();expect(page.locator('.city-arena-hud')).to_have_count(0)
 print('scenery, arena entry/exit, jump/pulse input dispatched; WebGL errors:',gl,'page errors:',errors,flush=True)
 assert not gl,gl
 assert not errors,errors
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
 mobile.goto(base+'/ar/',wait_until='domcontentloaded',timeout=90000);mobile.locator('[data-city-start="lite"]').click();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);expect(mobile.locator('.city-joystick')).to_be_visible();expect(mobile.locator('.city-mobile-actions button').first).to_be_visible()
 mobile.locator('.city-stage').scroll_into_view_if_needed();joystick=mobile.locator('.city-joystick');r=joystick.bounding_box();assert r is not None
 touch=mobile.context.new_cdp_session(mobile);cv=mobile.locator('canvas[data-city-canvas]');start=float(cv.get_attribute('data-player-z'));cx=r['x']+r['width']/2;cy=r['y']+r['height']/2-38
 touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy}]})
 try:mobile.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>0.4",arg=start,timeout=20000)
 finally:touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mobile.locator('.city-mobile-actions button').first.tap();expect(cv).not_to_have_attribute('data-jump-height','0.00',timeout=12000)
 mobile.locator('.city-stage').screenshot(path=str(qa/'gaza-mobile.png'),timeout=90000)
 print('mobile coarse pointer controls visible',flush=True);b.close()
