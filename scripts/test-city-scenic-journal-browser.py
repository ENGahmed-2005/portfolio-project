from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def pos(cv):return tuple(float(cv.get_attribute('data-player-'+a)) for a in ['x','z'])
def begin(page,path='/ar/'):
 page.goto(BASE+path,wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);return board,page.locator('canvas[data-city-canvas]')
def contrast_check(page):
 values=page.locator('[data-journal-stop]').evaluate_all("""els=>els.map(e=>{const color=v=>v.match(/[0-9.]+/g).slice(0,3).map(Number);const bgOf=e=>{for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n).backgroundColor;if(c!=='rgba(0, 0, 0, 0)'&&c!=='transparent')return c}return 'rgb(255,255,255)'};const lum=v=>color(v).map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);const fg=getComputedStyle(e).color,bg=bgOf(e.closest('button'));const a=lum(fg),b=lum(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)})""")
 assert min(values)>=4.5,values
 print('Journal labels minimum contrast',round(min(values),2),flush=True)
def journal_visible(page):
 page.wait_for_function("""()=>{const j=document.querySelector('[data-city-scenic-journal]'),p=document.querySelector('.city-map-panel'),h=p?.querySelector('.city-panel-head');if(!j||!h||!p)return false;const r=j.getBoundingClientRect(),a=p.getBoundingClientRect(),b=h.getBoundingClientRect();return p.scrollTop>10&&r.top>=b.bottom-2&&r.bottom<a.bottom-4}""",timeout=15000)
def guide(page,id,touch=False):
 act=lambda loc: loc.tap() if touch else loc.click()
 act(page.locator('[data-city-open-scenic-guide]'))
 d=page.locator('[data-city-scenic-directory]');expect(d).to_have_attribute('open','');act(d.locator('[data-city-map-scenic-guide="'+id+'"]'))
 hud=page.locator('.city-route-hud');expect(hud).to_be_visible();return hud
