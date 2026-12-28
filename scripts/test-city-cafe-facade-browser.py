"""Actual matched front/oblique screenshots of MenuPilot's original exterior."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
from PIL import Image
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
BASELINE=os.environ.get('CITY_CAFE_FACADE_BASELINE')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):return cv.evaluate("""c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,arm:d.photoArm,framing:d.photoFraming,confirmed:d.photoConfirmed,draws:+d.drawCalls,triangles:+d.triangles,cafe:+d.cafeTerraceTriangles,facade:d.cafeFacade||'',facadeBatches:+d.cafeFacadeBatches||0,facadeTris:+d.cafeFacadeTriangles||0,awning:+d.cafeAwningVertices}}""")
def photo(page,cv,name,yaw):
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,val in [('yaw',yaw),('distance',11),('height',4.5),('fov',47)]:page.locator(f'[data-photo-axis="{axis}"]').fill(str(val),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 expect(cv).to_have_attribute('data-photo-fov','47',timeout=90000);page.wait_for_timeout(400)
 with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(OUT/(name+'.png'));im=Image.open(OUT/(name+'.png'));im.load();assert im.width>600
 s=state(cv);page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000);return s
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   if page.locator('[data-city-quality-advice-keep]').is_visible():page.locator('[data-city-quality-advice-keep]').click()
  page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  if BASELINE:expect(cv).to_have_attribute('data-cafe-terrace-triangles','2356')
  else:expect(cv).to_have_attribute('data-cafe-facade','material-detail-v1');assert state(cv)['facadeBatches']<=2 and 200<state(cv)['facadeTris']<700
  front=photo(page,cv,tier+'-front',0);oblique=photo(page,cv,tier+'-oblique',30)
  assert front['x']==oblique['x']=='8.00' and front['z']==oblique['z']=='0.00' and front['awning']==oblique['awning']==936
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  stage.focus();page.keyboard.press('e');expect(page.locator('.order-lab')).to_be_visible(timeout=30000);page.keyboard.press('Escape');expect(page.locator('.order-lab')).not_to_be_visible()
  assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').completed?.length||0")==0
  assert not err,err
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not any('/api/' in u for u in req),req
  report[tier]={'front':front,'oblique':oblique};print(tier,report[tier],flush=True);page.close()
 b.close()
(OUT/'facade.json').write_text(json.dumps(report,indent=2));print('PASS matched actual front/oblique photo and existing local lab',flush=True)
