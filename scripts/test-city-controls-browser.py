from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1280,900']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def pos(cv):return (float(cv.get_attribute('data-player-x')),float(cv.get_attribute('data-player-z')))
def physical(page,code,key,vk,hold=0):
 c=page.context.new_cdp_session(page)
 c.send('Input.dispatchKeyEvent',{'type':'keyDown','key':key,'code':code,'windowsVirtualKeyCode':vk})
 if hold:page.wait_for_timeout(hold)
 c.send('Input.dispatchKeyEvent',{'type':'keyUp','key':key,'code':code,'windowsVirtualKeyCode':vk})
 c.detach()
def focused(stage):expect(stage).to_be_focused(timeout=20000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},reduced_motion='reduce');errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda e:requests.append(e.url))
 page.goto(BASE+'/ar/',wait_until='networkidle');stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]')
 held=[];page.route('**/_next/static/chunks/*.js',lambda route:held.append(route))
 page.locator('[data-city-start="lite"]').click()
 loader=page.locator('[data-arrival-mode="loading"]');expect(loader).to_be_visible(timeout=12000)
 r=loader.bounding_box();assert r and r['y']<=1 and r['height']>=899,r
 shot(page,'loading-desktop.png');assert held
 for route in held:route.continue_()
 page.unroute('**/_next/static/chunks/*.js')
 expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);focused(stage)
 # No manual click/focus after choosing quality. Physical Arabic layout works.
 physical(page,'KeyF','ب',70);expect(cv).to_have_attribute('data-player-mode','driving')
 physical(page,'KeyF','ب',70);expect(cv).to_have_attribute('data-player-mode','walking')
 moved=[]
 for code,key,vk in [('KeyW','ص',87),('KeyA','ش',65),('KeyS','س',83),('KeyD','ي',68)]:
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');focused(stage)
  a=pos(cv);physical(page,code,key,vk,1300);print(code,'from',a,'to',pos(cv),'focus',stage.evaluate('(e)=>document.activeElement===e'),'blocked',cv.get_attribute('data-path-blocked'),flush=True);page.wait_for_function("arg=>{let d=document.querySelector('canvas[data-city-canvas]').dataset;return Math.hypot(+d.playerX-arg[0],+d.playerZ-arg[1])>.30}",arg=list(a),timeout=20000)
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=20000);z=pos(cv);moved.append((code,a,z))
 print('Arabic physical F enter/exit & WASD movement from initial focus',moved,flush=True)
 page.locator('[data-scenery="garden"]').click();focused(stage);expect(page.locator('[data-city-vehicle-toggle]')).to_contain_text('استدع')
 physical(page,'KeyF','ب',70);expect(page.locator('.city-toast')).to_contain_text('لا توجد مساحة آمنة')
 expect(cv).to_have_attribute('data-player-mode','walking')
 print('F in pedestrian-only garden reports blocked rather than silently failing',flush=True)
 page.locator('[data-scenery="bridge"]').click();expect(cv).to_have_attribute('data-player-x','3.40');focused(stage);expect(page.locator('[data-city-vehicle-toggle]')).to_contain_text('استدع')
 physical(page,'KeyF','ب',70);expect(page.locator('[data-city-vehicle-toggle]')).to_contain_text('اركب')
 expect(cv).to_have_attribute('data-player-mode','walking')
 physical(page,'KeyF','ب',70);expect(cv).to_have_attribute('data-player-mode','driving')
 physical(page,'KeyF','ب',70);expect(cv).to_have_attribute('data-player-mode','walking')
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');focused(stage)
 print('F summons from far, second presses enter and exit',flush=True)
 # Clicking graphics switches actual engine tier and returns keyboard focus.
 page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-quality-tier','balanced');focused(stage)
 assert page.locator('[data-city-graphics-status]').is_visible()
 page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-quality-tier','hd');focused(stage)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
 expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000)
 expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','ready',timeout=60000)
 shot(page,'graphics-hd.png')
 page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-quality-tier','lite');focused(stage)
 # Verify native fullscreen or actual viewport fallback and canvas sizing.
 page.locator('[data-city-fullscreen-toggle]').click();full=page.locator('.city-experience')
 expect(full).to_have_attribute('data-city-fullscreen-mode',__import__('re').compile('native|expanded'),timeout=20000)
 expect(page.locator('[data-city-fullscreen-toggle]')).to_have_attribute('aria-pressed','true');focused(stage)
 page.wait_for_timeout(1000)
 box=full.bounding_box();dims=page.evaluate("({w:innerWidth,h:innerHeight})")
 assert box and abs(box['width']-dims['w'])<=3 and abs(box['height']-dims['h'])<=3,(box,dims)
 sb=stage.bounding_box();assert sb and abs(sb['y']+sb['height']-dims['h'])<=3,(sb,dims)
 shot(page,'fullscreen.png')
 page.locator('[data-city-fullscreen-toggle]').click();expect(full).to_have_attribute('data-city-fullscreen-mode','none');focused(stage)
 print('Quality actual Lite→Balanced→HD (4 PBR maps, car/avatar)→Lite; fullscreen dims and restored focus',flush=True)
 assert not errors,errors;page.close()
 # Deliberately denied native fullscreen = visible functional fallback. Mobile loader covers viewport.
 mob=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');mob.add_init_script("HTMLElement.prototype.requestFullscreen=function(){return Promise.reject(new Error('test denial'))}")
 mob.goto(BASE+'/ar/',wait_until='networkidle');pending=[];mob.route("**/_next/static/chunks/*.js",lambda r:pending.append(r))
 mob.locator('[data-city-start="lite"]').tap();l=mob.locator('[data-arrival-mode="loading"]');expect(l).to_be_visible(timeout=12000)
 expect(mob.locator('[data-loading-stage="engine"]')).to_be_visible();box=l.bounding_box();assert box and box['y']<=1 and box['height']>=843,box
 shot(mob,'loading-mobile.png');assert pending
 for route in pending:route.continue_()
 mob.unroute("**/_next/static/chunks/*.js")
 st=mob.locator('.city-stage');expect(st).to_have_attribute('data-city-mode','world',timeout=90000)
 mob.locator('[data-city-fullscreen-toggle]').tap();exp=mob.locator('.city-experience');expect(exp).to_have_attribute('data-city-fullscreen-mode','expanded')
 r=exp.bounding_box();assert r and abs(r['width']-390)<=3 and abs(r['height']-844)<=3,r
 sr=st.bounding_box();assert sr and abs(sr['y']+sr['height']-844)<=3,sr
 expect(mob.locator('[data-city-vehicle-toggle]')).to_be_visible();shot(mob,'fullscreen-mobile-fallback.png')
 mob.locator('[data-city-vehicle-toggle]').tap();expect(mob.locator('canvas[data-city-canvas]')).to_have_attribute('data-player-mode','driving')
 mob.locator('[data-city-fullscreen-toggle]').tap();expect(exp).to_have_attribute('data-city-fullscreen-mode','none')
 assert mob.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 print('Mobile visible loader, deliberate native denial fallback, real touch F and exit',flush=True);mob.close();b.close()
