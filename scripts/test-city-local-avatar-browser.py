from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import math,os,json
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,arm:+d.photoArm,yaw:+d.photoYaw,height:+d.photoHeight,fov:+d.photoFov,framing:d.photoFraming,confirmed:d.photoConfirmed,triangles:+d.triangles,calls:+d.drawCalls,avatar:d.avatarModel,rig:d.localAvatarRig,pose:d.localAvatarPose,motion:d.playerMotion,jump:+d.jumpHeight}}""")
def photo(page,cv,name,yaw,dist=5,height=3.5,fov=47):
 before=state(cv)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(val))
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=30000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=30000);expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-height',str(height))
 with page.expect_download(timeout=120000) as e:page.locator('[data-photo-capture]').click(timeout=90000)
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);print(name,s,flush=True)
 assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode']), (s,before)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
 return s
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,val in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,val,timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  back=photo(page,cv,tier+'-back.png',0,4,2,35);front=photo(page,cv,tier+'-front.png',180,4,2,35)
  if not os.environ.get('CITY_AVATAR_BASELINE'):
   assert back['rig']=='portrait-jointed-v99' and front['rig']=='portrait-jointed-v99'
   if tier=='hd':
    page.locator('[data-city-quality-toggle="hd"]').click(timeout=90000);expect(cv).to_have_attribute('data-avatar-model','lite',timeout=90000)
    downgrade=photo(page,cv,'hd-downgrade-back.png',0,4,2,35)
    page.locator('[data-city-quality-toggle="lite"]').click(timeout=90000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
    page.locator('[data-city-quality-toggle="balanced"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=90000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'back':back,'front':front}
  page.close()
 b.close();(OUT/'avatar-photos.json').write_text(json.dumps(report,indent=2));print('PASS actual matched avatar photo exports and tier visibility',flush=True)
