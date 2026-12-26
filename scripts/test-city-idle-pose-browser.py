from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def snap(cv):
 return cv.evaluate("c=>{const d=c.dataset;return {pose:d.localIdlePose,phase:+d.waterPhase,frame:+d.renderCount,x:+d.playerX,z:+d.playerZ,speed:+d.playerSpeed,travel:+d.travelDistance,motion:d.playerMotion,quality:d.qualityTier}}")
def wait(page,condition):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+condition+"}",timeout=90000)
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference',device_scale_factor=1);errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00')
 wait(page,"d.localIdlePose && +d.renderCount>2 && +d.playerSpeed===0")
 samples=[snap(cv)]
 for i in range(3):
  old=samples[-1];wait(page,"+d.renderCount>"+str(old['frame'])+"&&d.localIdlePose!=="+json.dumps(old['pose']))
  samples.append(snap(cv))
 assert all((q['x'],q['z'],q['speed'],q['travel'])==(samples[0]['x'],samples[0]['z'],0,samples[0]['travel']) for q in samples),samples
 assert len(set(q['pose'] for q in samples))>=3
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.locator('[data-photo-portrait]').click();expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov','19');photo=snap(cv)
 page.locator('[data-photo-axis="yaw"]').fill('171');expect(cv).to_have_attribute('data-photo-yaw','171');wait(page,"+d.renderCount>"+str(photo['frame']));photo2=snap(cv)
 assert photo['pose']==photo2['pose'] and photo['phase']==photo2['phase'],(photo,photo2)
 page.locator('[data-photo-panel]').click();expect(page.locator('.cph-panel')).to_have_count(0);shot(page,'lite-idle-portrait.png')
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');wait(page,"d.localIdlePose!=="+json.dumps(photo['pose']));resumed=snap(cv)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 board.focus();page.keyboard.down('s')
 try:
  wait(page,"+d.playerSpeed>1 && d.playerMotion==='Walk' && d.localIdlePose==='0.0000,0.0000,0.0000'");walk=snap(cv)
 finally:page.keyboard.up('s')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);wait(page,"d.localIdlePose!=='0.0000,0.0000,0.0000'");again=snap(cv)
 assert not errs,errs;assert not any('/models/' in u for u in req),req
 report['normal']={'samples':samples,'photo':photo,'photo2':photo2,'resumed':resumed,'walk':walk,'again':again}
 page.close()
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=1);page.goto(BASE+'/',wait_until='domcontentloaded')
 page.locator('[data-city-start="lite"]').tap();cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);expect(cv).to_have_attribute('data-local-idle-pose','0.0000,0.0000,0.0000')
 page.locator('[data-city-photo-toggle]').tap();expect(cv).to_have_attribute('data-photo-mode','yes');page.locator('[data-photo-portrait]').tap();expect(cv).to_have_attribute('data-photo-fov','19');expect(cv).to_have_attribute('data-local-idle-pose','0.0000,0.0000,0.0000');report['reduced']=snap(cv);shot(page,'lite-idle-reduced-mobile.png')
 (OUT/'idle-pose.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);page.close();b.close()
