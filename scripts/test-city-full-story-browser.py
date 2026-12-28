"""Fresh browser, nine real missions in sequence, no seeded progress or external actions."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlparse
import os, json, base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
MISSIONS=['experience','khotwa','menupilot','rukza','process','contact','archive','skills','services']
SCOPES=[('restaurant','dashboard',['statuses','mobile','auth']),('education','landing',['claims','cta','speed']),('study','product',['rtl','recovery','privacy'])]
def shot(page,name,element=None):
 if element:element.scroll_into_view_if_needed()
 page.wait_for_timeout(180)
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False})['data']));c.detach()
def progress(page):return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1366,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);rq=[];errs=[]
 page.on('request',lambda r:rq.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded')
 expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 assert not progress(page).get('completed',[]) and not progress(page).get('visited',[])
 page.locator('[data-city-start="map"]').click()
 panel=page.locator('.city-map-panel');expect(panel).to_be_visible()
 detail=page.locator('.city-detail');hud=page.locator('.city-progression');finish=page.locator('[data-city-story-finish]')
 def open_mission(id):
  expect(panel).to_be_visible()
  panel.locator(f'[data-city-map-guide="{id}"]').click()
  expect(detail).to_be_visible(timeout=30000)
 def close_mission():
  detail.locator('.city-panel-head button').click();expect(detail).to_have_count(0);expect(panel).to_be_visible()
 def clk(name):lab.get_by_role('button',name=name,exact=name in ['أكّد','جاهز']).click()
 def phase(v):expect(lab).to_have_attribute('data-lab-phase',v,timeout=25000)
 report=[]
 for n,id in enumerate(MISSIONS,1):
  open_mission(id)
  if id=='experience':detail.get_by_role('button',name='فهم مشكلة المستخدم',exact=True).click()
  elif id=='khotwa':
   lab=detail.locator('.khotwa-lab');expect(lab).to_be_visible(timeout=30000)
   lab.locator('.kl-evidence input').first.check();lab.get_by_role('radio').first.check()
   clk('احفظ الأدلة المختارة');phase('draft')
   lab.get_by_role('combobox').first.select_option('8');lab.get_by_role('combobox').nth(1).select_option('4')
   clk('احفظ المسودة للمراجعة');phase('review')
   lab.get_by_role('checkbox').first.check();lab.get_by_role('checkbox').nth(1).check()
   clk('سجّل الاعتماد التجريبي');phase('sessions')
   nums=lab.get_by_role('spinbutton')
   for correct in ['5','6']:
    nums.first.fill('10');nums.nth(1).fill(correct);clk('احفظ الجلسة الوهمية')
   phase('complete')
  elif id=='menupilot':
   lab=detail.locator('.order-lab');expect(lab).to_be_visible(timeout=30000)
   lab.get_by_label('طريقة الطلب').select_option('POST')
   clk('أضف ساندويش فلافل');clk('أضف ليموناضة بالنعناع');clk('أضف ليموناضة بالنعناع')
   clk('أرسل الطلب المحاكى')
   for name in ['أكّد','ابدأ التحضير','جاهز']:clk(name)
   expect(lab).to_have_attribute('data-lab-complete','yes')
  elif id=='rukza':
   lab=detail.locator('.rukza-lab');expect(lab).to_be_visible(timeout=30000)
   clk('ابدأ جلسة التركيز');phase('running');clk('اكتب مخططًا أوليًا')
   phase('decision');clk('استراحة مقصودة');phase('break');clk('أنا مستعد للعودة')
   phase('decision');clk('مهمة استعادة قصيرة');phase('recovery');lab.get_by_role('radio').first.check();clk('عُد بهذه الخطة')
   phase('running');clk('جهّز مثالًا واحدًا للواجهة البرمجية')
   phase('decision');clk('تابع المهمة');phase('decision');clk('تابع المهمة')
   phase('reflection');lab.get_by_role('radio').first.check();clk('أنه المحاكاة');phase('complete')
  elif id=='process':
   lab=detail.locator('.studio-lab');expect(lab).to_be_visible(timeout=30000)
   for field in lab.locator('.sl-fix input').all():field.check()
   for i in range(6):
    button=lab.locator('.sl-matrix-grid button').nth(i);button.click();clk('اختبر المعاينة الحالية');expect(button).to_have_attribute('data-result','pass')
   expect(lab).to_have_attribute('data-lab-complete','yes')
  elif id=='contact':
   detail.get_by_role('button',name='اختبار الوظائف والتجاوب وإمكانية الوصول',exact=True).click()
   assert detail.locator('a[download]').count()==1
  elif id=='archive':
   lab=detail.locator('.archive-lab');expect(lab).to_be_visible(timeout=30000)
   for project,answer in [('menupilot',1),('khotwa',2),('rukza',0)]:
    lab.locator(f'[data-archive-tab="{project}"]').click()
    img=lab.locator('.ca-image img');page.wait_for_function('(el)=>el.complete&&el.naturalWidth>0',arg=img.element_handle(),timeout=30000)
    lab.locator('[data-archive-view="1"]').click();page.wait_for_function('(el)=>el.complete&&el.naturalWidth>0',arg=img.element_handle(),timeout=30000)
    lab.locator(f'[data-archive-choice="{answer}"]').click();lab.locator('[data-archive-check]').click();expect(lab.locator('.ca-correct')).to_be_visible()
   expect(lab).to_have_attribute('data-archive-complete','yes')
  elif id=='skills':
   lab=detail.locator('.auth-lab');expect(lab).to_be_visible(timeout=30000)
   def send(code,phase):
    lab.locator('[data-auth-send]').click();expect(lab.locator('[data-auth-status]')).to_have_attribute('data-auth-status',str(code));expect(lab).to_have_attribute('data-auth-phase',str(phase))
   def fields(**kw):
    for key,value in kw.items():lab.locator('[data-auth-'+key+']').select_option(value)
   send(401,1);fields(path='/auth/login',method='POST',body='valid');send(200,2);fields(path='/auth/me',method='GET',header='session');send(200,3);fields(path='/dashboard/admin');send(403,4);fields(path='/auth/logout',method='POST');send(204,5);fields(path='/auth/me',method='GET');send(401,6)
   expect(lab).to_have_attribute('data-auth-complete','yes')
  elif id=='services':
   lab=detail.locator('.city-service-lab');expect(lab).to_be_visible(timeout=30000)
   for scenario,service,criteria in SCOPES:
    lab.locator(f'[data-brief-scenario="{scenario}"]').click();lab.locator(f'[data-brief-service="{service}"]').check()
    for c in criteria:lab.locator(f'[data-brief-criterion="{c}"]').check()
    lab.locator('[data-brief-check]').click();expect(lab.locator('[data-brief-feedback]')).to_have_attribute('data-brief-feedback','ready')
   expect(lab.locator('[data-brief-complete]')).to_be_visible()
  page.wait_for_function('(id)=>JSON.parse(localStorage.getItem("amk-city-progress-v2")||"{}").completed?.includes(id)',arg=id,timeout=15000)
  s=progress(page);assert s['completed']==MISSIONS[:n],s;assert s['visited']==MISSIONS[:n],s
  expect(hud.locator('.city-level span')).to_contain_text(f'{n*120} XP')
  completed_chapters=sum(n>=x for x in [2,4,6,9]);assert page.locator('.city-stage-list [data-stage-state="done"]').count()==completed_chapters
  report.append({'mission':id,'completed':n,'xp':n*120,'chapters':completed_chapters})
  print(report[-1],flush=True)
  if n<9:expect(finish).to_have_count(0)
  else:
   expect(finish).to_be_visible();expect(finish).to_contain_text('9/9');expect(finish).to_contain_text('4/4');shot(page,'final-lab.png',finish)
  close_mission()
  if n in [2,4,6,9]:shot(page,f'chapter-{completed_chapters}.png',page.locator('.city-stage-list'))
 expect(finish).to_be_visible();expect(finish.locator('[data-city-finish-recruiter]')).to_have_attribute('href','/ar/recruiter/')
 shot(page,'completion-map.png',finish)
 with page.expect_download() as dl:finish.locator('[data-city-finish-cv]').click()
 path=OUT/'actual-cv.pdf';dl.value.save_as(path);assert path.read_bytes().startswith(b'%PDF-')
 for width in [390,320]:
  page.set_viewport_size({'width':width,'height':844});expect(finish).to_be_visible()
  assert finish.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2') and page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  shot(page,f'completion-map-{width}.png',finish)
 page.set_viewport_size({'width':1366,'height':900})
 final=progress(page);assert not final['collected'] and not final['destroyed'] and not final['courierCompleted']
 expect(hud.locator('.city-level strong')).to_have_text('LV 7');assert not errs,errs
 assert not any('/models/' in u or '/api/' in u for u in rq),rq
 assert all(urlparse(u).netloc==urlparse(BASE).netloc for u in rq if u.startswith('http')),rq
 page.reload(wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 page.locator('[data-city-start="map"]').click();expect(panel).to_be_visible();assert progress(page)==final
 expect(page.locator('.city-stage-list [data-stage-state="done"]')).to_have_count(4)
 panel.get_by_role('button',name='أغلق الخريطة').click();expect(panel).to_have_count(0)
 page.locator('[data-city-retry-3d]').click();page.locator('[data-city-start="lite"]').click()
 expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(hud.locator('.city-level strong')).to_have_text('LV 7');expect(hud.locator('.city-level span')).to_contain_text('1080 XP')
 assert progress(page)==final;shot(page,'earned-progress-world.png',page.locator('.city-stage'))
 expect(finish).to_be_visible();shot(page,'completion-directory.png',finish)
 page.goto(BASE+'/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);page.locator('[data-city-start="map"]').click();expect(finish).to_be_visible();expect(finish).to_contain_text('You explored the whole portfolio');expect(finish.locator('[data-city-finish-recruiter]')).to_have_attribute('href','/recruiter/');assert progress(page)==final;shot(page,'completion-English.png',finish)
 assert not errs,errs;assert not any('/models/' in u or '/api/' in u for u in rq),rq
 b.close()
(OUT/'full-story.json').write_text(json.dumps({'missions':report,'final':final,'fresh':True,'reload':True,'lite':True,'externalRequests':0},indent=2))
print('PASS 9 real missions, 4 chapters, 1080 XP, level 7, reload and Lite, no seed/no API/model.',flush=True)
