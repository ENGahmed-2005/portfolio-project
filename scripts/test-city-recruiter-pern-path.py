from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
sel={'dashboard':'[data-dashboard-lab]','auth':'.auth-lab','debug':'[data-api-debug-lab]','pern':'[data-pern-lab]','stock':'[data-stock-lab]'}
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for width,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.goto(BASE+('/ar/recruiter/' if lang=='ar' else '/recruiter/'),wait_until='domcontentloaded');tree=page.locator('#skills');expect(tree).to_be_visible();path=tree.locator('[data-pern-layer]');expect(path).to_have_count(3);path.first.scroll_into_view_if_needed();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(page,f'pern-path-{width}.png');before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  for example,selector in sel.items():
   trigger=tree.locator(f'[data-example="{example}"]');expect(trigger).to_have_count(1);trigger.click();dlg=page.locator('dialog[aria-labelledby="example-title"]');expect(dlg).to_be_visible();expect(dlg.locator(f'[data-pern-tab="{example}"]')).to_have_attribute('aria-pressed','true',timeout=30000);lab=dlg.locator(selector);expect(lab).to_be_visible(timeout=30000);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
   if example=='dashboard':
    start=lab.locator('[data-dashboard-kpi="count"]').inner_text();lab.locator('[data-dashboard-period]').select_option('last3');assert lab.locator('[data-dashboard-kpi="count"]').inner_text()!=start;shot(page,f'pern-dashboard-{width}.png')
   elif example=='auth':
    lab.locator('[data-auth-send]').click();expect(lab.locator('[data-auth-status]')).to_have_text('401')
   elif example=='stock':
    lab.locator('[data-stock-mode-choice="atomic"]').click();lab.locator('[data-stock-read="A"]').click();lab.locator('[data-stock-read="B"]').click();lab.locator('[data-stock-reserve="A"]').click();lab.locator('[data-stock-reserve="B"]').click();expect(lab.locator('[data-stock-status="A"]')).to_have_text('200 OK');expect(lab.locator('[data-stock-status="B"]')).to_have_text('409 OUT_OF_STOCK');shot(page,f'pern-stock-{width}.png')
   dlg.get_by_role('button',name=('إغلاق ×' if lang=='ar' else 'Close ×'),exact=True).click();expect(dlg).to_have_count(0);assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  if width==1280:
   for ex in ['rest','rtl','react']:
    tree.locator(f'[data-example="{ex}"]').click();dlg=page.locator('dialog[aria-labelledby="example-title"]');expect(dlg).to_be_visible();expect(dlg.locator('section').first).to_be_visible(timeout=30000);dlg.get_by_role('button',name='إغلاق ×',exact=True).click();expect(dlg).to_have_count(0)
  assert not any('/models/' in u or '/api/' in u for u in requests);assert not errors,errors;page.close();print(width,lang,'all five PERN tabs direct, actual dashboard/auth/stock interactions, no game progress/API/models',flush=True)
 # Actual targeted request failure of the optional auth-lab chunk. The main
 # portfolio must remain available; close/reload then explicitly reopen.
 chunks=[f.name for f in Path('.next/static/chunks').rglob('*.js') if 'Connect a frontend to authentication' in f.read_text(errors='replace')];assert len(chunks)==1,chunks;chunk=chunks[0]
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');failed=[]
 def intercept(route):
  failed.append(route.request.url)
  if len(failed)==1:route.abort('failed')
  else:route.continue_()
 page.route('**/'+chunk,intercept);page.goto(BASE+'/ar/recruiter/',wait_until='domcontentloaded');tree=page.locator('#skills');expect(tree.locator('[data-pern-layer]')).to_have_count(3);assert failed==[];tree.locator('[data-example="auth"]').click();dlg=page.locator('dialog[aria-labelledby="example-title"]');expect(dlg.locator('[data-city-offline-lab="failed"]')).to_be_visible(timeout=30000);expect(dlg.locator('[data-city-offline-lab="failed"]')).to_contain_text('يمكنك إغلاق المثال');shot(page,'pern-recruiter-failure.png');dlg.get_by_role('button',name='إغلاق ×',exact=True).click();expect(dlg).to_have_count(0);expect(tree.locator('[data-pern-layer]')).to_have_count(3);page.reload(wait_until='domcontentloaded');tree.locator('[data-example="auth"]').click();expect(dlg.locator('.auth-lab')).to_be_visible(timeout=30000);assert len(failed)==2;dlg.get_by_role('button',name='إغلاق ×',exact=True).click();b.close();print('Recruiter optional lab chunk interrupted; local error isolated, close and fresh reload succeed.',flush=True)
