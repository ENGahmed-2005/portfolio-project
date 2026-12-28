from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.getenv('CITY_PRODUCE_FINAL','1')=='1'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
  stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-scenery=market]').click();expect(cv).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(cv).to_have_attribute('data-player-z','38.85',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  stage.focus();page.keyboard.down('w')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ<26.35",timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
  coord=cv.evaluate("c=>({x:+c.dataset.playerX,z:+c.dataset.playerZ,travel:+c.dataset.travelDistance,epoch:c.dataset.travelEpoch,triangles:+c.dataset.marketTriangles,batches:+c.dataset.marketDrawBatches})")
  assert 25.25<coord['z']<=26.35 and coord['x']==-84.23 and coord['travel']>12 and coord['batches']==5,coord
  if FINAL:expect(cv).to_have_attribute('data-market-produce','olive-oil-v1');assert 7171<coord['triangles']<7500
  for name,yaw,distance,height,fov in [('close',90,5,3.5,39),('oblique',60,6,4,47)]:
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-photo-subject','player')
   for axis,value in [('yaw',yaw),('distance',distance),('height',height),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(value))
   expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
   expect(cv).to_have_attribute('data-photo-arm',f'{distance:.2f}',timeout=60000)
   with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click()
   d.value.save_as(OUT/(tier+'-'+name+'.png'));im=Image.open(OUT/(tier+'-'+name+'.png'));im.load();assert im.format=='PNG' and im.size==tuple(cv.evaluate('c=>[c.width,c.height]')) and len(set(im.convert('RGB').resize((64,64)).getdata()))>70
   print(tier,name,coord,cv.get_attribute('data-photo-arm'),flush=True)
   page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  stage.focus();page.keyboard.down('s')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>38.85",timeout=90000)
  finally:page.keyboard.up('s')
  assert cv.get_attribute('data-travel-epoch')==coord['epoch'] and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress and not errors and not any('/api/' in u or tier=='lite' and '/models/' in u for u in req),(errors,req)
  report[tier]=coord;page.close()
 b.close();(OUT/'produce-results.json').write_text(json.dumps(report,indent=2))
