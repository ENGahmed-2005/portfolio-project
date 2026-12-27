"""Actual skills desk + recruiter/Map local CRUD history. No network requests to an API."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1280,900']
def shot(page,name,el):
 el.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");page.wait_for_timeout(300);c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for width,lang,mode in [(1280,'ar','world'),(390,'en','recruiter'),(320,'ar','map')]:
  mob=width<500;root='/ar/' if lang=='ar' else '/';page=b.new_page(viewport={'width':width,'height':844 if mob else 900},is_mobile=mob,has_touch=mob,device_scale_factor=1,reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  def act(l):l.tap() if mob else l.click()
  page.goto(BASE+root+('recruiter/' if mode=='recruiter' else ''),wait_until='domcontentloaded')
  if mode=='world':
   act(page.locator('[data-city-start="lite"]'));stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
   page.locator('.city-destination:has([data-city-guide="skills"]) > button:first-child').click();expect(cv).to_have_attribute('data-player-x','49.00')
   stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','skills')
   stage.focus();page.keyboard.down('w')
   try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=60000)
   finally:page.keyboard.up('w')
   expect(cv).to_have_attribute('data-player-speed','0.000');page.locator('[data-city-fullscreen-toggle]').click();expect(page.locator('.city-experience')).not_to_have_attribute('data-city-fullscreen-mode','none');stage.focus();page.keyboard.press('e')
  elif mode=='map':
   act(page.locator('[data-city-start="map"]'));act(page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').first)
  else:
   act(page.locator('#skills [data-example="pern"]'))
  lab=page.locator('[data-pern-lab]')
  if mode!='recruiter':expect(page.locator('.auth-lab')).to_be_visible(timeout=90000);act(page.locator('[data-pern-tab="pern"]'))
  expect(lab).to_be_visible(timeout=90000);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  hist=lab.locator('[data-pern-history]');act(hist.locator('summary'));expect(lab.locator('[data-pern-history-empty]')).to_be_visible()
  def send(status,phase,seq,n):
   act(lab.locator('[data-pern-send]'));expect(lab.locator('[data-pern-status]')).to_have_attribute('data-pern-status',str(status));expect(lab).to_have_attribute('data-pern-phase',str(phase));expect(hist.locator('[data-pern-history-entry]')).to_have_count(n);expect(hist.locator('[data-pern-history-entry]').first).to_have_attribute('data-pern-history-entry',str(seq));expect(hist.locator('[data-pern-history-entry]').first).to_contain_text('HTTP '+str(status))
  send(200,1,1,1);lab.locator('[data-pern-method]').select_option('POST');send(400,1,2,2)
  act(lab.get_by_role('button',name='املأ بيانات وهمية' if lang=='ar' else 'Fill sample values'));send(201,2,3,3);send(409,2,4,4)
  act(lab.locator('[data-pern-select="4"]'));lab.locator('[data-pern-method]').select_option('PATCH');lab.locator('[data-pern-field="stock"]').fill('9');send(200,3,5,5)
  # History is retained while switching the deferred lab's tabs.
  act(page.locator('[data-pern-tab="auth"]'));expect(page.locator('.auth-lab')).to_be_visible();act(page.locator('[data-pern-tab="pern"]'));expect(hist.locator('[data-pern-history-entry]')).to_have_count(5)
  lab.locator('[data-pern-method]').select_option('DELETE');send(204,4,6,6);lab.locator('[data-pern-method]').select_option('GET');send(404,5,7,7)
  rows=lab.locator('.pern-table tbody').inner_text();latest=lab.locator('[data-pern-status]').inner_text()
  expect(hist.locator('[data-pern-history-entry="3"]')).to_contain_text('3 → 4')
  act(hist.locator('[data-pern-history-entry="3"]'));expect(hist.locator('[data-pern-history-entry="3"]')).to_have_attribute('aria-pressed','true')
  review=hist.locator('[data-pern-history-inspection="3"]');expect(review).to_be_visible();body=json.loads(review.locator('[data-pern-history-response]').inner_text());assert body['product']['stock']==6
  expect(review.locator('[data-pern-history-sql]')).to_contain_text('INSERT INTO products')
  assert rows==lab.locator('.pern-table tbody').inner_text() and latest==lab.locator('[data-pern-status]').inner_text()
  shot(page,f'{mode}-{width}-history.png',hist.locator('summary'));shot(page,f'{mode}-{width}-review.png',review)
  act(hist.locator('[data-pern-history-entry="6"]'));expect(hist.locator('[data-pern-history-response]')).to_have_text('(no response body)')
  act(hist.locator('[data-pern-history-entry="6"]'));expect(hist.locator('[data-pern-history-inspection]')).to_have_count(0)
  send(404,5,8,8);send(404,5,9,8);expect(hist.locator('[data-pern-history-entry="1"]')).to_have_count(0);expect(hist.locator('[data-pern-history-entry]').last).to_have_attribute('data-pern-history-entry','2')
  assert rows==lab.locator('.pern-table tbody').inner_text()
  # Read-only history keeps all state, never awards XP, and is bounded/resettable.
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
  assert hist.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  act(lab.locator('[data-pern-reset]'));expect(lab).to_have_attribute('data-pern-phase','0');expect(hist.locator('[data-pern-history-empty]')).to_be_visible();expect(hist.locator('[data-pern-history-entry]')).to_have_count(0)
  assert not err,err;assert not any('/api/' in u or '/models/' in u or not u.startswith(BASE) for u in req),req
  report.append({'width':width,'lang':lang,'entry':mode,'statuses':[200,400,201,409,200,204,404,404,404],'immutable201Stock':6,'afterLimit':8,'reset':True,'noProgressOrAPI':True})
  print(report[-1],flush=True);page.close()
 b.close()
(OUT/'pern-history.json').write_text(json.dumps(report,indent=2));print('PASS actual entry, local histories, exact past response, read-only selection, cap, reset, no API or game progression',flush=True)
