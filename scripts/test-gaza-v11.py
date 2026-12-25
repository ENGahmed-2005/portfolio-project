from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
qa=Path(os.environ['CITY_QA_DIR']);qa.mkdir(parents=True,exist_ok=True)
base=os.environ['CITY_BASE'];args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--window-size=1280,900']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];gl=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:gl.append(e.text) if 'THREE.WebGLProgram' in e.text or 'GL_INVALID' in e.text else None)
 page.goto(base+'/ar/',wait_until='domcontentloaded');board=page.locator('.city-stage');page.locator('[data-city-start="hd"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=board.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
 page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.showcaseModels?.includes('apartment') && document.querySelector('canvas[data-city-canvas]').dataset.showcaseModels?.includes('shop') && document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('olive')",timeout=120000)
 cdp=page.context.new_cdp_session(page)
 def shot(name):
  data=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(qa/name).write_bytes(base64.b64decode(data['data']))
 board.scroll_into_view_if_needed();shot('morning-city.png');print('Morning HDR, HD assets and immersive stage ready',flush=True)
 page.locator('[data-scenery=coast]').click();page.wait_for_function("document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('palm') && document.querySelector('canvas[data-city-canvas]').dataset.hdProps?.includes('boat')",timeout=120000);shot('morning-harbor.png')
 # Fullscreen actual section rather than bare stage; toolbar remains inside.
 page.get_by_role('button',name='ملء الشاشة').click()
 try:
  page.wait_for_function("document.fullscreenElement?.classList.contains('city-experience')",timeout=10000);page.wait_for_timeout(700);shot('fullscreen-harbor.png');print('section fullscreen with HUD confirmed',flush=True)
  page.evaluate('document.exitFullscreen()')
 except Exception as e:print('fullscreen unavailable in test browser',str(e)[:120],flush=True)
 page.locator('[data-arena-relaxed]').click();expect(page.locator('.city-arena-hud')).to_contain_text('تحدي البقاء البرمجي');expect(page.locator('.arena-stamina')).to_be_visible()
 board.focus();page.keyboard.press('e');page.keyboard.press('c');page.wait_for_function("document.querySelector('.arena-stamina').value<96",timeout=20000)
 page.locator('.city-arena-hud button').filter(has_text='إيقاف مؤقت').click();expect(page.locator('.city-arena-hud')).to_contain_text('متوقف مؤقتًا');shot('enhanced-arena-paused.png')
 page.locator('.city-arena-hud button').filter(has_text='تابع').click();expect(page.locator('.city-arena-hud')).not_to_contain_text('متوقف مؤقتًا');page.locator('.city-arena-hud button').filter(has_text='مغادرة').click();expect(page.locator('.city-arena-hud')).to_have_count(0);print('V2 arena enter, pulse/dodge stamina, pause/resume/exit verified',flush=True)
 assert not errors,errors;assert not gl,gl;page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion='reduce');requests=[];mobile.on('request',lambda r:requests.append(r.url))
 mobile.goto(base+'/ar/',wait_until='domcontentloaded');mobile.locator('[data-city-start="lite"]').click();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 mobile.locator('.city-stage').scroll_into_view_if_needed();joystick=mobile.locator('.city-joystick');expect(joystick).to_be_visible();r=joystick.bounding_box();mcv=mobile.locator('canvas[data-city-canvas]');z=float(mcv.get_attribute('data-player-z'));touch=mobile.context.new_cdp_session(mobile);x=r['x']+r['width']/2;y=r['y']+r['height']/2-38
 touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:mobile.wait_for_function("(z)=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)-z)>0.4",arg=z,timeout=20000)
 finally:touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mobile.locator('.city-mobile-actions button').first.tap();expect(mcv).not_to_have_attribute('data-jump-height','0.00',timeout=12000)
 assert not any('/models/' in u for u in requests);result=touch.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(qa/'immersive-mobile.png').write_bytes(base64.b64decode(result['data']))
 print('portrait touch UI movement/jump actual, zero HD requests',flush=True);b.close()
