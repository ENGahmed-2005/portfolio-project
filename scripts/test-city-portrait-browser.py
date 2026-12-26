from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def front(page,cv,name):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw','180'),('distance','4'),('height','2'),('fov','35')]:page.locator('[data-photo-axis="'+axis+'"]').fill(val)
 expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-arm','4.00');expect(cv).to_have_attribute('data-photo-yaw','180')
 shot(page,name)
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},reduced_motion='no-preference')
  errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  expect(cv).to_have_attribute('data-local-avatar-rig','portrait-jointed-v99')
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-avatar-portrait','amk-stylized-rig',timeout=30000)
  else:expect(cv).to_have_attribute('data-avatar-portrait','amk-stylized-local')
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00')
  front(page,cv,tier+'-portrait-front.png')
  expect(stage).to_be_focused()
  # Verify physical walk and run states using the actual world.
  page.keyboard.down('s')
  try:
   expect(cv).to_have_attribute('data-player-motion','Walk',timeout=30000)
   if tier=='lite':
    page.wait_for_function("()=>document.querySelector('canvas[data-city-canvas]').dataset.localAvatarJoints.split(',').some(x=>Math.abs(+x)>.1)",timeout=30000)
   else:
    page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.avatarCadence)>1",timeout=30000)
  finally:page.keyboard.up('s')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
  page.keyboard.down('Shift');page.keyboard.down('s')
  try:expect(cv).to_have_attribute('data-player-motion','Run',timeout=30000)
  finally:page.keyboard.up('s');page.keyboard.up('Shift')
  page.keyboard.press('Space')
  expect(cv).to_have_attribute('data-player-motion','Jump',timeout=12000)
  # Jump animation now comes from an authored rig clip or articulated local pose.
  if tier=='lite':page.wait_for_function("()=>{let d=document.querySelector('canvas[data-city-canvas]').dataset;return d.playerMotion==='Jump'&&d.localAvatarJoints.split(',').some(x=>Math.abs(+x)>.15)}",timeout=10000)
  observed=cv.get_attribute('data-local-avatar-joints')
  if tier=='hd':assert float(cv.get_attribute('data-avatar-cadence'))==1
  else:assert any(abs(float(x))>.15 for x in observed.split(',')),observed
  expect(cv).to_have_attribute('data-player-motion','Idle',timeout=30000)
  expect(cv).to_have_attribute('data-jump-height','0.00',timeout=30000)
  print(tier,'portrait confirmed, Walk/Run/Jump/Idle and actual local joints',observed,flush=True)
  if tier=='lite':assert not any('/models/' in u for u in req),req
  else:
   page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-avatar-portrait','amk-stylized-local')
   page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-avatar-portrait','amk-stylized-rig')
  assert not errs,errs;page.close()
 b.close()
