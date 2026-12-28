"""Actual bridge photos and crossing after removal of continuous road curbs."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,travel:d.travelDistance,epoch:d.travelEpoch,mode:d.playerMode,waterPhase:d.waterPhase,light:d.lightMode,triangles:d.triangles,draws:d.drawCalls,quality:d.qualityTier,photoYaw:d.photoYaw,photoArm:d.photoArm,photoHeight:d.photoHeight,photoFov:d.photoFov}}""")
def photo(page,cv,name,yaw,dist,height,fov,zero=True):
 before=state(cv)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(val),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=90000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=90000);expect(cv).to_have_attribute('data-photo-height',str(height));expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 with page.expect_download(timeout=120000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode','light','waterPhase']) and (not zero or s['waterPhase']=='0.000'),(before,s)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
 print(name,s,flush=True);return s
def go(page,cv,n,x,z):
 page.locator('[data-scenery="'+n+'"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(cv).to_have_attribute('data-contact-car-x','5.50',timeout=90000);expect(cv).to_have_attribute('data-contact-car-z','33.50',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[]
  page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and any(x in e.text for x in ['Shader','VALIDATE_STATUS','GL_INVALID','THREE.WebGL']) else None)
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=stage.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,v,timeout=150000)
  assert json.loads(cv.get_attribute('data-khotwa-kiosk'))=={'x':7.85,'z':31.4,'depth':.82}
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");result={}
  page.get_by_role('button',name='انتقال سريع إلى مدرسة خطوة',exact=True).click(timeout=90000)
  expect(cv).to_have_attribute('data-player-x','7.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','29.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(cv).to_have_attribute('data-contact-car-x','5.50',timeout=90000);expect(cv).to_have_attribute('data-contact-car-z','33.50',timeout=90000)
  expect(cv).to_have_attribute('data-host-motion-id','nabta',timeout=90000)
  page.wait_for_function("JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.deskMediaLoaded||'[]').some(v=>v.id==='khotwa'&&v.shot&&v.logo)",timeout=90000)
  result['front']=photo(page,cv,tier+'-kiosk-front.png',-24,5,3,41)
  result['side']=photo(page,cv,tier+'-kiosk-side.png',-48,5,3.5,41)
  
  assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  # Physical fold-up field guide remains interactive after relocation.
  stage.focus();page.keyboard.press('g');expect(cv).to_have_attribute('data-exhibit-open','khotwa',timeout=90000);expect(cv).to_have_attribute('data-exhibit-khotwa','1.000',timeout=90000)
  stage.focus();page.keyboard.press('g');expect(cv).to_have_attribute('data-exhibit-open','none',timeout=90000);expect(cv).to_have_attribute('data-exhibit-khotwa','0.000',timeout=90000)
  stage.focus();page.keyboard.press('e');expect(page.locator('.khotwa-lab')).to_be_visible(timeout=90000);page.keyboard.press('Escape');expect(page.locator('.khotwa-lab')).not_to_be_visible(timeout=90000)
  old=json.loads(progress or '{}');new=json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}');assert old.get('completed',[])==new.get('completed',[]) and old.get('collected',[])==new.get('collected',[])
  # The curb slot must still support the native vehicle control.
  stage.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=90000);expect(cv).to_have_attribute('data-player-x','5.50',timeout=90000);expect(cv).to_have_attribute('data-player-z','33.50',timeout=90000)
  stage.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking',timeout=90000);expect(cv).to_have_attribute('data-player-z','33.50',timeout=90000)
  assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').completed||[]")==old.get('completed',[])
  assert not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]=result;page.close()
 b.close();(OUT/'canal.json').write_text(json.dumps(report,indent=2));print('PASS actual Khotwa project kiosk photos, media, fold-up guide, E lab and F vehicle entry/exit',flush=True)
