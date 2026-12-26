from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,time
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
KEY='amk-city-progress-v2'
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def current(page):return page.evaluate("k=>localStorage.getItem(k)",KEY)
def setfile(loc,data):loc.set_input_files({'name':'synthetic-passport.json','mimeType':'application/json','buffer':data.encode()})
def synthetic():return {'format':'amk-city-passport','version':1,'progress':{'visited':['experience','khotwa'],'completed':['experience'],'collected':['f01'],'destroyed':['c01'],'courierCompleted':False}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for w,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  m=w<500;page=b.new_page(viewport={'width':w,'height':900 if not m else 844},is_mobile=m,has_touch=m,reduced_motion='reduce',accept_downloads=True);req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)));page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="map"]').click();expect(page.locator('.city-map-panel')).to_be_visible();toggle=page.locator('[data-city-passport-toggle]');toggle.click();panel=page.locator('.city-passport-backup');expect(panel).to_be_visible(timeout=30000)
  with page.expect_download() as dl:panel.locator('[data-city-passport-export]').click()
  f=dl.value;assert f.suggested_filename=='amk-city-passport.json';saved=json.loads(Path(f.path()).read_text());assert saved['version']==1 and saved['format']=='amk-city-passport';assert set(saved['progress'])=={'visited','completed','collected','destroyed','courierCompleted'};before=current(page)
  loc=panel.locator('[data-city-passport-input]');status=panel.locator('[data-city-passport-status]');preview=panel.locator('[data-city-passport-preview]');setfile(loc,'{');expect(status).to_have_attribute('data-city-passport-status','invalid');assert current(page)==before;setfile(loc,'x'*16385);expect(status).to_have_attribute('data-city-passport-status','too-large');assert current(page)==before
  gap=synthetic();gap['progress']['completed']=['menupilot'];setfile(loc,json.dumps(gap));expect(status).to_have_attribute('data-city-passport-status','invalid');assert current(page)==before
  data=json.dumps(synthetic());setfile(loc,data);expect(preview).to_be_visible();expect(preview.locator('[data-city-passport-count="xp"]')).to_have_text('0 → 205');assert current(page)==before;preview.locator('[data-city-passport-cancel]').click();expect(preview).to_have_count(0);assert current(page)==before
  setfile(loc,data);expect(preview).to_be_visible();preview.scroll_into_view_if_needed();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(page,f'passport-preview-{w}.png');preview.locator('[data-city-passport-merge]').click();expect(status).to_have_attribute('data-city-passport-status','merged');after=json.loads(current(page));assert after['visited']==['experience','khotwa'] and after['completed']==['experience'] and after['collected']==['f01'] and after['destroyed']==['c01'] and after['garagePaint']=='crimson';setfile(loc,data);expect(preview.locator('[data-city-passport-count="xp"]')).to_have_text('205 → 205');preview.locator('[data-city-passport-merge]').click();expect(status).to_have_attribute('data-city-passport-status','unchanged');assert json.loads(current(page))==after
  with page.expect_download() as dl:panel.locator('[data-city-passport-export]').click()
  final=json.loads(Path(dl.value.path()).read_text());assert final['progress']=={k:after[k] for k in final['progress']};assert not any('/api/' in r or '/models/' in r for r in req);assert not err,err;page.reload(wait_until='domcontentloaded');assert json.loads(current(page))==after
  if not m:
   page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);toggle.click();expect(panel).to_be_visible();expect(panel.locator('[data-city-passport-input]')).to_have_count(0);expect(panel.locator('[data-city-passport-export]')).to_be_enabled();cv=page.locator('canvas[data-city-canvas]');expect(cv).to_be_visible();assert json.loads(current(page))==after
  page.close();print(w,lang,'actual file export, invalid/size/gap/cancel unchanged, explicit union, duplicate no-op and reload',flush=True)
 b.close()
