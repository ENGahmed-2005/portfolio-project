from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,el):
 el.scroll_into_view_if_needed();c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for mobile in [False,True]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  def act(loc):loc.tap() if mobile else loc.click()
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');act(page.locator('[data-city-start="map"]'));act(page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').first)
  expect(page.locator('.auth-lab')).to_be_visible(timeout=90000);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  act(page.locator('[data-pern-tab="pern"]'));lab=page.locator('[data-pern-lab]');expect(lab).to_be_visible()
  def send(status,phase):
   act(lab.locator('[data-pern-send]'));expect(lab.locator('[data-pern-status]')).to_have_attribute('data-pern-status',str(status));expect(lab).to_have_attribute('data-pern-phase',str(phase))
  send(200,1);lab.locator('[data-pern-method]').select_option('POST');send(400,1)
  act(lab.get_by_role('button',name='املأ بيانات وهمية'));send(201,2)
  expect(lab.locator('[data-pern-status] pre').first).to_contain_text('Demo flash drive')
  shot(page,('mobile' if mobile else 'desktop')+'-crud-created.png',lab.locator('[data-pern-status]'))
  send(409,2);act(lab.locator('[data-pern-select="4"]'));lab.locator('[data-pern-method]').select_option('PATCH');lab.locator('[data-pern-field="stock"]').fill('9');send(200,3)
  # Tabs retain both local exercise states, switching never completes a mission.
  act(page.locator('[data-pern-tab="auth"]'));expect(page.locator('.auth-lab')).to_be_visible();act(page.locator('[data-pern-tab="pern"]'));expect(lab).to_have_attribute('data-pern-phase','3')
  lab.locator('[data-pern-method]').select_option('DELETE');send(204,4);lab.locator('[data-pern-method]').select_option('GET');send(404,5);expect(lab.locator('.pern-complete')).to_be_visible()
  shot(page,('mobile' if mobile else 'desktop')+'-crud-done.png',lab.locator('.pern-complete'))
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not any('/api/' in u or '/models/' in u for u in req),req;assert not errors,errors
  print('mobile' if mobile else 'desktop','actual local CRUD, validation, duplicate, edit, delete and verify, tab state/no XP/no external API',flush=True);page.close()
 b.close()
