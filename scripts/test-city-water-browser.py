from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
def phase(cv):return float(cv.get_attribute('data-water-phase'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality,reduce in [('lite','no-preference'),('lite','reduce'),('hd','no-preference')]:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion=reduce)
  shader=[];errors=[];req=[];page.on('console',lambda m:shader.append(m.text) if m.type=='error' and ('Shader' in m.text or 'GL_INVALID' in m.text or 'THREE.WebGL' in m.text) else None);page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  if quality=='hd':page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleBoats)>=1",timeout=120000)
  before=phase(cv)
  if reduce=='no-preference':page.wait_for_function("old=>Number(document.querySelector('canvas[data-city-canvas]').dataset.waterPhase)>old+.45",arg=before,timeout=30000)
  else:page.wait_for_timeout(1000);assert phase(cv)==before==0
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');held=phase(cv)
  page.wait_for_timeout(1100);assert phase(cv)==held
  for axis,v in [('distance','10'),('height','5'),('fov','61'),('yaw','0')]: page.locator('[data-photo-axis="'+axis+'"]').fill(v)
  expect(cv).to_have_attribute('data-photo-confirmed','true');assert phase(cv)==held
  if reduce=='reduce':
   with page.expect_download(timeout=30000) as d:page.locator('[data-photo-capture]').click()
   d.value.save_as(OUT/'lite-reduced-coast.png')
  else:shot(page,quality+'-coast.png')
  assert phase(cv)==held
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','no')
  if reduce=='no-preference':page.wait_for_function("old=>Number(document.querySelector('canvas[data-city-canvas]').dataset.waterPhase)>old",arg=held,timeout=30000)
  else: assert phase(cv)==0
  print(quality,reduce,'before',before,'held',held,'resumed',phase(cv),'world',cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),flush=True)
  assert not shader,shader;assert not errors,errors
  if quality=='lite':assert not any('/models/' in u for u in req),req
  page.close()
 b.close()
