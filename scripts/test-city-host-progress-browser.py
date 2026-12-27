"""Actual dialogue state derived from a real completed mission, not seeded progress."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1366,900']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def progress(page):return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for w,lang in [(1366,'ar'),(390,'en')]:
  mobile=w<500;page=b.new_page(viewport={'width':w,'height':900 if not mobile else 844},has_touch=mobile,is_mobile=mobile,device_scale_factor=1,reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  def act(l):l.tap() if mobile else l.click()
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');act(page.locator('[data-city-start="map"]'));panel=page.locator('.city-map-panel');expect(panel).to_be_visible()
  dlg=page.locator('.host-chat')
  def open_host(id,status,visited):
   before=progress(page);act(panel.locator(f'[data-host="{id}"]'));expect(dlg).to_be_visible(timeout=30000);card=dlg.locator('[data-host-progress]');expect(card).to_have_attribute('data-host-progress',status);expect(card).to_have_attribute('data-host-visited','yes' if visited else 'no');assert progress(page)==before;return card
  def close_host():
   before=progress(page);act(dlg.locator('[data-host-close]'));expect(dlg).to_have_count(0);assert progress(page)==before
  card=open_host('spark','later',False);expect(card).to_contain_text('المهمة في فصل لاحق' if lang=='ar' else 'Mission in a later chapter')
  # Case-study access remains available in later chapter; visiting is not completion.
  act(dlg.locator('[data-host-guide="menupilot"]'));expect(dlg).to_have_count(0);expect(page.locator('.order-lab')).to_be_visible(timeout=30000)
  page.keyboard.press('Escape');expect(page.locator('.city-detail')).to_have_count(0);assert 'menupilot' in progress(page).get('visited',[]) and 'menupilot' not in progress(page).get('completed',[])
  card=open_host('spark','later',True);expect(dlg.locator('[data-host-next="experience"]')).to_be_visible();shot(page,f'{lang}-later-visited.png');close_host()
  card=open_host('wave','available',False);expect(card).to_contain_text('المهمة متاحة الآن' if lang=='ar' else 'Mission available now')
  shot(page,f'{lang}-available.png')
  act(dlg.locator('[data-host-guide="experience"]'));expect(dlg).to_have_count(0);detail=page.locator('.city-detail');expect(detail).to_be_visible()
  # Complete actual first mission using the real answer button (never seed storage).
  act(detail.get_by_role('button',name='فهم مشكلة المستخدم' if lang=='ar' else "Understand the user's problem",exact=True))
  expect(detail.locator('.city-success')).to_be_visible();page.wait_for_function("()=>JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').completed?.includes('experience')",timeout=10000);assert progress(page).get('completed')==['experience'];expect(detail.locator('.city-panel-head button')).to_be_focused()
  page.keyboard.press('Escape');expect(detail).to_have_count(0)
  card=open_host('wave','completed',True);expect(card).to_contain_text('المهمة مكتملة' if lang=='ar' else 'Mission completed');expect(dlg.locator('[data-host-next="khotwa"]')).to_be_visible();expect(card).to_contain_text('1/9')
  shot(page,f'{lang}-complete-map.png');close_host()
  card=open_host('nabta','available',False);expect(card).to_contain_text('المهمة متاحة الآن' if lang=='ar' else 'Mission available now');close_host()
  assert not any('/models/' in u or '/api/' in u for u in req)
  if not mobile:
   # Transition from Map to actual Lite world with the earned progress preserved.
   snap=progress(page);act(panel.get_by_role('button',name='أغلق الخريطة'));expect(panel).to_have_count(0)
   act(page.locator('[data-city-retry-3d]'));act(page.locator('[data-city-start="lite"]'));stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
   stage.focus();page.keyboard.down('w');page.keyboard.down('d')
   try:expect(page.locator('.host-talk')).to_be_visible(timeout=60000)
   finally:page.keyboard.up('d');page.keyboard.up('w')
   stage.focus();page.keyboard.press('t');expect(dlg).to_be_visible();expect(dlg.locator('[data-host-progress]')).to_have_attribute('data-host-progress','completed');expect(dlg.locator('[data-host-next="khotwa"]')).to_be_visible()
   cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-simulation-paused','true');before=progress(page);shot(page,'ar-world-complete.png');close_host();expect(cv).to_have_attribute('data-simulation-paused','false');assert progress(page)==before and before.get('completed')==snap.get('completed')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not err,err;assert not any('/models/' in u or '/api/' in u for u in req)
  report.append({'width':w,'lang':lang,'laterVisited':True,'available':True,'realCompleted':'experience','next':'khotwa','worldPhysical':not mobile,'noExtraDialogueProgress':True})
  print(report[-1],flush=True);page.close()
 b.close()
(OUT/'host-progress.json').write_text(json.dumps(report,indent=2));print('PASS real mission progress, locked project access, contextual next mission and physical world dialogue',flush=True)
