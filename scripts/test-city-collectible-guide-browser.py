from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,math,json,re,time,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def start(page,lang='ar'):
 page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click()
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 return board,page.locator('canvas[data-city-canvas]')
def progress(page):
 return page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}')")
def pos(cv):return (float(cv.get_attribute('data-player-x')),float(cv.get_attribute('data-player-z')))
def distance(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def phase(hud,v):expect(hud).to_have_attribute('data-route-status',v,timeout=45000)
def panel(page):page.locator('.city-mini').click();expect(page.locator('.city-map-panel')).to_be_visible()
def clickguide(page,prefix):
 choice=page.locator('[data-collectible-guide^="'+prefix+':"]');expect(choice).to_be_visible();item=choice.get_attribute('data-collectible-guide');choice.click();return item
def follow_cache(page,board,cv,hud,limit=80):
 # Read rendered route points and real player heading; steer only through keyboard.
 deadline=time.monotonic()+limit;held=set();steps=0
 board.focus()
 try:
  while time.monotonic()<deadline:
   if hud.get_attribute('data-route-status')=='arrived':return steps
   phase(hud,'active')
   d=page.evaluate("()=>{const c=document.querySelector('canvas[data-city-canvas]'),p=document.querySelector('.city-mini [data-local-route-line]');return {x:+c.dataset.playerX,z:+c.dataset.playerZ,h:+c.dataset.playerHeading,d:p?.getAttribute('d')}}")
   if not d['d']:page.wait_for_timeout(100);continue
   nums=[float(x) for x in re.findall(r'-?\d+(?:\.\d+)?',d['d'])];pp=list(zip(nums[::2],nums[1::2]));here=(d['x'],d['z'])
   # First remaining point with physical distance; near short routes direct.
   point=pp[-1] if len(pp)<=2 else next((x for x in pp[1:] if distance(x,here)>1.3),pp[-1])
   dx,dz=point[0]-here[0],point[1]-here[1]
   right=dx*math.cos(d['h'])-dz*math.sin(d['h']);front=-dx*math.sin(d['h'])-dz*math.cos(d['h'])
   wanted=set()
   if abs(front)>.22 and abs(front)>abs(right)*.42:wanted.add('w' if front>0 else 's')
   if abs(right)>.22 and abs(right)>abs(front)*.42:wanted.add('d' if right>0 else 'a')
   for k in held-wanted:page.keyboard.up(k)
   for k in wanted-held:page.keyboard.down(k)
   held=wanted;steps+=1;page.wait_for_timeout(180)
  raise AssertionError("cache not reached: "+str(pos(cv)))
 finally:
  for k in held:page.keyboard.up(k)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 board,cv=start(page);expect(cv).to_have_attribute('data-player-z','89.00');origin=pos(cv)
 panel(page);expect(page.locator('[data-collectible-guide="chip:f13"]')).to_be_visible();expect(page.locator('[data-collectible-guide="cache:c01"]')).to_be_visible();shot(page,'nearby-selector.png')
 assert clickguide(page,'chip')=='chip:f13';hud=page.locator('.city-route-hud');phase(hud,'active');expect(hud).to_contain_text('شريحة كود');assert distance(pos(cv),origin)<.2
 assert not progress(page).get('collected',[]);shot(page,'chip-guided.png')
 # Cancel without acquiring anything; then restart and walk to the actual chip.
 hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0);assert not progress(page).get('collected',[])
 panel(page);assert clickguide(page,'chip')=='chip:f13';phase(hud,'active');board.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').collected?.includes('f13')",timeout=30000)
 finally:page.keyboard.up('w')
 expect(hud).to_have_count(0);expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
 p1=progress(page);assert p1.get('collected')==['f13'] and not p1.get('destroyed') and not p1.get('visited') and not p1.get('completed'),p1
 assert distance(pos(cv),origin)>2.5;expect(page.locator('[data-local-chip="f13"]')).to_have_count(0);shot(page,'chip-earned.png')
 panel(page);assert page.locator('[data-collectible-guide="chip:f13"]').count()==0;assert clickguide(page,'cache')=='cache:c01';phase(hud,'active');expect(hud).to_contain_text('صندوق كود');shot(page,'cache-guided.png')
 before_cache=pos(cv);steps=follow_cache(page,board,cv,hud);expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000);phase(hud,'arrived')
 assert distance(pos(cv),before_cache)>1 and distance(pos(cv),(3.8,87))<2.4, pos(cv)
 shot(page,'cache-arrival.png');hud.get_by_role('button',name='افتح الصندوق').click();expect(hud).to_have_count(0)
 page.wait_for_function("()=>JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').destroyed?.includes('c01')")
 p2=progress(page);assert p2.get('collected')==['f13'] and p2.get('destroyed')==['c01'] and not p2.get('completed') and not p2.get('visited'),p2
 expect(page.locator('[data-local-cache="c01"]')).to_have_count(0);expect(page.locator('.city-toast')).to_contain_text('صندوق الكود');expect(page.locator('.city-next-story')).to_have_count(0);shot(page,'cache-earned.png');expect(page.locator('.city-next-story')).to_be_visible(timeout=5000)
 panel(page);assert page.locator('[data-collectible-guide="cache:c01"]').count()==0;page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click()
 page.locator('[data-scenery="memory"]').click();panel(page);expect(page.locator('[data-collectible-guide]')).to_have_count(0);expect(page.locator('.city-collectible-guide')).to_contain_text('عُد إلى المدينة العادية');shot(page,'quiet-no-guidance.png');page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click()
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(cv).to_have_attribute('data-player-z','89.00',timeout=90000);assert progress(page).get('collected')==['f13'] and progress(page).get('destroyed')==['c01']
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving');carpos=pos(cv);panel(page);clickguide(page,'cache');phase(hud,'active');expect(hud).to_contain_text('قيادة');assert distance(pos(cv),carpos)<.3;shot(page,'cache-driving-route.png');hud.get_by_role('button',name='إلغاء المسار').click()
 page.locator('[data-arena-relaxed]').click();expect(page.locator('[data-arena-radar]')).to_be_visible(timeout=30000);panel(page);expect(page.locator('[data-collectible-guide]')).to_have_count(0)
 assert not err,err;assert not any('/models/' in u for u in req),req
 print('Actual chip +25 and cache +40 only once; cache walk steps',steps,'progress',p2,'quiet and arena excluded; driving plan, persisted pickup and cancels verified',flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');mreq=[];mobile.on('request',lambda r:mreq.append(r.url));board,cv=start(mobile,'en');mobile.locator('.city-mini').tap();choice=mobile.locator('[data-collectible-guide="chip:f13"]');expect(choice).to_be_visible();assert choice.evaluate('e=>e.getBoundingClientRect().height')>=44;assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');mobile.wait_for_timeout(350);shot(mobile,'mobile-collectible-selector.png')
 choice.tap();hud=mobile.locator('.city-route-hud');phase(hud,'active');shot(mobile,'mobile-collectible-guidance.png');hud.get_by_role('button',name='Cancel route').tap();expect(hud).to_have_count(0);assert not any('/models/' in u for u in mreq);print('Portrait touch selector and cancel verified',flush=True);mobile.close()
 hd=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');hd.goto(BASE+'/ar/',wait_until='domcontentloaded');hd.locator('[data-city-start="hd"]').click();hb=hd.locator('.city-stage');hc=hd.locator('canvas[data-city-canvas]');expect(hb).to_have_attribute('data-city-mode','world',timeout=90000);expect(hc).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 panel(hd);assert clickguide(hd,'chip')=='chip:f13';hh=hd.locator('.city-route-hud');phase(hh,'active');shot(hd,'hd-chip-guided.png')
 hb.focus();hd.keyboard.down('w')
 try:hd.wait_for_function("()=>JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').collected?.includes('f13')",timeout=120000)
 finally:hd.keyboard.up('w')
 expect(hh).to_have_count(0);assert progress(hd).get('collected')==['f13'];shot(hd,'hd-chip-earned.png');print('Actual HD chip physically acquired; guidance cleared',flush=True);hd.close();b.close()
