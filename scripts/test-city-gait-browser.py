from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='no-preference')
 errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click()
 stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000);expect(cv).to_have_attribute('data-resident-model','ready',timeout=150000)
 if page.locator('[data-city-quality-advice-keep]').count():page.locator('[data-city-quality-advice-keep]').click()
 page.wait_for_function("""()=>{let rows=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return rows.some(n=>n.representation==='hd'&&n.motion==='Walk'&&n.speed>.8&&Number.isFinite(n.cadence)&&Number.isFinite(n.stature))}""",timeout=150000)
 residents=json.loads(cv.get_attribute('data-pedestrians') or '[]');moving=[n for n in residents if n['representation']=='hd' and n['motion']=='Walk' and n['speed']>.8]
 assert moving and all(abs(n['cadence']-max(.35,min(1.06,n['speed']/(2.05*n['stature']))))<.025 for n in moving),moving
 print('actual resident cadence',moving,flush=True)
 stage.focus();page.keyboard.press('v');expect(cv).to_have_attribute('data-follow-preset','wide',timeout=30000);page.keyboard.press('v');expect(cv).to_have_attribute('data-follow-preset','near',timeout=30000)
 for _ in range(5):page.keyboard.press('r')
 page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw>1.4",timeout=40000)
 cv.hover();page.mouse.wheel(0,-350);stage.focus()
 report=[]
 def capture(name):
  state=cv.evaluate("e=>{const d=e.dataset;return {x:+d.playerX,z:+d.playerZ,speed:+d.playerSpeed,motion:d.playerMotion,cadence:+d.avatarCadence,travel:+d.travelDistance,epoch:d.travelEpoch,preset:d.followPreset,model:d.avatarPortrait,camera:+d.cameraYaw}}")
  report.append({"name":name,**state});c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach();print(name,state,flush=True)
 def wait(expr):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+expr+"}",timeout=90000)
 capture('idle-before')
 page.keyboard.down('d')
 try:
  wait("d.playerMotion==='Walk'&&+d.playerSpeed>2.9");capture('walk')
  page.keyboard.down('Shift')
  wait("d.playerMotion==='Run'&&+d.playerSpeed>5.7");capture('run')
  page.keyboard.up('Shift')
  wait("d.playerMotion==='Walk'&&+d.playerSpeed>2.9&&+d.playerSpeed<3.6");capture('walk-after-run')
 finally:page.keyboard.up('d');page.keyboard.up('Shift')
 wait("d.playerMotion==='Idle'&&+d.playerSpeed===0");capture('idle-after')
 assert all(r['epoch']==report[0]['epoch'] and r['model']=='amk-anatomical-hd' for r in report),report
 run=next(r for r in report if r['name']=='run');walks=[r for r in report if r['motion']=='Walk']
 assert run['speed']>5.7 and 1.1<run['cadence']<=1.335,run
 assert all(r['speed']>2.9 and 1.4<r['cadence']<=1.75 for r in walks),walks
 assert report[-1]['travel']>report[0]['travel'] and not errors,errors
 (OUT/'resident-cadence.json').write_text(json.dumps(moving,indent=2))
 (OUT/'gait.json').write_text(json.dumps(report,indent=2));b.close()