def walk(page,board,key,js):
 board.focus()
 print('INPUT_START',key,page.locator('canvas[data-city-canvas]').evaluate('(c)=>({active:c.dataset.simulationActive,paused:c.dataset.simulationPaused,x:c.dataset.playerX,z:c.dataset.playerZ,hidden:document.hidden,rect:c.getBoundingClientRect().toJSON()})'),flush=True)
 page.evaluate("""()=>{window.amkInputTrace=[];for(const k of ['keydown','keyup','focusin','focusout'])document.addEventListener(k,e=>{window.amkInputTrace.push({event:k,key:e.key,target:e.target.className,time:performance.now()})},{capture:true,once:false});window.addEventListener('keydown',e=>window.amkInputTrace.push({event:'bubble',key:e.key,prevented:e.defaultPrevented}),{once:true})}""")
 page.keyboard.down(key)
 try:page.wait_for_function(js,timeout=60000)
 except Exception:
  print('MOVEMENT TIMEOUT',key,page.locator('canvas[data-city-canvas]').evaluate('(e)=>({...e.dataset})'),page.evaluate('window.amkInputTrace.slice(-20)'),flush=True)
  shot(page,'movement-timeout.png')
  raise
 finally:page.keyboard.up(key)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 board,cv=begin(page);page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00');initial=pos(cv)
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 assert page.evaluate("localStorage.getItem('amk-city-scenic-journal-v1')") is None
 hud=guide(page,'commons');expect(hud).to_have_attribute('data-route-status','active',timeout=45000);assert pos(cv)==initial,'guide must not move the player'
 expect(hud).to_contain_text('ساحة الاستراحة');assert page.locator('[data-local-route-line]').count()==1
 shot(page,'route-start.png')
 walk(page,board,'ArrowRight',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)>=-56.2")
 walk(page,board,'ArrowUp',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)>=52.9")
 expect(hud).to_have_attribute('data-route-status','arrived',timeout=30000);expect(hud).to_contain_text('استمتع بالوجهة');expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000);at=pos(cv);assert at!=initial
 shot(page,'physical-arrival.png');board.focus();page.keyboard.press('e');expect(hud).to_have_count(0)
 assert pos(cv)==at and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before,('no teleport, visit or reward on scenic completion',at,pos(cv),before,page.evaluate("localStorage.getItem('amk-city-progress-v2')"))
 expect(page.locator('canvas[data-city-canvas]')).to_have_attribute('data-player-mode','walking')
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-scenic-journal-v1'))")==['commons']
 page.locator('[data-city-open-scenic-guide]').click()
 directory=page.locator('[data-city-scenic-directory]');expect(directory.locator('[data-city-scenic-journal]')).to_have_attribute('data-city-scenic-journal','1')
 expect(directory.locator('[data-journal-stop="commons"]')).to_have_attribute('data-recorded','yes')
 assert directory.locator('[data-journal-stop="memory"]').count()==0
 journal_visible(page);contrast_check(page);shot(page,'journal-recorded.png')
 directory.locator('[data-journal-stop="commons"]').scroll_into_view_if_needed();shot(page,'journal-commons-row.png')
 page.get_by_role('button',name='أغلق الخريطة').click()
 # Immediate route at a quickly visited stop must not make a new record.
 page.locator('[data-scenery="market"]').click();hud=guide(page,'market')
 expect(hud).to_have_attribute('data-route-status','arrived',timeout=60000)
 board.focus();page.keyboard.press('e');expect(hud).to_have_count(0)
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-scenic-journal-v1'))")==['commons']
 # Quick mode remains explicit and route cancellation retains the current position.
 page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00')
 hud=guide(page,'market');expect(hud).to_have_attribute('data-route-status','active',timeout=45000);at=pos(cv);hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0);assert pos(cv)==at
 # In-world map is also usable while fullscreen (the lower strip is hidden).
 page.get_by_role('button',name='ملء الشاشة').click();page.wait_for_function('Boolean(document.fullscreenElement)',timeout=15000)
 page.locator('.city-mini').click();directory=page.locator('[data-city-scenic-directory]');expect(directory).to_be_visible()
 if directory.get_attribute('open') is None:directory.locator('summary').click()
 directory.locator('[data-city-map-scenic-guide="garage"]').click();expect(hud).to_have_attribute('data-route-status','active',timeout=45000)
 assert page.evaluate('Boolean(document.fullscreenElement)');shot(page,'fullscreen-scenic-guide.png')
 hud.get_by_role('button',name='إلغاء المسار').click();page.get_by_role('button',name='ملء الشاشة').click();page.wait_for_function('!document.fullscreenElement')
 # Driving from the workshop: route does not warp, and exiting the car
 # re-plans the very same scenic destination on foot.
 page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving');car=pos(cv)
 hud=guide(page,'commons');expect(hud).to_have_attribute('data-route-status',re.compile('active|arrived'),timeout=45000);expect(hud).to_contain_text('قيادة');assert pos(cv)==car
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');expect(hud).to_contain_text('مشياً',timeout=45000);expect(hud).to_contain_text('ساحة الاستراحة');expect(hud).to_have_attribute('data-route-status',re.compile('active|arrived'),timeout=45000)
 hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0)
 # Explicitly choosing a scenic guide ends an active passport circuit.
 passport=page.locator('.city-courier-hud');passport.get_by_role('button',name='ابدأ الجولة').click();expect(passport).to_have_attribute('data-courier-state','active')
 hud=guide(page,'commons');expect(passport).to_have_attribute('data-courier-state','idle');expect(hud).to_contain_text('ساحة الاستراحة')
 expect(hud).to_have_attribute('data-route-status',re.compile('active|arrived'),timeout=45000);hud.get_by_role('button',name='إلغاء المسار').click()
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-scenic-journal-v1'))")==['commons']
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('[data-city-open-scenic-guide]').click();expect(page.locator('[data-city-scenic-journal]')).to_have_attribute('data-city-scenic-journal','1')
 expect(page.locator('[data-journal-stop="commons"]')).to_have_attribute('data-recorded','yes')
 page.get_by_role('button',name='أغلق الخريطة').click();page.once('dialog',lambda d:d.accept());page.get_by_role('button',name='إعادة تقدم اللعبة').click()
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-scenic-journal-v1'))")==[]
 assert not errors,errors;assert not any('/models/' in u or '/api/' in u for u in req);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion='reduce');errors=[];req=[];mobile.on('pageerror',lambda e:errors.append(str(e)));mobile.on('request',lambda r:req.append(r.url));board,cv=begin(mobile,'/')
 mobile.locator('[data-scenery="commons"]').tap();expect(cv).to_have_attribute('data-player-x','53.00');at=pos(cv)
 hud=guide(mobile,'commons',True);expect(hud).to_have_attribute('data-route-status','arrived',timeout=45000);expect(hud).to_contain_text('Creative commons');assert pos(cv)==at
 shot(mobile,'mobile-arrival.png');hud.get_by_role('button',name='Finish').tap();expect(hud).to_have_count(0);assert pos(cv)==at
 assert mobile.evaluate("localStorage.getItem('amk-city-scenic-journal-v1')") is None
 mobile.locator('[data-city-open-scenic-guide]').tap();expect(mobile.locator('[data-city-scenic-journal]')).to_have_attribute('data-city-scenic-journal','0');journal_visible(mobile);contrast_check(mobile);shot(mobile,'mobile-journal.png')
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 assert not errors,errors;assert not any('/models/' in u or '/api/' in u for u in req)
 b.close();print('Actual journal: one physical arrival, no quick-arrival record, survives reload, reset, no memory badge or story XP, cancellation and English touch zero count; no model/API requests.',flush=True)
