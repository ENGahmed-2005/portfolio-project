from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality in os.environ.get('CITY_SKY_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',accept_downloads=True);errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  if quality=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-player-z','44.00')
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('distance','13'),('height','2'),('fov','71'),('yaw','0')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value)
  expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-arm','13.00');expect(cv).to_have_attribute('data-photo-yaw','0');expect(cv).to_have_attribute('data-photo-fov','71')
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  for i,mode in enumerate(['morning','sunset','night','morning']):
   if i:page.locator('[data-photo-light]').click()
   expect(cv).to_have_attribute('data-light-mode',mode)
   if mode in ['sunset','night']:expect(cv).to_have_attribute('data-sky-source','local-clouds' if mode=='sunset' else 'local-night')
   elif quality=='lite':expect(cv).to_have_attribute('data-sky-source','local-clouds')
   elif i==3:expect(cv).to_have_attribute('data-sky-source','licensed-hdr',timeout=120000)
   expect(cv).to_have_attribute('data-coastal-bird-count','0' if mode=='night' else '7')
   page.wait_for_timeout(400)
   if i<3:
    with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=150000)
    d.value.save_as(OUT/(quality+'-'+mode+'.png'))
   print(quality,mode,cv.get_attribute('data-sky-source'),cv.get_attribute('data-triangles'),cv.get_attribute('data-photo-confirmed'),flush=True)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errors,errors
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 b.close()
