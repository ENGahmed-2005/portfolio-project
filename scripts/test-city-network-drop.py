from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def snap(cdp,name):
 cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']))
def data(page):
 return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')||'{}'"))
def new_mobile(b):
 context=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 return context,context.new_page()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results={}
 context,page=new_mobile(b);errs=[];req=[];failed=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.on('requestfailed',lambda r:failed.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');courier=page.locator('.city-courier-hud');courier.get_by_role('button',name='ابدأ الجولة').tap()
 hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','active',timeout=30000)
 assert 'f13' not in data(page).get('collected',[]);origin=float(cv.get_attribute('data-travel-distance'));epoch=cv.get_attribute('data-travel-epoch')
 cdp=page.context.new_cdp_session(page);context.set_offline(True);page.wait_for_function('!navigator.onLine')
 j=page.locator('.city-joystick');r=j.bounding_box();assert not page.evaluate('navigator.onLine');x=r['x']+r['width']/2;y=r['y']+r['height']/2-35
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').collected?.includes('f13')",timeout=25000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 expect(hud).to_have_attribute('data-route-status','active');assert cv.get_attribute('data-travel-epoch')==epoch
 delta=float(cv.get_attribute('data-travel-distance'))-origin;assert delta>1.5
 assert data(page)['collected'].count('f13')==1;assert not page.evaluate('navigator.onLine')
 snap(cdp,'offline-lite-local-pickup.png');results['loadedLite']={'metres':delta,'collected':'f13','offline':not page.evaluate('navigator.onLine'),'routeStillActive':True}
 courier.get_by_role('button',name='ألغِ التحدي').tap();expect(hud).to_have_count(0)
 page.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').tap();expect(cv).to_have_attribute('data-player-x','-51.00')
 page.locator('.city-action button').first.tap();page.wait_for_timeout(600)
 modal=page.locator('.city-detail');archive=page.locator('.archive-lab');fallback=page.locator('[data-city-offline-lab]')
 cold_result={'stage':board.count()>0,'modal':modal.count()>0,'labLoaded':archive.count()>0,'fallback':fallback.count()>0,'errors':list(errs)}
 assert not page.evaluate('navigator.onLine');assert cold_result['fallback'] and not cold_result['labLoaded'],cold_result;expect(fallback).to_have_attribute('data-city-offline-lab','offline');expect(fallback.get_by_role('button')).to_be_disabled();assert not errs,errs
 results['offlineColdExhibit']=cold_result;snap(cdp,'offline-cold-exhibit.png')
 if modal.count():
  page.get_by_role('button',name='أغلق المحطة').tap();expect(modal).to_have_count(0);cold_result['closed']=True
 else:cold_result['closed']=False
 assert cold_result['closed'] and cold_result['stage'] and not errs,cold_result
 # Reopen while disconnected; then explicitly open after reconnect, without resetting the world.
 page.locator('.city-action button').first.tap();expect(fallback).to_have_attribute('data-city-offline-lab','offline')
 context.set_offline(False);page.wait_for_function('navigator.onLine');expect(fallback.get_by_role('button')).to_be_enabled();fallback.get_by_role('button').tap();expect(archive).to_be_visible(timeout=30000);expect(archive.locator('.ca-question')).to_have_attribute('data-archive-seen','1');archive.locator('[data-archive-view="1"]').tap();expect(archive.locator('.ca-question')).to_have_attribute('data-archive-seen','3');snap(cdp,'offline-reconnected-lite.png');page.get_by_role('button',name='أغلق المحطة').tap();expect(modal).to_have_count(0);expect(board).to_have_attribute('data-city-mode','world');assert not errs,errs
 assert data(page).get('collected',[]).count('f13')==1
 results['savedAfterReconnect']=True
 results['coldExhibitOpenedAfterReconnect']=True
 assert not any('/models/' in u for u in req)
 context.close()
 # Separate clean connection: pre-open locally loaded gallery module, then
 # drop the connection before requesting the second screenshot. No cache or
 # service-worker guarantee is assumed.
 context2,page2=new_mobile(b);err2=[];req2=[];page2.on('pageerror',lambda e:err2.append(str(e)));page2.on('request',lambda r:req2.append(r.url))
 page2.goto(BASE+'/ar/');expect(page2.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 page2.locator('.city-directory button').filter(has_text='معرض المشاريع').first.tap()
 lab=page2.locator('.archive-lab');expect(lab).to_be_visible(timeout=30000);expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen','1')
 cdp2=page2.context.new_cdp_session(page2);context2.set_offline(True);page2.wait_for_function('!navigator.onLine')
 lab.locator('[data-archive-view="1"]').tap();page2.wait_for_timeout(1500)
 # Chromium may have cached/prefetched the exact asset, or the real image may fail.
 loaded=lab.locator('.ca-image img').evaluate('e=>e.complete&&e.naturalWidth>0')
 hint=lab.locator('.ca-caption').inner_text()
 if not loaded:expect(lab.locator('[data-archive-check]')).to_be_disabled();assert 'تعذّر تحميل الصورة' in hint,hint
 snap(cdp2,'offline-gallery-image.png')
 assert not page2.evaluate('navigator.onLine');page2.get_by_role('button',name='أغلق المحطة').tap();expect(lab).to_have_count(0)
 # Loaded module remains available offline, rather than being blocked unnecessarily.
 page2.locator('.city-directory button').filter(has_text='معرض المشاريع').first.tap();expect(lab).to_be_visible(timeout=30000);assert not page2.evaluate('navigator.onLine');page2.get_by_role('button',name='أغلق المحطة').tap()
 context2.set_offline(False);page2.wait_for_function('navigator.onLine')
 page2.locator('.city-directory button').filter(has_text='معرض المشاريع').first.tap();expect(lab).to_be_visible(timeout=30000)
 lab.locator('[data-archive-view="1"]').tap();expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen','3',timeout=30000)
 results['galleryAfterDrop']={'secondImageLoadedOffline':loaded,'caption':hint,'closable':True,'reconnectedBothImages':True,'loadedLabReopenedOffline':True,'errors':err2}
 assert not err2,err2;assert not any('/models/' in u or '/api/' in u for u in req2)
 snap(cdp2,'offline-gallery-reconnected.png');context2.close()
 # Simulate an unavailable lazy chunk while the browser still reports online.
 context3,page3=new_mobile(b);err3=[];blocked=[];page3.on('pageerror',lambda e:err3.append(str(e)))
 page3.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(page3.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 page3.locator('[data-city-start="lite"]').tap();expect(page3.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(page3.locator('.city-local-map')).to_be_visible(timeout=30000);page3.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').tap();expect(page3.locator('canvas[data-city-canvas]')).to_have_attribute('data-player-x','-51.00')
 cdp3=context3.new_cdp_session(page3)
 def fail_chunk(route):
  blocked.append(route.request.url);route.abort('failed')
 page3.route('**/_next/static/chunks/*.js',fail_chunk)
 assert page3.evaluate('navigator.onLine')
 page3.locator('.city-action button').first.tap()
 error=page3.locator('[data-city-offline-lab="failed"]');expect(error).to_be_visible(timeout=30000);assert blocked,blocked
 snap(cdp3,'online-chunk-failure.png');expect(page3.locator('.city-stage')).to_have_attribute('data-city-mode','world');expect(error.get_by_role('button')).to_be_enabled()
 page3.get_by_role('button',name='أغلق المحطة').tap();expect(page3.locator('.city-detail')).to_have_count(0)
 assert not err3,err3
 results['onlineChunkFailure']={'online':page3.evaluate('navigator.onLine'),'blockedChunkCount':len(blocked),'stagePreserved':True,'closable':True,'uncaughtErrors':err3}
 page3.unroute('**/_next/static/chunks/*.js')
 page3.locator('.city-action button').first.tap();expect(error).to_be_visible(timeout=30000);error.get_by_role('button').tap();expect(page3.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);assert 'archive' in data(page3).get('visited',[])
 page3.locator('.city-directory button').filter(has_text='معرض المشاريع').first.tap();expect(page3.locator('.archive-lab')).to_be_visible(timeout=30000)
 results['onlineChunkFailure']['reloadRecovered']=True
 context3.close();b.close()
 (OUT/'network-drop.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print(json.dumps(results,ensure_ascii=False),flush=True)
