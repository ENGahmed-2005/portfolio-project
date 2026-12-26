from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
CATS={
 'first':['هلال','هندسة','هاتف','هدية','هواء','هروب','همس','هرم'],
 'middle':['سهم','فهم','مهندس','مهنة','زهر','شهد','نهضة','جهد'],
 'endConnected':['وجه','فقيه','نبيه','وجيه','شبيه','تنبيه','سفيه','نزيه'],
 'endSeparate':['مياه','شفاه','اتجاه','رفاه','أفواه','أشباه','منتهاه','ذكراه']
}
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 for width,height,lang in [(390,844,'ar'),(1366,900,'en')]:
  page=b.new_page(viewport={'width':width,'height':height},device_scale_factor=1,has_touch=width<500,is_mobile=width<500,reduced_motion='reduce')
  req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="map"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','map')
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-city-try-haa]').click();dlg=page.locator('[data-prof-lab-dialog]');lab=dlg.locator('.haa-lab');expect(lab).to_be_visible(timeout=30000);expect(lab).to_have_attribute('data-haa-phase','setup')
  expect(lab.locator('a[href="https://engahmed-2005.github.io/gamePlay/"]')).to_be_visible();shot(page,f'{lang}-setup.png')
  lab.locator('[data-haa-start]').click()
  seen=set()
  for i in range(4):
   expect(lab).to_have_attribute('data-haa-phase','question');word=lab.locator('[data-haa-word]').inner_text();assert word not in seen;seen.add(word)
   cat=next(k for k,ws in CATS.items() if word in ws);choice=cat if i else next(k for k in CATS if k!=cat)
   lab.locator(f'[data-haa-choice="{choice}"]').click();expect(lab).to_have_attribute('data-haa-phase','feedback')
   expect(lab.locator(f'[data-haa-choice="{cat}"]')).to_have_attribute('data-correct','yes')
   if i==1:shot(page,f'{lang}-practice.png')
   lab.locator('[data-haa-next]').click()
  expect(lab).to_have_attribute('data-haa-phase','complete');expect(lab.locator('.haa-result>strong')).to_contain_text('3/4');page.wait_for_function("JSON.parse(localStorage.getItem('amk.haa-practice.v1'))?.['1']===3")
  shot(page,f'{lang}-result.png')
  lab.locator('[data-haa-replay]').click();expect(lab).to_have_attribute('data-haa-phase','setup');expect(lab.locator('.haa-small')).to_contain_text('3/4')
  lab.locator('[data-haa-level="3"]').click();lab.get_by_role('checkbox').check();lab.locator('[data-haa-start]').click();expect(lab.locator('[data-haa-timer]')).to_contain_text('45s');page.wait_for_function("parseInt(document.querySelector('[data-haa-timer]').textContent)<45",timeout=10000)
  dlg.locator('.city-panel-head button').click();expect(dlg).not_to_be_visible();assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
  assert not any('/models/' in u or '/api/' in u or not u.startswith(BASE) for u in req),req
  assert not err,err;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  print(width,lang,'four actual-source words, incorrect/correct feedback, score3/4 persisted separately, replay/timed tick, no main XP/network',flush=True);page.close()
 # Actual world Map access: separate practice pauses and resumes the real renderer.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.goto(BASE+'/',wait_until='domcontentloaded')
 page.locator('[data-city-start="lite"]').click(timeout=90000);cv=page.locator('canvas[data-city-canvas]');expect(cv).to_be_visible(timeout=90000)
 page.locator('.city-mini').click();page.locator('[data-city-try-haa]').click();dlg=page.locator('[data-prof-lab-dialog]');expect(dlg.locator('.haa-lab')).to_be_visible(timeout=30000);expect(cv).to_have_attribute('data-simulation-paused','true');dlg.locator('.city-panel-head button').click();expect(cv).to_have_attribute('data-simulation-paused','false')
 print('Lite 3D Map direct earlier experiment: actual pause/resume.',flush=True);b.close()
