from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,el):
 el.scroll_into_view_if_needed();c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for width,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},device_scale_factor=1,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  def t(en,ar):return ar if lang=='ar' else en
  def act(el):el.tap() if mobile else el.click()
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');act(page.locator('[data-city-start="map"]'));act(page.locator('[data-city-map-guide="khotwa"]'));lab=page.locator('.khotwa-lab');expect(lab).to_be_visible(timeout=90000);before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  expect(lab).to_have_attribute('data-lab-phase','evidence');expect(lab.locator('[data-khotwa-suggestion]')).to_have_count(0)
  act(lab.locator('[data-khotwa-suggest-evidence]'));s=lab.locator('[data-khotwa-suggestion]');expect(s).to_have_attribute('data-khotwa-suggestion-count','2');expect(s).to_contain_text('4/10');expect(s.locator('[data-suggestion-id="word-reading"]')).to_have_attribute('data-suggestion-reason','not-observed');expect(s.locator('[data-suggestion-id="letter-recognition"]')).to_have_attribute('data-suggestion-reason','other-skill')
  rows=lab.locator('.kl-evidence input');assert [rows.nth(i).is_checked() for i in range(4)]==[True,True,False,False];assert not any(r.is_checked() for r in lab.get_by_role('radio').all());expect(lab).to_have_attribute('data-lab-phase','evidence');shot(page,f'evidence-suggest-{width}.png',s)
  save=lab.get_by_role('button',name=t('Save selected evidence','احفظ الأدلة المختارة'));act(save);expect(lab.locator('.kl-feedback')).to_have_attribute('data-feedback-ok','no');expect(lab).to_have_attribute('data-lab-phase','evidence')
  act(lab.get_by_role('radio').first);act(rows.first);assert not rows.first.is_checked();act(save);expect(lab).to_have_attribute('data-lab-phase','evidence');expect(lab.locator('.kl-feedback')).to_have_attribute('data-feedback-ok','no')
  act(rows.first);act(save);expect(lab).to_have_attribute('data-lab-phase','draft')
  act(lab.get_by_role('button',name=t('Save draft for review','احفظ المسودة للمراجعة')));expect(lab).to_have_attribute('data-lab-phase','review')
  approval=lab.get_by_role('button',name=t('Record demo approval','سجّل الاعتماد التجريبي'));act(approval);expect(lab).to_have_attribute('data-lab-phase','review');expect(lab.locator('.kl-feedback')).to_have_attribute('data-feedback-ok','no')
  act(lab.get_by_role('checkbox').first);act(approval);expect(lab).to_have_attribute('data-lab-phase','review');act(lab.get_by_role('checkbox').nth(1));act(approval);expect(lab).to_have_attribute('data-lab-phase','sessions');expect(lab).to_have_attribute('data-lab-complete','no')
  assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')") and not any('/models/' in u or '/api/' in u or 'gemini' in u for u in req),req
  assert not errs,errs;assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');report[str(width)]={'lang':lang,'recommended':2,'editable':True,'unattemptedNotAutomatic':True,'reviewRequired':True,'noAiRequestsOrReward':True};print(width,report[str(width)],flush=True);page.close()
 # Physical Lite E from school, only local suggestion.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);page.locator('.city-destination:has([data-city-guide="khotwa"]) > button:first-child').click();page.wait_for_function("()=>document.querySelector('.city-action')?.textContent.includes('مختبر التقييم')",timeout=60000);stage.focus();page.keyboard.press('e');expect(page.locator('.khotwa-lab')).to_be_visible(timeout=60000);page.locator('[data-khotwa-suggest-evidence]').click();expect(page.locator('[data-khotwa-suggestion]')).to_have_attribute('data-khotwa-suggestion-count','2');report['worldE']=True;page.close();(OUT/'khotwa-suggestion.json').write_text(json.dumps(report,indent=2));b.close()
