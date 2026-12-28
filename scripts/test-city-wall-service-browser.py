from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.getenv('CITY_WALL_SERVICE_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def move(page,stage,cv,key,condition):
 stage.focus();page.keyboard.down(key)
 try:page.wait_for_function(condition,timeout=60000)
 finally:page.keyboard.up(key)
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
def state(cv):
 return cv.evaluate("c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,epoch:d.travelEpoch,travel:+d.travelDistance,heading:d.playerHeading,triangles:+d.architectureFaces,batches:+d.architectureBatches,serviceCount:+(d.wallServiceCount||0),serviceTriangles:+(d.wallServiceTriangles||0),serviceBatches:+(d.wallServiceBatches||0),serviceVisible:+(d.wallServiceVisible||0)}}")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
  stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=150000)
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','50.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-68.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");origin=state(cv)
  move(page,stage,cv,'ArrowDown',"()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<=45.1")
  move(page,stage,cv,'ArrowLeft',"()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ<=-88.1")
  move(page,stage,cv,'ArrowUp',"()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX>=51.0")
  before=state(cv);print(tier,'actual close',before,flush=True);assert before['epoch']==origin['epoch'] and before['travel']-origin['travel']>25 and 50.9<=before['x']<52.2 and -89.2<before['z']<=-88.1
  if FINAL:assert 12<=before['serviceCount']<=32 and before['serviceVisible']>0 and 0<before['serviceTriangles']<4500
  for name,yaw,distance,height,fov in [('east',0,7,4.5,47),('east-oblique',-24,8,5,53)]:
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-photo-subject','player')
   for axis,v in [('yaw',yaw),('distance',distance),('height',height),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v))
   expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
   arm=float(cv.get_attribute('data-photo-arm'));assert arm>=4,arm
   with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click()
   d.value.save_as(OUT/(tier+'-'+name+'.png'));im=Image.open(OUT/(tier+'-'+name+'.png'));im.load();assert im.format=='PNG' and im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
   after=state(cv);assert all(after[k]==before[k] for k in ('x','z','epoch','travel','heading'));print(tier,name,arm,after,flush=True)
   page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  if FINAL:
   page.get_by_role('button',name='منظر جوي من الأعلى',exact=True).click();expect(cv).to_have_attribute('data-wall-service-visible','0',timeout=90000)
   page.get_by_role('button',name='منظر جوي من الأعلى',exact=True).click();expect(cv).not_to_have_attribute('data-wall-service-visible','0',timeout=90000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errors,errors
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]=before;page.close()
 b.close();(OUT/'wall-service.json').write_text(json.dumps(report,indent=2))
