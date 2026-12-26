from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 d=page.context.new_cdp_session(page);cap=d.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(cap['data']));d.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,lang in [(1280,'ar'),(390,'en')]:
  page=b.new_page(viewport={'width':width,'height':900 if width>500 else 844},device_scale_factor=1,is_mobile=width<500,has_touch=width<500,reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(base+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded')
  page.locator('[data-city-start="map"]').click(timeout=90000);page.locator('[data-city-map-guide="skills"]').click(timeout=90000);expect(page.locator('.auth-lab')).to_be_visible(timeout=30000)
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-pern-tab="stock"]').click();lab=page.locator('[data-stock-lab]');expect(lab).to_be_visible()
  for mode,stock,outcome in [('naive','-1','oversold'),('atomic','0','safe')]:
   lab.locator('[data-stock-mode-choice="'+mode+'"]').click();expect(lab.locator('[data-stock-count]')).to_have_text('1');expect(lab.locator('[data-stock-reserve="A"]')).to_be_disabled()
   lab.locator('[data-stock-read="A"]').click();lab.locator('[data-stock-read="B"]').click()
   expect(lab.locator('[data-stock-readout="B"]')).to_have_text('1')
   lab.locator('[data-stock-reserve="A"]').click();expect(lab.locator('[data-stock-status="A"]')).to_have_text('200 OK');expect(lab.locator('[data-stock-count]')).to_have_text('0')
   lab.locator('[data-stock-reserve="B"]').click();expect(lab.locator('[data-stock-count]')).to_have_text(stock);expect(lab.locator('[data-stock-outcome]')).to_have_attribute('data-stock-outcome',outcome);expect(lab.locator('[data-stock-status="B"]')).to_have_text('409 OUT_OF_STOCK' if mode=='atomic' else '200 OK')
   assert '\nParameters: [1]' in lab.locator('pre').text_content();lab.locator('[data-stock-outcome]').scroll_into_view_if_needed();shot(page,f'{lang}-{mode}.png')
   lab.locator('[data-stock-reset]').click()
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  assert not errors,errors;assert not any('/api/' in u or '/auth/' in u or '/models/' in u for u in req),req
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  print(width,lang,'actual stock race and atomic condition, no real API or progress changes',flush=True);page.close()
 b.close()
