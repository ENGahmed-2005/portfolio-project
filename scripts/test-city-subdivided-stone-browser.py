"""Real deterministic canal, ocean and fountain photos through the game UI."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,travel:d.travelDistance,epoch:d.travelEpoch,mode:d.playerMode,waterPhase:d.waterPhase,light:d.lightMode,triangles:d.triangles,draws:d.drawCalls,quality:d.qualityTier,photoYaw:d.photoYaw,photoArm:d.photoArm,photoHeight:d.photoHeight,photoFov:d.photoFov,subdivision:+d.commonsSubdividedTriangles}}""")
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
 page.locator('[data-scenery="'+n+'"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[]
  page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and any(x in e.text for x in ['Shader','VALIDATE_STATUS','GL_INVALID','THREE.WebGL']) else None)
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=stage.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,v,timeout=150000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");result={}
  go(page,cv,'commons','53.00','-56.00')
  expect(cv).to_have_attribute('data-commons-subdivided-triangles','1728' if tier=='hd' else '0')
  result['commons']=photo(page,cv,tier+'-commons.png',0,7,5,61)
  result['close']=photo(page,cv,tier+'-commons-close.png',24,5,3,49)
  if tier=='hd':
   for old,new,tri in [('hd','lite','0'),('lite','balanced','0'),('balanced','hd','1728')]:
    page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000);expect(cv).to_have_attribute('data-commons-subdivided-triangles',tri,timeout=90000)
  assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]=result;page.close()
 b.close();(OUT/'subdivision.json').write_text(json.dumps(report,indent=2));print('PASS actual HD/Lite commons, quality transitions photos, no errors or progress changes',flush=True)
