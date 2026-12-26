from pathlib import Path
import os,base64,json
from playwright.sync_api import sync_playwright,expect
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
chunks=[p for p in Path('.next/static/chunks').rglob('*.js') if 'Welcome to Gaza' in p.read_text(errors='replace')];assert len(chunks)==1,[str(p) for p in chunks]
chunk=chunks[0].name;print('Deferred conversation chunk',chunk,flush=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def watch(page):
 requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));return requests,errors
def opening(page):return page.locator('[data-city-conversation-loading]')
def assert_no_map_assets(req):assert not any('/models/' in r or '/api/' in r for r in req),req
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');req,err=watch(page);held=[];page.route('**/'+chunk,lambda route:held.append(route));page.goto(BASE+'/',wait_until='domcontentloaded');page.locator('[data-city-start="map"]').tap();expect(page.locator('.city-map-panel')).to_be_visible();assert not any(chunk in r for r in req)
 page.locator('[data-host="wasl"]').tap();pending=opening(page);expect(pending).to_have_attribute('data-city-conversation-loading','loading');expect(pending.locator('[data-city-conversation-cancel]')).to_be_focused();page.wait_for_timeout(300);assert len(held)==1;shot(page,'conversation-loading-mobile.png')
 pending.locator('[data-city-conversation-cancel]').tap();expect(pending).to_have_count(0);expect(page.locator('.city-map-panel')).to_be_visible();held.pop().continue_();page.wait_for_timeout(600);expect(page.locator('.host-chat')).to_have_count(0);page.locator('[data-host="wasl"]').tap();expect(page.locator('.host-chat [data-host-guide="contact"]')).to_be_visible(timeout=30000);page.locator('.host-chat [data-host-close]').tap();expect(page.locator('.host-chat')).to_have_count(0);assert_no_map_assets(req);assert not err,err;page.close()
 page=b.new_page(viewport={'width':320,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');req,err=watch(page);attempts=[]
 def fail_first(route):
  attempts.append(route.request.url);route.abort('failed') if len(attempts)==1 else route.continue_()
 page.route('**/'+chunk,fail_first);page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="map"]').tap();expect(page.locator('.city-map-panel')).to_be_visible();assert not any(chunk in r for r in req);page.locator('[data-host="wasl"]').tap();pending=opening(page);expect(pending).to_have_attribute('data-city-conversation-loading','error',timeout=30000);expect(pending.locator('[data-city-conversation-retry]')).to_be_enabled();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(page,'conversation-error-mobile.png');pending.locator('[data-city-conversation-retry]').tap();expect(page.locator('.host-chat [data-host-guide="contact"]')).to_be_visible(timeout=30000);assert len(attempts)==2;shot(page,'conversation-retry-mobile.png');page.locator('.host-chat [data-host-guide="contact"]').tap();expect(page.locator('.city-detail a[download]')).to_be_visible();assert_no_map_assets(req);assert not err,err;page.close()
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req,err=watch(page);held=[];page.route('**/'+chunk,lambda route:held.append(route));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);assert not any(chunk in r for r in req)
 stage.focus();page.keyboard.down('w');page.keyboard.down('d')
 try:expect(page.locator('.host-talk')).to_be_visible(timeout=60000)
 finally:page.keyboard.up('d');page.keyboard.up('w')
 stage.focus();page.keyboard.press('t');pending=opening(page);expect(pending).to_have_attribute('data-city-conversation-loading','loading');expect(cv).to_have_attribute('data-simulation-paused','true');page.wait_for_timeout(250);assert len(held)==1
 pos=lambda:cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance]');before=pos();page.keyboard.down('w');page.wait_for_timeout(500);page.keyboard.up('w');assert before==pos();shot(page,'conversation-loading-world.png');page.keyboard.press('Escape');expect(pending).to_have_count(0);expect(cv).to_have_attribute('data-simulation-paused','false');expect(stage).to_be_focused();held.pop().continue_();page.wait_for_timeout(700);expect(page.locator('.host-chat')).to_have_count(0)
 stage.focus();page.keyboard.press('t');expect(page.locator('.host-chat [data-host-guide="experience"]')).to_be_visible(timeout=30000);page.locator('.host-chat [data-host-close]').click();expect(cv).to_have_attribute('data-simulation-paused','false');assert not any('/models/' in r or '/api/' in r for r in req);assert not err,err;page.close()
 b.close();print('Deferred map and world conversation, actual held+cancelled, failure+retry, physical T/Escape and no stuck pause passed',flush=True)
