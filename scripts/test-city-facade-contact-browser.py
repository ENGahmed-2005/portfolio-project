"""Matched real world photos for near intact facade contact shading."""
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_FACADE_CONTACT_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,travel:d.travelDistance,epoch:d.travelEpoch,mode:d.playerMode,light:d.lightMode,quality:d.qualityTier,triangles:+d.triangles,calls:+d.drawCalls,archFaces:d.architectureFaces,archBatches:d.architectureBatches,contactCount:d.facadeContactCount,contactTriangles:d.facadeContactTriangles,contactCells:d.facadeContactCells,contactVisible:d.facadeContactVisible,contactOpacity:d.facadeContactOpacity}}""")
def photo(page,cv,name,yaw,dist,height,fov):
 before=state(cv);page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,v in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=90000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=90000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000);expect(cv).to_have_attribute('data-photo-height',str(height));expect(cv).to_have_attribute('data-photo-fov',str(fov))
 with page.expect_download(timeout=120000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode','light'])
 print(name,s,flush=True);page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no');return s
def go(page,cv,name,x,z):
 page.locator('[data-scenery="'+name+'"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);errs=[];req=[]
  page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and any(q in e.text for q in ['Shader','VALIDATE_STATUS','THREE.WebGL','GL_INVALID']) else None);page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':
   for k,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(k,v,timeout=150000)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");s={}
  go(page,cv,'market','-84.23','38.85')
  page.wait_for_function("r=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').length===2&&JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').every(n=>n.representation===r)",arg='hd' if tier=='hd' else 'local',timeout=120000)
  s['market']=photo(page,cv,tier+'-market.png',0,7,4,55)
  page.locator('[data-city-light="morning"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','sunset',timeout=90000)
  page.locator('[data-city-light="sunset"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','night',timeout=90000)
  s['night']=photo(page,cv,tier+'-night.png',0,7,4,55)
  page.locator('[data-city-light="night"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','morning',timeout=90000)
  go(page,cv,'commons','53.00','-56.00')
  page.wait_for_function("r=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(n=>n.id==='workshop-east'&&n.representation===r)",arg='hd' if tier=='hd' else 'local',timeout=120000)
  s['commons']=photo(page,cv,tier+'-commons.png',-24,12,6,65)
  if FINAL:
   first=s['market'];assert 0<int(first['contactCount'])<=138 and int(first['contactTriangles'])==32*int(first['contactCount'])
   assert int(first['contactVisible'])>0 and float(s['night']['contactOpacity'])<float(first['contactOpacity'])
   btn=page.get_by_role('button',name='منظر جوي من الأعلى',exact=True);btn.click();expect(cv).to_have_attribute('data-facade-contact-visible','0',timeout=90000);btn.click();expect(cv).not_to_have_attribute('data-facade-contact-visible','0',timeout=90000)
  assert saved==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not errs,errs
  if tier=='lite':assert not any('/models/' in r for r in req),req
  report[tier]=s;page.close()
 b.close();(OUT/'facade-contact.json').write_text(json.dumps(report,indent=2));print('PASS actual fixed facade morning/night and neighbourhood photos; no error/progress change',flush=True)
