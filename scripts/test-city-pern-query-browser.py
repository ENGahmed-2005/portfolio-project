from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for mobile in [False,True]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  def act(loc):loc.tap() if mobile else loc.click()
  act(page.locator('[data-city-start="map"]'));act(page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').first);expect(page.locator('.auth-lab')).to_be_visible(timeout=90000);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");act(page.locator('[data-pern-tab="pern"]'));lab=page.locator('[data-pern-lab]');expect(lab).to_be_visible();act(lab.locator('[data-pern-query] summary'))
  def field(key):return lab.locator('[data-pern-query-field="'+key+'"]')
  def send(status):act(lab.locator('[data-pern-send]'));expect(lab.locator('[data-pern-status]')).to_have_attribute('data-pern-status',str(status));return json.loads(lab.locator('[data-pern-status] pre').first.inner_text())
  field('filterCategory').select_option('stationery');field('sort').select_option('priceAsc');field('page').fill('1');field('limit').fill('1');data=send(200);assert data['total']==2 and data['totalPages']==2 and [p['id'] for p in data['products']]==[3];expect(lab.locator('.pern-code pre')).to_contain_text('category=stationery&sort=priceAsc&page=1&limit=1');expect(lab.locator('[data-pern-status] pre').last).to_contain_text('LIMIT $2 OFFSET $3')
  field('page').fill('2');data=send(200);assert [p['id'] for p in data['products']]==[1]
  result=lab.locator('[data-pern-status]');result.scroll_into_view_if_needed();page.wait_for_timeout(300);c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/f'{"mobile" if mobile else "desktop"}-query.png').write_bytes(base64.b64decode(cap['data']));c.detach()
  field('limit').fill('0');assert send(400)['error']=='INVALID_QUERY';act(lab.locator('[data-pern-clear-query]'));field('q').fill('MUG');assert send(200)['products'][0]['id']==2;act(lab.locator('[data-pern-clear-query]'));assert send(200)['total']==3
  assert lab.locator('.pern-table tbody tr').count()==3;assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress;assert not any('/api/' in u or '/models/' in u for u in req);assert not errs,errs;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  print('mobile' if mobile else 'desktop','actual local query URL, sort/search/filter, pagination, validation, no real requests/mutation/XP',flush=True);page.close()
 b.close()
