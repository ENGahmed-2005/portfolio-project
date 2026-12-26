from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap()
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="garage"]').tap();expect(page.locator('[data-city-physics-zone]')).to_be_visible()
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");start=json.loads(cv.get_attribute('data-physics-bodies'))[0]
 joy=page.locator('.city-joystick');expect(joy).to_be_visible();expect(cv).to_have_attribute('data-player-x','12.15');joy.scroll_into_view_if_needed();page.wait_for_function("()=>{const e=document.querySelector('.city-joystick'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width*.19,r.y+r.height/2))}",timeout=30000);r=joy.bounding_box();x=r['x']+r['width']*.19;y=r['y']+r['height']/2
 c=page.context.new_cdp_session(page)
 c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
 try:page.wait_for_function("(s)=>{const b=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.physicsBodies)[0];return Math.hypot(b.x-s.x,b.z-s.z)>.35}",arg=start,timeout=50000)
 except Exception:
  print('Touch diagnostic',cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,blocked:c.dataset.pathBlocked})'),flush=True);shot(page,'mobile-physics-touch-failed.png');raise
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 c.detach();expect(cv).to_have_attribute('data-player-speed','0.000',timeout=20000);shot(page,'mobile-physics.png')
 hud=page.locator('[data-city-physics-zone]').bounding_box()
 for selector in ['.host-talk','.city-joystick','.city-action']:
  target=page.locator(selector).first
  if target.is_visible():
   other=target.bounding_box()
   assert not (hud['x']<other['x']+other['width'] and hud['x']+hud['width']>other['x'] and hud['y']<other['y']+other['height'] and hud['y']+hud['height']>other['y']),(selector,hud,other)
 page.locator('[data-scenery="garage"]').tap();page.locator('[data-city-physics-reset]').tap();expect(page.locator('.city-toast')).to_contain_text('تقدّمك محفوظ');assert json.loads(cv.get_attribute('data-physics-bodies'))[0]==start;
 toast=page.locator('.city-toast').bounding_box();hud=page.locator('[data-city-physics-zone]').bounding_box();assert toast and hud and not(hud['x']<toast['x']+toast['width'] and hud['x']+hud['width']>toast['x'] and hud['y']<toast['y']+toast['height'] and hud['y']+hud['height']>toast['y']),(hud,toast);shot(page,'mobile-physics-restored.png')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errs,errs;assert not any('/models/' in u for u in req),req
 print('390 mobile emulation: actual touch joystick displaces cube, no XP or model requests',flush=True);b.close()
