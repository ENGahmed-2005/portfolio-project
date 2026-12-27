from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):return cv.evaluate("c=>{let d=c.dataset;return {x:d.playerX,z:d.playerZ,travel:d.travelDistance,epoch:d.travelEpoch}}")
def waitmove(page,old):page.wait_for_function("v=>+document.querySelector('canvas[data-city-canvas]').dataset.travelDistance>+v+.5",arg=old['travel'],timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for width,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  m=width<500;page=b.new_page(viewport={'width':width,'height':900 if not m else 844},is_mobile=m,has_touch=m,device_scale_factor=1,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  toggle=page.locator('[data-city-pause-toggle]');expect(toggle).to_be_enabled();dialog=page.locator('[data-city-pause-open]')
  if not m:
   stage.focus();a=state(cv);page.keyboard.down('w')
   try:waitmove(page,a);page.keyboard.press('h')
   finally:page.keyboard.up('w')
  else:toggle.tap()
  expect(dialog).to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','true');expect(dialog.locator('[data-city-pause-resume]')).to_be_focused()
  paused=state(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");page.keyboard.down('w');page.wait_for_timeout(700);page.keyboard.up('w');assert paused==state(cv),(paused,state(cv));assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  rect=dialog.bounding_box();assert rect['width']<=width and rect['x']>=0 and rect['y']>=0;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(page,f'pause-{width}.png')
  if m:dialog.locator('[data-city-pause-resume]').tap()
  else:page.keyboard.press('Escape')
  expect(dialog).not_to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','false');expect(stage).to_be_focused();assert paused==state(cv),(paused,state(cv))
  if not m:
   page.keyboard.down('w')
   try:waitmove(page,paused)
   finally:page.keyboard.up('w')
   toggle.click();expect(dialog).to_be_visible();dialog.locator('[data-city-pause-resume]').click();expect(dialog).not_to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','false')
  if not m:
   full=page.locator('[data-city-fullscreen-toggle]');full.click();expect(full).to_have_attribute('aria-pressed','true');toggle.click();expect(dialog).to_be_visible();dialog.locator('[data-city-pause-resume]').click();expect(dialog).not_to_be_visible();full.click();expect(full).to_have_attribute('aria-pressed','false')
   photo=page.locator('[data-city-photo-toggle]');photo.click();expect(toggle).to_be_disabled();page.keyboard.press('Escape');expect(toggle).to_be_enabled()
  page.locator('.city-mini').click() if not m else page.locator('.city-mini').tap();expect(page.locator('.city-map-panel')).to_be_visible();expect(toggle).to_be_disabled();page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();expect(toggle).to_be_enabled()
  if not m:
   page.locator('[data-arena-relaxed]').click();expect(page.locator('.city-arena-hud')).to_be_visible();expect(toggle).to_be_disabled()
  assert not errs,errs;assert not any('/api/' in u or '/models/' in u for u in req),req
  report[str(width)]={'language':lang,'pausedPositionHeld':True,'resumed':True,'mapGate':True,'noProgressWhilePaused':True};print(width,report[str(width)],flush=True);page.close()
 (OUT/'pause.json').write_text(json.dumps(report,indent=2));b.close()
