"""Actual code copying/selection for a current fictional PERN request. No API."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name,el):
 el.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");page.wait_for_timeout(300);c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report=[]
 for width,lang,mode in [(1280,'ar','world'),(390,'en','recruiter'),(320,'ar','map')]:
  mob=width<500;root='/ar/' if lang=='ar' else '/';ctx=b.new_context(viewport={'width':width,'height':844 if mob else 900},is_mobile=mob,has_touch=mob,device_scale_factor=1,reduced_motion='reduce')
  if mode=='recruiter':
   # Deliberately deny only clipboard access to verify the real manual selection fallback.
   ctx.add_init_script("Object.defineProperty(navigator.clipboard,'writeText',{value:()=>Promise.reject(new DOMException('Denied','NotAllowedError'))})")
  else:ctx.grant_permissions(['clipboard-read','clipboard-write'],origin=BASE)
  page=ctx.new_page();req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  def act(l):l.tap() if mob else l.click()
  page.goto(BASE+root+('recruiter/' if mode=='recruiter' else ''),wait_until='domcontentloaded')
  if mode=='world':
   act(page.locator('[data-city-start="lite"]'));stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
   page.locator('.city-destination:has([data-city-guide="skills"]) > button:first-child').click();expect(cv).to_have_attribute('data-player-x','49.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','skills',timeout=90000)
   stage.focus();page.keyboard.down('w')
   try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=60000)
   finally:page.keyboard.up('w')
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);stage.focus();page.keyboard.press('e')
  elif mode=='map':
   act(page.locator('[data-city-start="map"]'));act(page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').first)
  else:act(page.locator('#skills [data-example="pern"]'))
  if mode!='recruiter':expect(page.locator('.auth-lab')).to_be_visible(timeout=90000);act(page.locator('[data-pern-tab="pern"]'))
  lab=page.locator('[data-pern-lab]');expect(lab).to_be_visible(timeout=90000);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  hist=lab.locator('[data-pern-history]');act(hist.locator('summary'));expect(lab.locator('[data-pern-history-empty]')).to_be_visible()
  snippets=lab.locator('[data-pern-snippets]');act(snippets.locator('summary'));code=snippets.locator('[data-pern-snippet-code]');expect(code).to_be_visible();assert code.input_value().startswith('// Example only')
  # Live form updates the text, copy does NOT run simulation.
  lab.locator('[data-pern-method]').select_option('POST');act(lab.get_by_role('button',name='املأ بيانات وهمية' if lang=='ar' else 'Fill sample values'));expect(code).to_have_value(__import__('re').compile('Demo flash drive'))
  lab.locator('[data-pern-field="name"]').fill("Demo O'Brien")
  for form in ['fetch','axios','curl']:
   act(snippets.locator('[data-pern-snippet-format="'+form+'"]'));expect(snippets.locator('[data-pern-snippet-format="'+form+'"]')).to_have_attribute('aria-pressed','true');value=code.input_value();assert 'https://your-api.example' in value and 'POST' in value and 'Demo' in value
   act(snippets.locator('[data-pern-snippet-copy]'))
   if mode=='recruiter':
    expect(snippets.locator('[data-pern-snippet-status]')).to_contain_text('selected');assert code.evaluate('e=>e.selectionStart===0&&e.selectionEnd===e.value.length')
   else:
    expect(snippets.locator('[data-pern-snippet-status]')).to_contain_text('نُسخ');assert page.evaluate('navigator.clipboard.readText()')==value
  expect(lab).to_have_attribute('data-pern-phase','0');expect(hist.locator('[data-pern-history-entry]')).to_have_count(0);expect(lab.locator('[data-pern-status]')).to_have_count(0)
  act(snippets.locator('[data-pern-snippet-format="axios"]'));act(snippets.locator('[data-pern-snippet-copy]'));expect(snippets.locator('[data-pern-snippet-status]')).to_contain_text('selected' if mode=='recruiter' else 'نُسخ');code.evaluate('e=>{e.scrollTop=0;e.scrollLeft=0}');assert code.evaluate('e=>e.scrollWidth<=e.clientWidth+2');shot(page,f'{mode}-{width}-axios.png',snippets)
  lab.locator('[data-pern-method]').select_option('DELETE');lab.locator('[data-pern-resource]').select_option('item')
  assert 'DELETE' in code.input_value() and 'data":' not in code.input_value()
  act(lab.locator('[data-pern-reset]'));expect(snippets).not_to_have_attribute('open','');act(snippets.locator('summary'));expect(snippets.locator('[data-pern-snippet-format=fetch]')).to_have_attribute('aria-pressed','true');assert 'GET' in code.input_value();expect(snippets.locator('[data-pern-snippet-status]')).to_have_text('')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before and not err,err
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert snippets.evaluate('e=>e.scrollWidth<=e.clientWidth+2')
  assert not any('/api/' in u or '/models/' in u or not u.startswith(BASE) for u in req),req
  report.append(dict(mode=mode,width=width,format=['fetch','axios','curl'],clipboard=mode!='recruiter',manualFallback=mode=='recruiter',unchanged=True));print(report[-1],flush=True);ctx.close()
 b.close();(OUT/'snippet-results.json').write_text(json.dumps(report,indent=2))
