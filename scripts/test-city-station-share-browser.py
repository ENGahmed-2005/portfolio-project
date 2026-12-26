from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
KEY='amk-city-progress-v2';ORIGIN='https://ahmed-kahlout-portfolio.vercel.app'
def progress(page):return page.evaluate('k=>localStorage.getItem(k)',KEY)
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for w,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  mobile=w<500;ctx=b.new_context(viewport={'width':w,'height':900 if not mobile else 844},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce');page=ctx.new_page();req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)));root='/ar/' if lang=='ar' else '/';page.goto(BASE+root+'?station=menupilot',wait_until='domcontentloaded');button=page.locator('[data-city-shared-open]');expect(button).to_be_enabled(timeout=30000);expect(button).to_contain_text('MenuPilot');assert progress(page) is None and page.locator('canvas[data-city-canvas]').count()==0;assert not any('/models/' in u for u in req);button.scroll_into_view_if_needed();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(page,f'shared-invitation-{w}.png');button.click();detail=page.locator('.city-detail');expect(detail).to_be_visible();expect(detail).to_have_attribute('data-lab','menupilot');page.wait_for_function("()=>JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').visited?.includes('menupilot')");saved=progress(page);assert json.loads(saved)['visited']==['menupilot'] and json.loads(saved)['completed']==[];share=detail.locator('[data-city-station-share="menupilot"]');expect(share).to_be_visible();sr=share.bounding_box();dr=detail.bounding_box();assert sr and dr and dr["y"]<=sr["y"]<=dr["y"]+dr["height"]-sr["height"],(sr,dr);detail.locator('[data-city-station-show-link]').click();field=detail.locator('[data-city-station-url]');expect(field).to_have_value(ORIGIN+root+'?station=menupilot');field.scroll_into_view_if_needed();assert progress(page)==saved;shot(page,f'shared-link-{w}.png');page.reload(wait_until='domcontentloaded');expect(button).to_be_enabled();assert progress(page)==saved;button.click();expect(detail).to_be_visible();assert progress(page)==saved;assert not any('/models/' in u or '/api/' in u for u in req);assert not err,err;ctx.close();print(w,lang,'explicit station Map invitation, no auto visit/3D, canonical link and repeat no extra XP',flush=True)
 ctx=b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce');page=ctx.new_page();forbidden=['?station=no-such-place','?station=experience&station=menupilot','?station=%3Cimg%3E'];
 for query in forbidden:
  page.goto(BASE+'/ar/'+query,wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=30000);expect(page.locator('[data-city-shared-open]')).to_have_count(0);assert progress(page) is None
 # Actual supported clipboard gesture in secure loopback; if unavailable,
 # user-visible read-only field still exposes the exact public link.
 page.goto(BASE+'/ar/?station=khotwa',wait_until='domcontentloaded');page.locator('[data-city-shared-open]').click();detail=page.locator('.city-detail');expect(detail).to_have_attribute('data-lab','khotwa');share=detail.locator('[data-city-station-share="khotwa"]');expect(share).to_be_visible();
 try:ctx.grant_permissions(['clipboard-read','clipboard-write'],origin=BASE)
 except Exception:pass
 share.click();page.wait_for_function("()=>{const s=document.querySelector('.city-station-share');return s?.querySelector('p[role=status]')?.textContent?.length>0}",timeout=30000);try_clip=page.evaluate("async()=>{try{return await navigator.clipboard.readText()}catch{return null}}")
 if try_clip==ORIGIN+'/ar/?station=khotwa':pass
 else:
  field=detail.locator('[data-city-station-url]')
  if field.count()==0:detail.locator('[data-city-station-show-link]').click()
  expect(field).to_have_value(ORIGIN+'/ar/?station=khotwa')
 ctx.close();page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);page.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('synthetic deny'))},configurable:true})");page.goto(BASE+'/ar/?station=menupilot',wait_until='domcontentloaded');page.locator('[data-city-shared-open]').click();detail=page.locator('.city-detail');detail.locator('[data-city-station-share="menupilot"]').click();field=detail.locator('[data-city-station-url]');expect(field).to_have_value(ORIGIN+'/ar/?station=menupilot');expect(field).to_be_focused();page.close();b.close();print('Invalid and duplicate URLs ignored, clipboard path and actual denied-copy manual field fallback.',flush=True)
