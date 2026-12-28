from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None);page.on('request',lambda r:req.append(r.url))
 tier=os.environ.get('CITY_BOAT_TIER','lite');page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
 if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
 trim=int(cv.get_attribute('data-player-boat-trim-triangles'));assert 1000<trim<4500;print('Original player boat trim triangles',trim,flush=True)
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(stage).to_be_focused()
 page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000 if tier=='hd' else 30000)
 except Exception:
  print('approach diagnostic',cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,blocked:c.dataset.pathBlocked,motion:c.dataset.playerMotion,active:c.dataset.simulationActive,paused:c.dataset.simulationPaused})'),flush=True);shot(page,'approach-blocked.png');raise
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=10000);x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');shot(page,'boarding-pier.png')
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true');expect(cv).to_have_attribute('data-camera-mode','boat',timeout=30000);expect(cv).to_have_attribute('data-boat-dock','true');shot(page,'boarded.png')
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z)
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true')
 stage.focus();page.keyboard.down('s')
 try:
  expect(cv).to_have_attribute('data-boat-wake-visible','true',timeout=30000);expect(cv).to_have_attribute('data-boat-wake-reverse','true');expect(cv).to_have_attribute('data-boat-wake-offset','1.95');a=float(cv.get_attribute('data-boat-wake-yaw'))-float(cv.get_attribute('data-player-heading'));assert abs(abs(math.atan2(math.sin(a),math.cos(a)))-math.pi)<.08;shot(page,'reverse-wake.png')
 finally:page.keyboard.up('s')
 page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-boat-wake-visible','false')
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true')
 stage.focus();page.keyboard.down('w')
 try:
  page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>71.9",timeout=90000 if tier=='hd' else 45000);expect(cv).to_have_attribute('data-boat-dock','false');expect(cv).to_have_attribute('data-boat-wake-visible','true');expect(cv).to_have_attribute('data-boat-wake-static','false');expect(cv).to_have_attribute('data-boat-wake-offset','1.95');a=float(cv.get_attribute('data-boat-wake-yaw'))-float(cv.get_attribute('data-player-heading'));assert abs(math.atan2(math.sin(a),math.cos(a)))<.08
  old=float(cv.get_attribute('data-player-heading'));print('actual turn start',cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,heading:c.dataset.playerHeading})'),flush=True);page.keyboard.down('d')
  try:page.wait_for_function("(old)=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.playerHeading-old)>.9",arg=old,timeout=90000)
  except Exception:
   print('turn diagnostic',cv.evaluate('(c)=>({x:c.dataset.playerX,z:c.dataset.playerZ,speed:c.dataset.playerSpeed,heading:c.dataset.playerHeading,paused:c.dataset.simulationPaused})'),flush=True);shot(page,'turn-diagnostic.png');raise
  finally:page.keyboard.up('d')
  page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<-159",timeout=90000 if tier=='hd' else 45000)
  shot(page,'steering.png')
 finally:page.keyboard.up('w')
 stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true');page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z);expect(cv).to_have_attribute('data-boat-wake-visible','false')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errs,errs
 if tier=='lite':assert not any('/models/' in u for u in req),req
 print(tier,'Actual pier approach, E board/dock, real WASD sea travel/turn, far docking refused, safe explicit return, exact coordinates/no XP',flush=True)
 b.close()
