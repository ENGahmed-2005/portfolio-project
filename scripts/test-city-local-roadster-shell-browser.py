from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
 stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-car-model','lite',timeout=60000)
 page.locator('[data-scenery=garage]').click();expect(cv).to_have_attribute('data-player-x','12.15');expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.locator('[data-photo-subject="car"]').click();expect(cv).to_have_attribute('data-photo-subject','car')
 for name,yaw in [('front',135),('rear',45)]:
  for axis,value in [('yaw',yaw),('distance',6),('height',3.5),('fov',39)]:
   page.locator('[data-photo-axis="'+axis+'"]').fill(str(value))
  expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-fov','39');expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
  expect(cv).to_have_attribute('data-photo-arm','6.00' if name=='front' else '4.56');assert 2200 < int(cv.get_attribute('data-car-render-triangles')) < 3400
  with page.expect_download(timeout=90000) as d:page.locator('[data-photo-capture]').click()
  d.value.save_as(OUT/(name+'.png'));im=Image.open(OUT/(name+'.png'));im.load();assert im.format=='PNG' and len(set(im.convert('RGB').resize((64,64)).getdata()))>70
  print(name,cv.get_attribute('data-car-render-triangles'),cv.get_attribute('data-photo-arm'),cv.get_attribute('data-photo-yaw'),flush=True)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress and not errors and not any('/models/' in u or '/api/' in u for u in req),(errors,req)
 b.close()
