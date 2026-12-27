from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image,ImageStat
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=True
FIXTURE=os.environ.get('CITY_ROOM_FIXTURE_FINAL')=='1'
LAYER=os.environ.get('CITY_ROOM_LAYER_FINAL')=='1'
expect.set_options(timeout=120000)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def wait_frame(page,cv,previous):
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=previous,timeout=60000)
 page.wait_for_timeout(350)
def metrics(cv):
 return cv.evaluate('c=>({x:c.dataset.playerX,z:c.dataset.playerZ,heading:c.dataset.playerHeading,drawCalls:+c.dataset.drawCalls,triangles:+c.dataset.triangles,sources:+(c.dataset.interiorFixtureSources||0),power:+(c.dataset.interiorFixturePower||0),layer:c.dataset.roomRenderLayer})')
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 # Furniture/wall only, avoid top UI or toast; physical render, same camera.
 img=Image.open(OUT/name).convert('L');return ImageStat.Stat(img.crop((760,390,1100,700))).mean[0]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results={}
 for tier in os.getenv('CITY_ROOM_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];requests=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE ERROR',e,flush=True)));page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  if LAYER:expect(cv).to_have_attribute('data-room-render-layer','0')
  if tier=='lite':
   page.locator('.city-destination:has([data-city-guide="khotwa"]) > button:first-child').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','7.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','29.00',timeout=90000)
   n=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','khotwa',timeout=90000)
   if FINAL:expect(cv).to_have_attribute('data-interior-contact-count','37');expect(cv).to_have_attribute('data-interior-contact-batches','2')
   wait_frame(page,cv,n);cv.scroll_into_view_if_needed(timeout=90000);shot(page,'lite-khotwa-contact.png')
   if FIXTURE:expect(cv).to_have_attribute('data-interior-fixture-count','3');expect(cv).to_have_attribute('data-interior-fixture-sources','3');expect(cv).to_have_attribute('data-interior-fixture-power','60')
   if LAYER:expect(cv).to_have_attribute('data-room-render-layer','1')
   stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-player-x','7.00');expect(cv).to_have_attribute('data-player-z','29.00')
  page.locator('[data-scenery="harborwalk"]').click();expect(cv).to_have_attribute('data-player-x','-94.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(stage).to_be_focused();page.keyboard.down('d')
  try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
  finally:page.keyboard.up('d')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);before=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"));outside=+float(cv.get_attribute('data-render-exposure'))
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89');expect(cv).to_have_attribute('data-interior-exposure','1.00',timeout=90000)
  if FINAL:expect(cv).to_have_attribute('data-interior-contact-count','21');expect(cv).to_have_attribute('data-interior-contact-batches','2');expect(cv).to_have_attribute('data-interior-contact-light','true')
  # A reduced-motion room intentionally stops drawing when idle. Capture
  # the frame counter before real movement, not after the final idle frame.
  frame=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=150000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);wait_frame(page,cv,frame);lit=shot(page,tier+'-room-on.png');onStats=metrics(cv)
  if FIXTURE:expect(cv).to_have_attribute('data-interior-fixture-sources','3');expect(cv).to_have_attribute('data-interior-fixture-power','60')
  if LAYER:expect(cv).to_have_attribute('data-room-render-layer','1');expect(cv).to_have_attribute('data-facade-contact-visible','0')
  frame=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-interior-light','false');expect(cv).to_have_attribute('data-interior-exposure','0.62',timeout=90000)
  if FINAL:expect(cv).to_have_attribute('data-interior-contact-light','false')
  wait_frame(page,cv,frame);dim=shot(page,tier+'-room-off.png');offStats=metrics(cv)
  if FIXTURE:expect(cv).to_have_attribute('data-interior-fixture-power','5')
  assert dim<lit*.90 and dim>12,(tier,lit,dim)
  frame=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-interior-light','true');expect(cv).to_have_attribute('data-interior-exposure','1.00',timeout=90000)
  if FINAL:expect(cv).to_have_attribute('data-interior-contact-light','true')
  wait_frame(page,cv,frame);relit=shot(page,tier+'-room-restored.png');relitStats=metrics(cv);assert abs(relit-lit)<lit*.08,(tier,lit,relit)
  if FIXTURE:expect(cv).to_have_attribute('data-interior-fixture-power','60')
  assert all(onStats[k]==offStats[k]==relitStats[k] for k in ['x','z','heading'])
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-interior-exposure','',timeout=90000);assert abs(float(cv.get_attribute('data-render-exposure'))-outside)<.002
  assert (cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))==before
  if FINAL:expect(cv).to_have_attribute('data-interior-contact-count','0');expect(cv).to_have_attribute('data-interior-contact-light','')
  if FIXTURE:expect(cv).to_have_attribute('data-interior-fixture-sources','0');expect(cv).to_have_attribute('data-interior-fixture-power','0')
  if LAYER:expect(cv).to_have_attribute('data-room-render-layer','0');expect(cv).to_have_attribute('data-camera-mode','follow');shot(page,tier+'-outside-restored.png')
  if tier=='lite':assert not any('/models/' in u for u in requests),requests
  assert not errors,errors;results[tier]={'on':lit,'off':dim,'restored':relit,'onStats':onStats,'offStats':offStats,'relitStats':relitStats};print(tier,results[tier],flush=True);page.close()
 (OUT/'room-fixtures-results.json').write_text(json.dumps(results));b.close()
