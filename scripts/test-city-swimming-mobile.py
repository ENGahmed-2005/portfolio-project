from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap()
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="coast"]').tap();expect(cv).to_have_attribute('data-player-x','-122.00');page.wait_for_timeout(350);joy=page.locator('.city-joystick');expect(joy).to_be_visible()
 def hold(test):
  r=joy.bounding_box();x=r['x']+r['width']/2;y=r['y']+r['height']*.19;c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  try:test()
  except Exception:
   print('touch diagnostic',cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,blocked:c.dataset.pathBlocked,mode:c.dataset.playerMode,skips:c.dataset.gpuFrameSkips})'),flush=True);raise
  finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
 hold(lambda:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000));expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);page.wait_for_timeout(350);before=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'));prog=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-city-swim]').tap();expect(cv).to_have_attribute('data-swimming','true');expect(cv).to_have_attribute('data-camera-mode','swim');expect(cv).to_have_attribute('data-swim-float-blend','0.000')
 def movement():
  page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return +d.playerZ>51.5&&+d.swimWakeStrength>.2&&+d.swimFloatBlend>.8}",timeout=90000)
  c=page.context.new_cdp_session(page);shot=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/'mobile-swim.png').write_bytes(base64.b64decode(shot['data']));c.detach()
 hold(movement)
 page.locator('[data-city-return-pier]').tap();expect(cv).to_have_attribute('data-swimming','false');expect(cv).to_have_attribute('data-swim-wake-strength','0.000',timeout=30000);expect(cv).to_have_attribute('data-player-x',before[0]);expect(cv).to_have_attribute('data-player-z',before[1]);assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==prog;assert not errs,errs;assert not any('/models/' in u for u in req)
 print('390 actual touch swim movement, return, no XP/model requests',flush=True);b.close()
