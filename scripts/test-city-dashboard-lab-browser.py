from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(out/name).write_bytes(base64.b64decode(d['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,lang in [(1280,'ar'),(390,'en')]:
  page=b.new_page(viewport={'width':width,'height':900 if width>500 else 844},device_scale_factor=1,is_mobile=width<500,has_touch=width<500,reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(base+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="map"]').click(timeout=90000);page.locator('[data-city-map-guide="skills"]').click(timeout=90000);expect(page.locator('.auth-lab')).to_be_visible(timeout=30000)
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");page.locator('[data-pern-tab="dashboard"]').click();lab=page.locator('[data-dashboard-lab]');expect(lab).to_be_visible()
  def kpi(k,v):expect(lab.locator('[data-dashboard-kpi="'+k+'"]')).to_have_text(v)
  kpi('count','11');kpi('completed','7');kpi('revenue','$150.00');kpi('average','$21.43');expect(lab.locator('[data-dashboard-day]')).to_have_count(7)
  lab.locator('.dash-lab-kpis').scroll_into_view_if_needed();shot(page,lang+'-dashboard.png');lab.locator('.dash-lab-chart').scroll_into_view_if_needed();shot(page,lang+'-chart.png')
  lab.locator('[data-dashboard-period]').select_option('last3');lab.locator('[data-dashboard-status]').select_option('completed');kpi('count','3');kpi('completed','3');kpi('revenue','$61.00');kpi('average','$20.33');expect(lab.locator('[data-dashboard-day]')).to_have_count(3);assert '\nParameters: [5,"completed"]' in lab.locator('pre').text_content()
  lab.locator('[data-dashboard-status]').select_option('pending');kpi('count','2');kpi('completed','0');kpi('revenue','$0.00');kpi('average','$0.00');expect(lab.locator('[data-dashboard-empty]')).to_be_visible();assert lab.locator('.dash-lab-column i').evaluate_all("els=>els.every(e=>e.style.height==='0%')");lab.locator('.dash-lab-chart').scroll_into_view_if_needed();shot(page,lang+'-pending-zero.png')
  page.locator('[data-pern-tab="auth"]').click();expect(page.locator('.auth-lab')).to_be_visible();page.locator('[data-pern-tab="dashboard"]').click();kpi('revenue','$0.00');expect(lab.locator('[data-dashboard-status]')).to_have_value('pending')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  assert not errors,errors;assert not any('/api/' in u or '/auth/' in u or '/models/' in u for u in req),req
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  print(width,lang,'actual local aggregates, filtering, zero revenue bar, tab state, no API or added reward',flush=True);page.close()
 b.close()
