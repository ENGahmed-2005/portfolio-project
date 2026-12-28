from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 c=page.context.new_cdp_session(page);s=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(s['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="harborwalk"]').click();expect(cv).to_have_attribute("data-player-x","-94.00",timeout=90000);expect(cv).to_have_attribute("data-player-z","44.00",timeout=90000);expect(cv.locator("..")).to_have_attribute("data-city-relocating","false",timeout=90000);stage.focus();page.keyboard.down('d')
 try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
 before=[cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]
 # This is explicitly a harness-only delayed-frame condition, to make the user-facing cancellation window reproducible.
 page.evaluate("""()=>{const original=window.requestAnimationFrame;window.__originalRAF=original;window.requestAnimationFrame=function(cb){return original.call(window,ts=>{if(document.querySelector('.city-stage[data-city-interior-loading="yes"]'))setTimeout(()=>cb(ts),3500);else cb(ts);})}}""")
 for method in ['button','escape']:
  stage.focus();page.keyboard.press('b');expect(stage).to_have_attribute('data-city-interior-loading','yes');expect(cv).to_have_attribute('data-simulation-paused','true');expect(cv).to_have_attribute('data-interior-id','')
  if method=='button':
   btn=page.locator('.city-interior-loading button');rect=btn.bounding_box();assert rect;shot(page,'simulated-delayed-preparation.png');expect(btn).to_be_visible();page.mouse.click(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
  else:stage.focus();page.keyboard.press('Escape')
  expect(stage).to_have_attribute('data-city-interior-loading','no');expect(cv).to_have_attribute('data-simulation-paused','false');page.wait_for_timeout(7800);expect(cv).to_have_attribute('data-interior-id','');assert [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]==before
 page.evaluate("()=>{window.requestAnimationFrame=window.__originalRAF}")
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89',timeout=30000);expect(stage).to_have_attribute('data-city-interior-loading','no');expect(cv).to_have_attribute('data-simulation-paused','false')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');assert [cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')")]==before
 assert not errors,errors;print('Actual Cancel button/Escape under explicitly simulated delayed frames, no stale entry; subsequent normal entry and exact exit PASS',flush=True);b.close()
