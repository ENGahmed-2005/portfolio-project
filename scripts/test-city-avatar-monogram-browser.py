from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
expect.set_options(timeout=120000)
def shot(page,name):
 page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for quality in os.environ.get('CITY_BRAND_TIERS','hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=120000)
  cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
  expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd' if quality=='hd' else 'amk-anatomical-balanced',timeout=150000)
  expect(cv).to_have_attribute('data-avatar-embroidery','ready' if quality=='hd' else 'off')
  page.locator('[data-scenery="plaza"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','-94.10')
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");pos=cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
  for yaw,name in [(0,'rear'),(45,'rear-quarter'),(180,'front')]:
   page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes')
   for axis,v in [('distance',4),('height',2),('fov',19),('yaw',yaw)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v))
   expect(cv).to_have_attribute('data-photo-yaw',str(yaw));expect(cv).to_have_attribute('data-photo-confirmed','true')
   page.locator('[data-photo-grid]').click(timeout=120000);page.locator('[data-photo-panel]').click(timeout=120000);shot(page,quality+'-'+name)
   page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no')
  baseline=os.environ.get("CITY_BRAND_BASELINE")
  if baseline:
   from PIL import Image,ImageChops
   for angle in ["rear","rear-quarter","front"]:
    name=quality+"-"+angle+".png"
    a=Image.open(Path(baseline)/name).convert("RGB");bim=Image.open(OUT/name).convert("RGB")
    diff=ImageChops.difference(a,bim).getbbox()
    if quality=="hd" and angle=="front":
     assert diff and diff[0]>=630 and diff[1]>=500 and diff[2]<=735 and diff[3]<=605, (name,diff)
    else:assert diff is None,(name,diff)
  assert cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")==pos and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errors,errors
  if quality=='balanced':
   page.locator('[data-city-quality-toggle="balanced"]').click(timeout=120000)
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   expect(cv).to_have_attribute('data-avatar-embroidery','ready')
  page.locator('[data-city-quality-toggle="hd"]').click(timeout=120000)
  expect(cv).to_have_attribute('data-avatar-model','lite')
  page.locator('[data-city-quality-toggle="lite"]').click(timeout=120000)
  if quality=='hd':page.locator('[data-city-quality-toggle="balanced"]').click(timeout=120000)
  expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd' if quality=='hd' else 'amk-anatomical-balanced',timeout=150000)
  expect(cv).to_have_attribute('data-avatar-embroidery','ready')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errors,errors
  print('PASS real player embroidery and unchanged position/progress',quality,pos,flush=True);page.close()
 b.close()
