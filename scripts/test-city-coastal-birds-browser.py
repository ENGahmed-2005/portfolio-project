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
  expect(cv).to_have_attribute('data-coastal-bird-count','0');assert int(cv.get_attribute('data-coastal-bird-triangles'))==196
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-coastal-bird-count','7');expect(cv).to_have_attribute('data-coastal-bird-phase','0.000')
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('distance','13'),('height','4'),('fov','61'),('yaw','0')]:
   page.locator('[data-photo-axis="'+axis+'"]').fill(value);expect(cv).to_have_attribute('data-photo-'+axis,value) if axis in ('fov','yaw') else expect(page.locator('[data-photo-axis="'+axis+'"]')).to_have_value(value)
  expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-arm','13.00');page.wait_for_timeout(350)
  with page.expect_download(timeout=30000) as d:page.locator('[data-photo-capture]').click()
  d.value.save_as(OUT/(quality+'-coast.png'))
  print(quality,cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-photo-confirmed'),cv.get_attribute('data-triangles'),flush=True)
  page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','sunset');expect(cv).to_have_attribute('data-coastal-bird-count','7')
  page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','night');expect(cv).to_have_attribute('data-coastal-bird-count','0')
  page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  assert not errors,errors
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 # Actual dynamic coastal flight in Lite, no reward nor network.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference')
 req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-coastal-bird-count','7')
 phase=float(cv.get_attribute('data-coastal-bird-phase'));before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.wait_for_function("(t)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.coastalBirdPhase)>t+.8",arg=phase,timeout=30000)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 print('Live Lite flight phase',phase,'→',cv.get_attribute('data-coastal-bird-phase'),flush=True)
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');phase=cv.get_attribute('data-coastal-bird-phase');page.wait_for_timeout(1200);assert cv.get_attribute('data-coastal-bird-phase')==phase
 page.locator('[data-photo-close]').click();page.locator('[data-scenery="memory"]').click();expect(cv).to_have_attribute('data-coastal-bird-count','0')
 assert not errors,errors;assert not any('/models/' in u for u in req)
 b.close()
