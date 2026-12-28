"""Actual local AuraSpace practice UI in Map, mobile and Lite with no story points."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from urllib.parse import urlparse
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name,element=None):
 if element:element.scroll_into_view_if_needed()
 page.wait_for_timeout(180);c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def setup(b,w=1280,lang='ar',world=False):
 mobile=w<500;page=b.new_page(viewport={'width':w,'height':844 if mobile else 900},screen={'width':w,'height':844 if mobile else 900},device_scale_factor=1,reduced_motion='reduce',is_mobile=mobile,has_touch=mobile)
 req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 def act(l):l.tap(timeout=90000) if mobile else l.click(timeout=90000)
 page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded')
 act(page.locator('[data-city-start="'+('lite' if world else 'map')+'"]'));stage=page.locator('.city-stage')
 if world:
  expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);act(page.locator('.city-mini'))
 panel=page.locator('.city-map-panel');expect(panel).to_be_visible(timeout=90000)
 return page,stage,panel,req,err,act
def noextra(req,err):
 assert not err,err
 assert not any('/models/' in u or '/api/' in u for u in req),req
 assert all(urlparse(u).netloc==urlparse(BASE).netloc for u in req if u.startswith('http')),req
def open_lab(panel,page,act):
 act(panel.locator('[data-city-try-lab="auraspace"]'));dialog=page.locator('[data-prof-lab-dialog]');expect(dialog).to_be_visible();lab=dialog.locator('[data-aura-lab]');expect(lab).to_be_visible(timeout=30000);return dialog,lab
def results(lab,*ids):
 expect(lab.locator('[data-aura-results]')).to_have_attribute('data-aura-results',str(len(ids)))
 assert lab.locator('[data-aura-place]').evaluate_all("els=>els.map(e=>e.dataset.auraPlace)")==list(ids)
def close(dialog,act):
 act(dialog.locator('.city-panel-head button'));expect(dialog).not_to_be_visible()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for w,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  page,stage,panel,req,err,act=setup(b,w,lang);saved=progress(page)
  search=panel.locator('[data-prof-search]');search.fill('أُورا سبيس' if lang=='ar' else 'AuraSpace')
  expect(panel.locator('[data-prof-results]')).to_have_attribute('data-prof-results','1')
  assert panel.locator('[data-city-map-guide]').count()==0 and page.locator('canvas[data-city-canvas]').count()==0
  dialog,lab=open_lab(panel,page,act);expect(lab).to_have_attribute('dir','rtl' if lang=='ar' else 'ltr');expect(dialog).to_have_attribute('dir','rtl' if lang=='ar' else 'ltr')
  results(lab,'olive','dunes','gallery','reading','courtyard','promenade')
  expect(lab).to_contain_text('وهمية' if lang=='ar' else 'fictional');shot(page,f'{lang}-{w}-initial.png',lab.locator('.aura-editorial'))
  lab.locator('[data-aura-category]').select_option('nature');lab.locator('[data-aura-mood]').select_option('calm');lab.locator('[data-aura-short]').check();lab.locator('[data-aura-sort]').select_option('duration')
  results(lab,'olive','promenade');expect(lab.locator('[data-aura-goal]')).to_have_attribute('data-aura-goal','no')
  act(lab.locator('[data-aura-detail="olive"]'));expect(lab.locator('[data-aura-selected="olive"]')).to_be_visible();expect(lab.locator('.aura-detail h4')).to_be_focused();assert dialog.locator('.city-panel-head button').evaluate("e=>{const r=e.getBoundingClientRect(),d=e.closest('dialog').getBoundingClientRect();return r.top>=d.top&&r.bottom<=Math.min(innerHeight,d.bottom)&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}")
  act(lab.locator('[data-aura-detail-favorite]'));expect(lab.locator('[data-aura-favorite="olive"]')).to_have_attribute('aria-pressed','true');expect(lab.locator('[data-aura-goal]')).to_have_attribute('data-aura-goal','yes')
  shot(page,f'{lang}-{w}-detail.png',lab.locator('.aura-detail'));act(lab.locator('[data-aura-detail-close]'));expect(lab.locator('[data-aura-detail="olive"]')).to_be_focused();shot(page,f'{lang}-{w}-filtered.png',lab.locator('.aura-task'))
  act(lab.locator('[data-aura-saved-only]'));results(lab,'olive')
  lab.locator('[data-aura-search]').fill('not-an-existing-place');results(lab);expect(lab.locator('.aura-empty')).to_be_visible();expect(lab.locator('[data-aura-selected]')).to_have_count(0)
  shot(page,f'{lang}-{w}-empty.png',lab.locator('.aura-empty'))
  act(lab.locator('[data-aura-clear]'));results(lab,'olive','dunes','gallery','reading','courtyard','promenade')
  lab.locator('[data-aura-search]').fill('الزَّيتون' if lang=='ar' else 'Olive Terrace');results(lab,'olive');expect(lab.locator('[data-aura-favorite="olive"]')).to_have_attribute('aria-pressed','true')
  act(lab.locator('[data-aura-favorite="olive"]'));expect(lab.locator('[data-aura-goal]')).to_have_attribute('data-aura-goal','no')
  assert all(loc.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2') for loc in [dialog,lab]) and page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  close(dialog,act);assert progress(page)==saved
  # Direct lab local-only session state resets; no awarded or persisted points.
  dialog,lab=open_lab(panel,page,act);results(lab,'olive','dunes','gallery','reading','courtyard','promenade');expect(lab.locator('[data-aura-favorite="olive"]')).to_have_attribute('aria-pressed','false')
  close(dialog,act);page.context.set_offline(True);page.wait_for_function('()=>!navigator.onLine')
  dialog,lab=open_lab(panel,page,act);lab.locator('[data-aura-category]').select_option('culture');results(lab,'gallery','reading')
  close(dialog,act);assert progress(page)==saved;noextra(req,err)
  report.append({'width':w,'lang':lang,'filter':True,'goal':True,'empty':True,'reset':True,'cachedOffline':True,'unchangedProgress':True});print(report[-1],flush=True);page.close()
 # First download is not required for using Map; cold offline shows the real
 # fallback and opens after reconnect without loading the 3D world.
 page,stage,panel,req,err,act=setup(b);saved=progress(page);page.context.set_offline(True);page.wait_for_function('()=>!navigator.onLine')
 act(panel.locator('[data-city-try-lab="auraspace"]'));dialog=page.locator('[data-prof-lab-dialog]');expect(dialog.locator('[data-city-offline-lab="offline"]')).to_be_visible();expect(dialog.locator('[data-aura-lab]')).to_have_count(0)
 shot(page,'cold-offline.png',dialog);page.context.set_offline(False);page.wait_for_function('()=>navigator.onLine')
 expect(dialog.locator('[data-aura-lab]')).to_be_visible(timeout=30000);close(dialog,act);assert progress(page)==saved;noextra(req,err);page.close()
 # Actual Lite map panel opens the same direct practice while pausing the world.
 page,stage,panel,req,err,act=setup(b,world=True);cv=stage.locator('canvas[data-city-canvas]');saved=progress(page);pos=[cv.get_attribute(k) for k in ['data-player-x','data-player-z']]
 dialog,lab=open_lab(panel,page,act);expect(cv).to_have_attribute('data-simulation-paused','true');lab.locator('[data-aura-category]').select_option('nature');lab.locator('[data-aura-mood]').select_option('calm');results(lab,'olive','promenade')
 act(lab.locator('[data-aura-favorite="promenade"]'));expect(lab.locator('[data-aura-goal]')).to_have_attribute('data-aura-goal','yes')
 shot(page,'lite-practice.png',lab.locator('.aura-task'));close(dialog,act);expect(cv).to_have_attribute('data-simulation-paused','false');assert [cv.get_attribute(k) for k in ['data-player-x','data-player-z']]==pos and progress(page)==saved
 noextra(req,err);b.close()
(OUT/'aura-results.json').write_text(json.dumps({'layouts':report,'coldOfflineRecovery':True,'liteWorldPaused':True,'noApiModelOrXp':True},indent=2));print('PASS real AuraSpace direct practice, local filtering/favorite, mobile, offline and Lite pause with unchanged progress.',flush=True)
