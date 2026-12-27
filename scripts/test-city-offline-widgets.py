from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
STRICT=os.environ.get('WIDGET_STRICT','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def snap(page,name):
 page.screenshot(path=str(OUT/name));assert not page.evaluate('navigator.onLine')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results=[]
 for name,selector in [('photo','.city-photo-hud'),('garage','.city-garage-hud'),('arena','[data-arena-radar]')]:
  ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=1,accept_downloads=True);page=ctx.new_page();errs=[];requests=[];failed=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:requests.append(r.url));page.on('requestfailed',lambda r:failed.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  page.locator('[data-city-start="lite"]').tap();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]')
  expect(board).to_have_attribute('data-city-mode','world',timeout=90000);expect(page.locator('.city-local-map')).to_be_visible(timeout=30000);expect(page.locator('.city-courier-hud')).to_be_visible(timeout=30000)
  assert page.locator(selector).count()==0
  before=len(requests);ctx.set_offline(True);page.wait_for_function('!navigator.onLine')
  if name=='photo':page.locator('[data-city-photo-toggle]').tap()
  elif name=='garage':page.get_by_role('button',name='معاينة السيارة').tap()
  else:page.locator('[data-arena-relaxed]').tap()
  page.wait_for_timeout(1800)
  result={'name':name,'online':page.evaluate('navigator.onLine'),'stage':board.count()>0,'widget':page.locator(selector).count()>0,'uncaught':list(errs),'newRequests':requests[before:],'failed':failed}
  results.append(result);snap(page,name+'-offline.png')
  if STRICT:
   assert not result['online'] and result['stage'] and result['widget'] and not errs,result
   expect(page.locator('[data-city-network="offline"]')).to_be_visible();expect(page.locator('[data-city-quality-toggle]')).to_be_disabled()
   if name=='photo':
    expect(cv).to_have_attribute('data-photo-mode','yes');page.locator('[data-photo-subject="car"]').tap();expect(cv).to_have_attribute('data-photo-subject','car')
    with page.expect_download(timeout=30000) as d:page.locator('[data-photo-capture]').tap()
    path=OUT/'offline-camera.png';d.value.save_as(path);assert path.stat().st_size>1000;raw=Image.open(path).convert('RGB');assert raw.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(raw.resize((64,64)).getdata()))>70;expect(cv).to_have_attribute('data-photo-capture-phase','ready');assert not page.evaluate('navigator.onLine')
    with page.expect_download(timeout=30000) as story:page.locator('[data-photo-story]').tap()
    card=OUT/'offline-story.png';story.value.save_as(card);assert Image.open(card).size==(1080,1920);result['storyCardOffline']=True
    page.locator('[data-photo-close]').tap();expect(cv).to_have_attribute('data-photo-mode','no');expect(page.locator('.city-joystick')).to_be_visible()
   elif name=='garage':
    expect(page.locator('[data-garage-paint="crimson"]')).to_have_attribute('data-selected','yes');expect(page.locator('[data-garage-paint="olive"]')).to_be_disabled();page.get_by_role('button',name='أغلق ورشة الألوان').tap();expect(page.locator(selector)).to_have_count(0)
   else:
    expect(page.locator('[data-arena-radar]')).to_have_attribute('data-wave','1');page.get_by_role('button',name='إيقاف مؤقت').tap();page.get_by_role('button',name='تابع',exact=True).tap();page.get_by_role('button',name='مغادرة الساحة').tap();expect(page.locator(selector)).to_have_count(0);expect(page.locator('.city-local-map')).to_be_visible()
   assert not page.evaluate('navigator.onLine') and not errs,errs
   assert not any('/models/' in u for u in requests),requests
   assert not any('/_next/static/' in u for u in requests[before:]),requests[before:]
   ctx.set_offline(False);page.wait_for_function('navigator.onLine');expect(page.locator('[data-city-network]')).to_have_count(0);expect(page.locator('[data-city-quality-toggle]')).to_be_enabled()
   result['closed']=True;result['reconnected']=True
  print(json.dumps(result,ensure_ascii=False),flush=True);ctx.close()
 (OUT/'offline-widgets.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));b.close()
