from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os, json, base64, math
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page); img=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(img['data']));c.detach()
def pose(cv):
 v=json.loads(cv.get_attribute('data-boat-helm-grip'));assert v is not None
 print('rendered grip',v,flush=True)
 assert all(math.isfinite(e) and e<.06 for e in v['errors']),v
 assert all(abs(a-b)<.0002 for a,b in zip(v['anchor'],[0,.365,-.18])),v
 assert abs(abs(v['orientation'][1])-1)<.0002 and sum(abs(v['orientation'][i]) for i in [0,2,3])<.0003,v
 return v
def wait_grip(page,representation):
 page.wait_for_function("(r)=>{const e=document.querySelector('canvas[data-city-canvas]');try{return JSON.parse(e.dataset.boatHelmGrip)?.representation===r}catch{return false}}",arg=representation,timeout=90000)
def world_pose(cv):
 return tuple(cv.get_attribute('data-player-'+a) for a in ['x','z','heading','speed'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS); report={}
 for tier in os.environ.get('CITY_HELM_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   keep=page.locator('[data-city-quality-advice-keep]')
   if keep.is_visible():keep.click()
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(stage).to_be_focused()
  page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);pier=world_pose(cv)[:2];before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true');wait_grip(page,'real' if tier=='hd' else 'local')
  initial=pose(cv);page.wait_for_function("(v)=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.boatHelmGrip);return Math.abs(p.pitch-v.pitch)+Math.abs(p.roll-v.roll)>.009}",arg=initial,timeout=20000);rocked=pose(cv)
  # Player remains physically stationary while changing the camera for a
  # screenshot. No synthetic pose or world-state assignment.
  stage.focus();page.keyboard.press('v');expect(cv).to_have_attribute('data-follow-preset','wide');page.keyboard.press('v');expect(cv).to_have_attribute('data-follow-preset','near')
  # Wait on each actual orbit state: the software renderer can still be
  # finishing the prior GPU frame when the key is delivered.
  for _ in range(5):
   old_yaw=float(cv.get_attribute('data-camera-yaw'));stage.focus();page.keyboard.press('q')
   page.wait_for_function("(a)=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw-a)>.20",arg=old_yaw,timeout=20000)
  box=cv.bounding_box();page.mouse.move(box['x']+box['width']*.72,box['y']+box['height']*.72);page.mouse.wheel(0,-450)
  expect(cv).to_have_attribute('data-follow-zoom','0.720',timeout=20000)
  old_frames=int(cv.get_attribute('data-render-count'));page.wait_for_function("(a)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>=a+10",arg=old_frames,timeout=45000)
  pose(cv);shot(page,tier+'-helm-side.png')
  # Actual keyboard travel, actual turn, then let the visual spring settle.
  stage.focus();page.keyboard.down('w')
  try:
   page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>65",timeout=90000)
   page.keyboard.down('d')
   try:
    page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.boatHelmSteering<-.12",timeout=20000)
    turned=pose(cv);assert turned['wheel']<-.10,turned
   finally:page.keyboard.up('d')
  finally:page.keyboard.up('w')
  page.wait_for_function("()=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.boatHelmSteering)<.015",timeout=20000);settled=pose(cv);shot(page,tier+'-helm-movement.png')
  # H pauses the same actual water clock and player/hull transforms. No
  # change to the underlying boat pose while the modal is open.
  stage.focus();page.keyboard.press('h');expect(page.locator('[data-city-pause-open]')).to_be_visible();page.wait_for_timeout(350);paused=pose(cv);phase=cv.get_attribute('data-boat-helm-phase');pos=world_pose(cv)
  page.wait_for_timeout(600);assert cv.get_attribute('data-boat-helm-phase')==phase and world_pose(cv)==pos;assert pose(cv)==paused
  page.locator('[data-city-pause-resume]').click();page.wait_for_function("(t)=>+document.querySelector('canvas[data-city-canvas]').dataset.boatHelmPhase>+t+.05",arg=phase,timeout=20000)
  page.emulate_media(reduced_motion='reduce');expect(cv).to_have_attribute('data-reduced-motion','true');page.wait_for_function("()=>{const v=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.boatHelmGrip);return v.pitch===0&&v.roll===0&&Math.abs(v.wheel)<.0001}",timeout=20000);reduced=pose(cv)
  page.wait_for_timeout(400);assert pose(cv)==reduced
  page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-boat-helm-grip','null',timeout=30000);assert world_pose(cv)[:2]==pier;assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  assert not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'initial':initial,'rocked':rocked,'turn':turned,'settled':settled,'paused':paused,'reduced':reduced};page.close()
 b.close()
(OUT/'helm.json').write_text(json.dumps(report,indent=2))
print('PASS actual local and HD helm contact, deck alignment, wheel turn, pause, calm motion, exact return and no progress changes')
