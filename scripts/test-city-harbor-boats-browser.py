from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce'); errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  page.locator('[data-city-start="'+quality+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  if quality=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  expect(cv).to_have_attribute('data-harbor-boat-count','18');expect(cv).to_have_attribute('data-harbor-boat-meshes','18');assert 1000<int(cv.get_attribute('data-harbor-boat-triangles'))<12000
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00')
  epoch=cv.get_attribute('data-travel-epoch');old=float(cv.get_attribute('data-travel-distance'))
  board.focus();page.keyboard.down('w')
  try:page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<=-132",timeout=60000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
  assert cv.get_attribute('data-travel-epoch')==epoch and float(cv.get_attribute('data-travel-distance'))>=old+9
  if quality=='hd':page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleBoats)>=2",timeout=120000)
  else:expect(cv).to_have_attribute('data-hd-visible-boats','0')
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('distance','10'),('height','3'),('fov','51'),('yaw','0')]:
   page.locator('[data-photo-axis="'+axis+'"]').fill(value);expect(cv).to_have_attribute('data-photo-'+axis,value) if axis in ('fov','yaw') else expect(page.locator('[data-photo-axis="'+axis+'"]')).to_have_value(value)
  expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-arm','10.00');page.wait_for_timeout(350)
  with page.expect_download(timeout=30000) as d:page.locator('[data-photo-capture]').click()
  d.value.save_as(OUT/(quality+'-coast.png'))
  print(quality,cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-travel-distance'),cv.get_attribute('data-photo-confirmed'),cv.get_attribute('data-photo-arm'),cv.get_attribute('data-triangles'),cv.get_attribute('data-draw-calls'),flush=True)
  print('Authored boat triangles',cv.get_attribute('data-harbor-boat-triangles'),'HD selected',cv.get_attribute('data-hd-visible-boats'),flush=True)
  assert not errors,errors
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 b.close()
