"""Browser audit: station plaques at the unchanged Khotwa and MenuPilot bays."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,travel:d.travelDistance,epoch:d.travelEpoch,mode:d.playerMode,triangles:+d.triangles,draws:+d.drawCalls,quality:d.qualityTier,photoYaw:d.photoYaw,photoArm:d.photoArm,photoHeight:d.photoHeight,photoFov:d.photoFov}}""")
def photo(page,cv,name,yaw,dist,height,fov):
 before=state(cv);page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(val),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=90000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=90000);expect(cv).to_have_attribute('data-photo-height',str(height));expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 with page.expect_download(timeout=120000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode']),(before,s)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
 print(name,s,flush=True);return s
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[]
  page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=stage.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,v,timeout=150000)
  markers=json.loads(cv.get_attribute('data-station-markers'));assert markers=={'count':9,'faces':27,'triangles':594,'batches':2},markers
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");rows={}
  for station,label,x,z in [('khotwa','مدرسة خطوة','7.00','29.00'),('menupilot','مطعم MenuPilot','8.00','0.00')]:
   page.get_by_role('button',name='انتقال سريع إلى '+label,exact=True).click(timeout=90000)
   expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   page.wait_for_function("id=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.deskMediaLoaded||'[]').some(v=>v.id===id&&v.shot&&v.logo)",arg=station,timeout=90000)
   rows[station]=photo(page,cv,f'{tier}-{station}-plaque.png',-24,5,3,41)
   stage.focus();page.keyboard.press('g');expect(cv).to_have_attribute('data-exhibit-open',station,timeout=90000);expect(cv).to_have_attribute('data-exhibit-'+station,'1.000',timeout=90000)
   stage.focus();page.keyboard.press('g');expect(cv).to_have_attribute('data-exhibit-'+station,'0.000',timeout=90000)
   stage.focus();page.keyboard.press('e')
   target=page.locator('.khotwa-lab' if station=='khotwa' else '[data-city-project-card="menupilot"]')
   expect(target).to_be_visible(timeout=90000);page.keyboard.press('Escape');expect(target).not_to_be_visible(timeout=90000)
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not errors,errors
  old=json.loads(progress or '{}');new=json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}');assert old.get('completed',[])==new.get('completed',[]) and old.get('collected',[])==new.get('collected',[])
  report[tier]=rows;page.close()
 b.close();(OUT/'markers.json').write_text(json.dumps(report,indent=2));print('PASS all 27 generated plaque faces, actual HD/Lite kiosk access and unchanged progress',flush=True)
