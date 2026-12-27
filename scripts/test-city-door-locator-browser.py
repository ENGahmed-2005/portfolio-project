from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name,el):
 el.scroll_into_view_if_needed();c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def portal(page):
 d=page.locator('[data-city-door-directory]');expect(d).to_be_visible()
 if d.get_attribute('open') is None:d.locator('summary').click()
 loc=d.locator('[data-city-door-locator]');expect(loc).to_be_visible(timeout=90000);return loc
def enter_number(loc,n):
 loc.locator('[data-city-door-search]').fill(n);loc.locator('[data-city-door-search-submit]').click()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for width,lang in [(1280,'ar'),(390,'en'),(320,'ar')]:
  mobile=width<500;page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},device_scale_factor=1,is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="map"]').click();stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','map');expect(page.locator('[data-city-door-locator]')).to_have_count(0)
  baseline=progress(page);loc=portal(page);enter_number(loc,'٨٩' if lang=='ar' else '89');expect(loc.locator('[data-city-door-selected]')).to_have_attribute('data-city-door-selected','89');expect(page.locator('[data-map-door-pin]')).to_have_attribute('data-map-door-pin','89')
  pin_location=page.locator('[data-map-door-pin]').get_attribute('transform');assert 'translate(' in pin_location
  # Invalid and damaged numbers cannot create or move a pin.
  enter_number(loc,'999');expect(loc.locator('[data-city-door-search-error]')).to_be_visible();expect(page.locator('[data-map-door-pin]')).to_have_attribute('data-map-door-pin','89')
  enter_number(loc,'53');expect(loc.locator('[data-city-door-search-error]')).to_contain_text('لا يوجد مدخل سليم' if lang=='ar' else 'no intact entrance');expect(page.locator('[data-map-door-pin]')).to_have_attribute('data-map-door-pin','89')
  enter_number(loc,'۸۸');expect(loc.locator('[data-city-door-selected]')).to_have_attribute('data-city-door-selected','88');expect(page.locator('[data-map-door-pin]')).to_have_attribute('data-map-door-pin','88');expect(loc.locator('[data-city-door-selected]')).to_contain_text('متجر خيالي' if lang=='ar' else 'Fictional shop');assert page.locator('[data-map-door-pin]').get_attribute('transform')!=pin_location
  shot(page,f'locator-{width}.png',loc.locator('[data-city-door-selected]'))
  loc.locator('[data-city-door-clear]').click();expect(page.locator('[data-map-door-pin]')).to_have_count(0)
  enter_number(loc,'89');expect(page.locator('[data-map-door-pin]')).to_have_attribute('data-map-door-pin','89');shot(page,f'full-map-{width}.png',page.locator('.city-map-big'))
  assert progress(page)==baseline and not any('/models/' in u for u in req);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert page.locator('canvas[data-city-canvas]').count()==0
  report[str(width)]={'language':lang,'arabicPersianDigits':True,'invalidAndDamagedRejected':True,'markerClear':True,'noRewardOrModels':True}
  if width==1280 or width==390:
   page.locator('[data-city-retry-3d]').click();page.locator('[data-city-start="lite"]').click();expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]');mini=page.locator('.city-local-map');expect(mini).to_have_attribute('data-local-marked-door','89');expect(mini).to_have_attribute('data-guidance-x','-93.6');expect(mini.locator('[data-local-map-edge]')).to_be_visible()
   shot(page,f'world-pin-{width}.png',stage)
   origin=(float(cv.get_attribute('data-player-x')),float(cv.get_attribute('data-player-z')))
   if width==1280:
    # Existing professional route gets precedence over the optional direct pin.
    page.locator('.city-mini').click();page.locator('[data-map-station="skills"]').click();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=60000);assert mini.get_attribute('data-local-marked-door') is None;hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0);expect(mini).to_have_attribute('data-local-marked-door','89')
    assert math.hypot(float(cv.get_attribute('data-player-x'))-origin[0],float(cv.get_attribute('data-player-z'))-origin[1])<.1
    page.locator('[data-scenery="harborwalk"]').click();expect(cv).to_have_attribute('data-player-z','44.00');expect(mini.locator('[data-guidance-marker]')).to_be_visible()
    page.locator('.city-mini').click();loc=portal(page);d0=int(loc.locator('[data-city-door-distance]').inner_text());page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();stage.focus();page.keyboard.down('d')
    try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
    finally:page.keyboard.up('d')
    expect(cv).to_have_attribute('data-player-speed','0.000');page.locator('.city-mini').click();loc=portal(page);d1=int(loc.locator('[data-city-door-distance]').inner_text());assert d1<d0,(d0,d1);shot(page,'world-door-distance.png',loc.locator('[data-city-door-selected]'));report['worldDistance']={'before':d0,'after':d1,'ordinaryDoor':'building-89','routePriority':True}
    loc.locator('[data-city-door-clear]').click();expect(page.locator('[data-map-door-pin]')).to_have_count(0);page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click();assert mini.get_attribute('data-local-marked-door') is None
   report[str(width)]['worldPin']=True
  assert not errs,errs;assert not any('/api/' in u or '/models/' in u for u in req),req
  print(width,report[str(width)],flush=True);page.close()
 (OUT/'door-locator.json').write_text(json.dumps(report,indent=2));b.close()
