from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,el):
 el.scroll_into_view_if_needed();c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def evidence(box):
 expect(box.locator('[data-research-independent]')).to_have_text('0/5');expect(box.locator('[data-research-assisted]')).to_have_text('2/5');expect(box.locator('[data-research-failed]')).to_have_text('3/5')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for width,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  def act(l):l.tap() if mobile else l.click()
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');act(page.locator('[data-city-start="map"]'));act(page.locator('[data-city-map-guide="menupilot"]'));lab=page.locator('.order-lab');expect(lab).to_be_visible(timeout=90000);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  shell=lab.locator('[data-menu-recovery-shell]');act(shell.locator('summary').first);r=lab.locator('[data-menu-recovery]');expect(r).to_be_visible();evidence(r.locator('[data-menu-research]'))
  act(r.locator('.mp-recovery-server summary'));key=r.locator('[data-recovery-key]').inner_text();cart=r.locator('[data-recovery-cart]').inner_text()
  for scenario in ['received','not-received']:
   act(r.locator(f'[data-recovery-scenario="{scenario}"]'));expect(r).to_have_attribute('data-recovery-phase','ready');expect(r.locator('[data-recovery-orders]')).to_have_text('0')
   send=r.locator('[data-recovery-action="send"]');retry=r.locator('[data-recovery-action="retry"]');check=r.locator('[data-recovery-action="check"]')
   expect(retry).to_be_disabled();act(send);expect(r).to_have_attribute('data-recovery-phase','offline');expect(r.locator('[data-recovery-response]')).to_have_text('NO_HTTP_RESPONSE');expect(r.locator('[data-recovery-cart]')).to_have_text(cart);expect(r.locator('[data-recovery-orders]')).to_have_text('1' if scenario=='received' else '0');expect(retry).to_be_disabled()
   act(r.locator('[data-recovery-action="reconnect"]'));expect(r).to_have_attribute('data-recovery-phase','unconfirmed');expect(r.locator('[data-recovery-cart]')).to_have_text(cart);expect(retry).to_be_disabled();expect(send).to_be_disabled()
   if width==1280 and scenario=='received':shot(page,'unconfirmed-desktop.png',r.locator('[data-recovery-status]'))
   act(check);expect(r.locator('[data-recovery-checks]')).to_have_text('1')
   if scenario=='not-received':
    expect(r).to_have_attribute('data-recovery-phase','retry-ready');expect(r.locator('[data-recovery-response]')).to_contain_text('404 NOT_FOUND');expect(r.locator('[data-recovery-cart]')).to_have_text(cart);expect(retry).to_be_enabled();act(retry);expect(r.locator('[data-recovery-response]')).to_contain_text('201 CREATED');expect(r.locator('[data-recovery-writes]')).to_have_text('2')
   else:
    expect(r.locator('[data-recovery-response]')).to_contain_text('200 OK');expect(r.locator('[data-recovery-writes]')).to_have_text('1')
   expect(r).to_have_attribute('data-recovery-phase','confirmed');expect(r.locator('[data-recovery-complete]')).to_be_visible();expect(r.locator('[data-recovery-orders]')).to_have_text('1');expect(r.locator('[data-recovery-key]')).to_have_text(key);expect(retry).to_be_disabled();expect(send).to_be_disabled()
   assert lab.get_attribute('data-lab-complete')=='no';assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
   if scenario=='not-received':shot(page,f'recovered-{width}.png',r.locator('[data-recovery-complete]'))
  act(r.locator('[data-recovery-reset]'));expect(r).to_have_attribute('data-recovery-phase','ready');expect(r.locator('[data-recovery-cart]')).to_have_text(cart);expect(r.locator('[data-recovery-orders]')).to_have_text('0')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  assert r.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
  assert not errors,errors;assert not any('/demo/orders' in u or '/api/' in u or '/models/' in u for u in requests),requests
  report[str(width)]={'lang':lang,'scenarios':2,'oneOrder':True,'noRealRequests':True,'noReward':True};print(width,report[str(width)],flush=True);page.close()
 for lang in ['ar','en']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1)
  page.goto(BASE+('/ar/work/menupilot/' if lang=='ar' else '/work/menupilot/'),wait_until='domcontentloaded')
  e=page.locator('[data-menu-research]');expect(e).to_be_visible();evidence(e);assert page.locator('a[href="https://taqat.academy/showcase/cmqqm72sv0001js04n8mkyqbz"]').count()==1
  expect(e).to_contain_text('لم يُعَد اختبار' if lang=='ar' else 'was not retested');assert page.locator('a[href*="20235288"]').count()==0
  shot(page,f'case-research-{lang}.png',e);page.close()
 report['caseStudy']={'bothLanguages':True,'aggregateOnly':True,'verifiedPublicAttributionLink':True};print(report['caseStudy'],flush=True)
 # In-world direct E route also exposes the same optional exercise.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('.city-destination:has([data-city-guide="menupilot"]) > button:first-child').click();page.wait_for_function("()=>document.querySelector('.city-action')?.textContent.includes('مختبر الطلبات')",timeout=60000);stage.focus();page.keyboard.press('e');expect(page.locator('.order-lab')).to_be_visible(timeout=60000);page.locator('[data-menu-recovery-shell] summary').first.click();expect(page.locator('[data-menu-recovery]')).to_be_visible();report['worldE']=True;page.close()
 (OUT/'menu-recovery.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));b.close()
