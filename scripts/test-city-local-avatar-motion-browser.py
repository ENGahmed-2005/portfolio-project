from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,speed:+d.playerSpeed,travel:+d.travelDistance,epoch:d.travelEpoch,jump:+d.jumpHeight,mode:d.playerMode,motion:d.playerMotion,pose:d.localAvatarPose?.split(',').map(Number),model:d.avatarModel}}""")
def wait(page,cond):
 try:page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=30000)
 except Exception:
  print('actual state at failure',state(page.locator('canvas[data-city-canvas]')),flush=True);raise
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='no-preference');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-local-avatar-rig','portrait-jointed-v99')
 report={'start':state(cv)};progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 board.focus();page.keyboard.down('w')
 try:
  wait(page,"d.playerMotion==='Walk' && +d.travelDistance>1 && Math.abs(d.localAvatarPose.split(',')[2])>.15")
  report['walk']=state(cv);assert report['walk']['speed']>1 and report['walk']['travel']>1
  cdp=page.context.new_cdp_session(page);(OUT/'lite-walk.png').write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));cdp.detach();
  angles=report['walk']['pose'];assert abs(angles[0]+angles[2]*.75)<.002 and abs(angles[2]+angles[3])<.002
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);expect(cv).to_have_attribute('data-local-avatar-pose','0.000,0.000,0.000,0.000')
 board.focus();page.keyboard.down('Shift');page.keyboard.down('w')
 try:
  wait(page,"d.playerMotion==='Run' && +d.playerSpeed>4.1 && Math.abs(d.localAvatarPose.split(',')[2])>.15")
  report['run']=state(cv);assert report['run']['travel']>report['walk']['travel']
  page.keyboard.up('Shift');wait(page,"d.playerMotion==='Walk' && +d.playerSpeed>1 && +d.playerSpeed<3.86 && Math.abs(d.localAvatarPose.split(',')[2])>.15")
  report['releaseRun']=state(cv);assert report['releaseRun']['travel']>report['run']['travel']
  cdp=page.context.new_cdp_session(page);(OUT/'lite-run-to-walk.png').write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));cdp.detach()
 finally:page.keyboard.up('w');page.keyboard.up('Shift')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);expect(cv).to_have_attribute('data-local-avatar-pose','0.000,0.000,0.000,0.000')
 board.focus();page.keyboard.press('Space');wait(page,"+d.jumpHeight>.2");report['jump']=state(cv)
 expect(cv).to_have_attribute('data-jump-height','0.00',timeout=30000);report['landed']=state(cv);assert report['landed']['jump']==0
 assert report['walk']['epoch']==report['run']['epoch']==report['landed']['epoch']==report['start']['epoch']
 # The current forward spawn route crosses ordinary collectible chips.
 # Accept only real collected chips; no visit, completion or crate reward.
 footProgress=json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}')
 assert not footProgress.get('visited') and not footProgress.get('completed') and not footProgress.get('destroyed') and not footProgress.get('courierCompleted')
 assert set(footProgress.get('collected',[])).issubset({'f13','f01'})
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving');report['driver']=state(cv)
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');report['exit']=state(cv);assert report['exit']['model']=='lite'
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress,(progress,page.evaluate("localStorage.getItem('amk-city-progress-v2')"));assert not errs,errs;assert not any('/models/' in u for u in req),req
 (OUT/'avatar-motion.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);print('PASS true walking/running swing, jump/land, idle and vehicle transition, no model fetch or extra progression outside real walking pickups',flush=True)
 page.close();b.close()
