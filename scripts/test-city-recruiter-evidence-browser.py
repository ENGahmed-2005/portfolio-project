"""Actual opt-in project screenshots and standalone demo links; no model/API or image fetch on initial recruiter page."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os, json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage']
paths={'menupilot':'/media/menupilot-dashboard.webp','khotwa':'/media/khotwa-home.webp','rukza':'/media/rukza-study.webp'}
links=['https://engahmed-2005.github.io/EVAN-res/','https://engahmed-2005.github.io/gamePlay/']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for width,lang in [(1280,'en'),(390,'ar'),(320,'en')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+('/ar/recruiter/' if lang=='ar' else '/recruiter/'),wait_until='networkidle')
  expect(page.locator('[data-recruiter-preview]')).to_have_count(3);assert not any(any(u.endswith(pp) for pp in paths.values()) for u in req)
  assert page.locator('canvas').count()==0;before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert page.locator('a[href="/media/ahmed-kahlout-cv.pdf"]').count()>0;assert page.locator('a[href^="mailto:"]').count()>0
  earlier=page.locator('aside[aria-labelledby="earlier-demos"]');expect(earlier.locator('li')).to_have_count(2)
  for i,u in enumerate(links):
   expect(earlier.locator('li').nth(i).locator('a').first).to_have_attribute('href',u)
   expect(earlier.locator('li').nth(i).locator('a').last).to_have_attribute('href','https://github.com/ENGahmed-2005/'+('EVAN-res' if i==0 else 'gamePlay'))
  for slug,pp in paths.items():
   preview=page.locator(f'[data-recruiter-preview="{slug}"]');button=preview.get_by_role('button');expect(button).to_have_attribute('aria-expanded','false');expect(preview.locator('img')).to_have_count(0)
   button.click();expect(button).to_have_attribute('aria-expanded','true');figure=preview.locator('figure');expect(figure).to_have_attribute('data-preview-state','ready',timeout=20000);img=figure.locator('img');expect(img).to_be_visible();assert img.evaluate('e=>e.complete&&e.naturalWidth>0&&e.naturalHeight>0&&!!e.alt');assert any(u.endswith(pp) for u in req);assert sum(u.endswith(pp) for u in req)==1,(slug,req)
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert button.bounding_box()['height']>=44
   if mobile and slug=='khotwa':
    preview.scroll_into_view_if_needed();page.screenshot(path=OUT/f'preview-{width}-{lang}.png')
   if mobile:
    button.click();expect(figure).to_be_hidden();expect(preview.locator('img')).to_have_count(0);expect(button).to_have_attribute('aria-expanded','false')
  if not mobile:
   page.locator('main > section').scroll_into_view_if_needed();page.screenshot(path=OUT/'preview-all-en.png');earlier.scroll_into_view_if_needed();page.screenshot(path=OUT/'earlier-demos-en.png')
   for slug in paths:page.locator(f'[data-recruiter-preview="{slug}"] button').click()
  assert before==page.evaluate("localStorage.getItem('amk-city-progress-v2')");assert not errors,errors;assert not any('/models/' in u or '/api/' in u or not u.startswith(BASE) for u in req);print(width,lang,'no initial screenshots, explicit actual three WebP loads, accessible controls and links, no models/API/XP',flush=True);page.close()
 # Deliberately interrupt one optional image. Show a local error; recover without navigation, and preserve other cards.
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');attempt=[]
 def intercept(route):
  attempt.append(route.request.url)
  if len(attempt)==1:route.abort('failed')
  else:route.continue_()
 page.route('**/media/menupilot-dashboard.webp',intercept);page.goto(BASE+'/ar/recruiter/',wait_until='networkidle');assert attempt==[]
 preview=page.locator('[data-recruiter-preview="menupilot"]');preview.get_by_role('button').tap();figure=preview.locator('figure');expect(figure).to_have_attribute('data-preview-state','error',timeout=15000);expect(figure.get_by_role('status')).to_contain_text('تعذّر تحميل الصورة');expect(preview.locator('img')).to_have_count(0)
 expect(page.locator('main > section > article').first.locator('a[href="/ar/work/menupilot/"]')).to_be_visible();preview.scroll_into_view_if_needed();page.screenshot(path=OUT/'preview-error-ar.png');figure.get_by_role('button',name='أعد المحاولة').tap();expect(figure).to_have_attribute('data-preview-state','ready',timeout=15000);assert len(attempt)==2;page.close();b.close();print('Optional screenshot failure and explicit retry recovered in place.',flush=True)
