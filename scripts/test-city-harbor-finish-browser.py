from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
baseline=os.environ.get('CITY_HARBOR_BASELINE')=='1'
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);result={}
 for tier in os.environ.get('CITY_HARBOR_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
  if not baseline:
   expect(cv).to_have_attribute('data-harbor-finish','local-limestone-cedar')
   expect(cv).to_have_attribute('data-harbor-bench-slats','42')
   expect(cv).to_have_attribute('data-harbor-finish-batches','6')
  page.locator('[data-scenery="harborwalk"]').click();expect(page.locator('.city-walk-hud')).to_contain_text('1/3')
  stage.focus();stage.scroll_into_view_if_needed();page.keyboard.down('w')
  try:expect(page.locator('.city-walk-hud')).to_contain_text('اكتملت الجولة',timeout=120000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=60000)
  assert float(cv.get_attribute('data-player-x'))<-126
  before=[cv.get_attribute(k) for k in ['data-player-x','data-player-z','data-travel-distance']]
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('distance','6'),('height','3'),('fov','65'),('yaw','0')]:
   page.locator('[data-photo-axis="'+axis+'"]').fill(value);expect(page.locator('[data-photo-axis="'+axis+'"]')).to_have_value(value)
  expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
  expect(cv).to_have_attribute('data-photo-arm','6.00',timeout=90000)
  expect(cv).to_have_attribute('data-photo-yaw','0')
  page.locator('[data-photo-panel]').click();expect(page.locator('.cph-panel')).to_have_count(0)
  # Screenshot actual live view, no HD photo readback or saving to album.
  page.wait_for_timeout(500);shot(page,tier+'-harbor-finish.png')
  page.keyboard.press('Escape');expect(cv).to_have_attribute('data-photo-mode','no',timeout=30000)
  assert [cv.get_attribute(k) for k in ['data-player-x','data-player-z','data-travel-distance']]==before
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  result[tier]={'position':before,'faces':cv.get_attribute('data-harbor-details'),'models':[u for u in req if '/models/' in u]};print(tier,result[tier],flush=True);page.close()
 (OUT/'result.json').write_text(json.dumps(result));b.close()
