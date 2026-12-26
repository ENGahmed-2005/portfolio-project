from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def axis(page,cv,name,value):
 slider=page.locator('[data-photo-axis="'+name+'"]');slider.fill(value);expect(slider).to_have_value(value,timeout=40000)
 expect(cv).to_have_attribute('data-photo-arm' if name=='distance' else 'data-photo-'+name,'4.00' if name=='distance' else value,timeout=40000)
def photo(page,cv,kind):
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=40000);page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes',timeout=40000)
 for k,v in [('yaw','180'),('distance','4'),('height','2'),('fov','35')]:axis(page,cv,k,v)
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=40000);shot(page,kind+'-front.png')
 axis(page,cv,'yaw','135');shot(page,kind+'-quarter.png')
 axis(page,cv,'yaw','90');shot(page,kind+'-side.png')
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no',timeout=40000);shot(page,kind+'-follow.png')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for kind in os.environ.get('CITY_HUMAN_TEST','clay,textured').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},reduced_motion='no-preference');errs=[];req=[]
  page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None);page.on('request',lambda r:req.append(r.url))
  if kind=='clay':page.route('**/models/amk-real-avatar.glb',lambda r:r.fulfill(path='/tmp/amk-real-avatar-clay.glb',content_type='model/gltf-binary'))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000);expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=120000)
  photo(page,cv,kind)
  if kind=='textured':
   expect(stage).to_be_focused()
   page.keyboard.down('s')
   try:
    expect(cv).to_have_attribute('data-player-motion','Walk',timeout=40000);shot(page,'walk.png')
    page.keyboard.down('Shift')
    expect(cv).to_have_attribute('data-player-motion','Run',timeout=40000);shot(page,'run.png')
    page.keyboard.down('d');page.wait_for_timeout(650);page.keyboard.up('d')
    page.keyboard.up('Shift');expect(cv).to_have_attribute('data-player-motion','Walk',timeout=40000);shot(page,'run-to-walk.png')
   finally:
    page.keyboard.up('s');page.keyboard.up('Shift')
   expect(cv).to_have_attribute('data-player-motion','Idle',timeout=40000);shot(page,'stop.png')
   page.keyboard.press('Space');expect(cv).to_have_attribute('data-player-motion','Jump',timeout=40000);shot(page,'jump.png');expect(cv).to_have_attribute('data-player-motion','Idle',timeout=40000);expect(cv).to_have_attribute('data-jump-height','0.00',timeout=40000);shot(page,'land.png')
   page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-avatar-portrait','amk-stylized-local',timeout=40000)
   page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-balanced',timeout=40000)
   page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=40000)
  assert not errs,errs;print(kind,'actual in-game front/quarter/profile/follow; detailed rig loaded',flush=True);page.close()
 b.close()
