"""Local PBR quality switching and existing fictional project interactions."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
from PIL import Image
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def photo(page,cv,name,yaw):
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,val in [('yaw',yaw),('distance',11),('height',4.5),('fov',47)]:page.locator(f'[data-photo-axis="{axis}"]').fill(str(val),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 expect(cv).to_have_attribute('data-photo-fov','47',timeout=90000);page.wait_for_timeout(400)
 with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click(timeout=90000)
 d.value.save_as(OUT/(name+'.png'));im=Image.open(OUT/(name+'.png'));im.load();assert im.width>600
 state=cv.evaluate("""c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,pbr:d.landmarkPbr,bytes:+d.landmarkPbrBytes,draws:+d.drawCalls,triangles:+d.triangles}}""");page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000);return state
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   expect(cv).to_have_attribute('data-landmark-pbr','brick-glass-limestone');expect(cv).to_have_attribute('data-landmark-pbr-bytes','655360')
   if page.locator('[data-city-quality-advice-keep]').is_visible():page.locator('[data-city-quality-advice-keep]').click()
  else:
   expect(cv).to_have_attribute('data-landmark-pbr','off');expect(cv).to_have_attribute('data-landmark-pbr-bytes','0')
  report[tier]={}
  for site,label,x,z in [('cafe','مطعم MenuPilot','8.00','0.00'),('school','مدرسة خطوة','7.00','29.00')]:
   page.get_by_role('button',name='انتقال سريع إلى '+label).click(timeout=90000);expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
   for shot,yaw in [('front',0),('oblique',30)]:
    name=tier+('-school' if site=='school' else '')+'-'+shot;report[tier][site+'-'+shot]=photo(page,cv,name,yaw)
   assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
   if site=='cafe':
    stage.focus();page.keyboard.press('e');expect(page.locator('.order-lab')).to_be_visible(timeout=30000);page.keyboard.press('Escape');expect(page.locator('.order-lab')).not_to_be_visible();assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').completed?.length||0")==0
  if tier=='hd':
   for old,new,pbr in [('hd','lite','off'),('lite','balanced','off'),('balanced','hd','brick-glass-limestone')]:
    page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000);expect(cv).to_have_attribute('data-landmark-pbr',pbr);expect(cv).to_have_attribute('data-landmark-pbr-bytes','655360')
  else:assert not any('/models/' in u for u in req),req
  assert not any('/api/' in u for u in req),req
  assert not any('landmark-pbr' in u for u in req),req
  assert not err,err
  print(tier,report[tier],flush=True);page.close()
 b.close()
(OUT/'pbr.json').write_text(json.dumps(report,indent=2));print('PASS real matched café/school photos, HD-only PBR no downloads, quality transitions and MenuPilot lab',flush=True)
