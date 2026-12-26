from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,time,math,json,base64,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(150)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def begin(page):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);return board,page.locator('canvas[data-city-canvas]')
def snapshot(page):
 return page.evaluate("""()=>{const svg=document.querySelector('[data-arena-radar]');if(!svg)return null;const d=svg.dataset;
  return {x:+d.playerX,z:+d.playerZ,heading:+d.heading,cx:+d.centerX,cz:+d.centerZ,radius:+d.radius,pulseRadius:+d.pulseRadius,pulse:d.pulseReady==='yes',dodge:d.dodgeReady==='yes',energy:+d.energy,stamina:+d.stamina,wave:+d.wave,phase:d.phase,
  bots:[...svg.querySelectorAll('[data-radar-bot]')].map(n=>({x:+n.dataset.x,z:+n.dataset.z,kind:n.dataset.kind,intent:n.dataset.intent,hp:+n.dataset.hp})),
  pickups:[...svg.querySelectorAll('[data-radar-pickup]')].map(n=>({x:+n.dataset.x,z:+n.dataset.z,kind:n.dataset.radarPickup}))};}""")
def dist(a,b):return math.hypot(a['x']-b['x'],a['z']-b['z'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 board,cv=begin(page);page.locator('[data-arena-relaxed]').click()
 radar=page.locator('[data-arena-radar]');expect(radar).to_be_visible(timeout=30000)
 expect(radar.locator('[data-radar-bot]')).to_have_count(5)
 expect(cv).to_have_attribute('data-arena-scenery-triangles','368')
 expect(cv).to_have_attribute('data-arena-visual-kinds',re.compile('tracker'))
 assert cv.get_attribute('data-arena-floor')=='original-local'
 expect(radar.locator('[data-radar-pickup]')).to_have_count(2)
 assert float(radar.get_attribute('data-pulse-radius'))==4.4
 epoch=cv.get_attribute('data-travel-epoch');origin=float(cv.get_attribute('data-travel-distance'))
 shot(page,'arena-radar-start.png',board)
 # Actual controller uses only the on-screen radar data and keyboard input.
 # No writes to player position, arena internals, save state or result.
 held=set();kinds=set();visibleKinds=set();waves=set();intermission=False;pulses=0;dodges=0
 deadline=time.monotonic()+210;board.focus();last=0;midshot=False
 try:
  while time.monotonic()<deadline:
   s=snapshot(page)
   if s is None:break
   waves.add(s['wave']);kinds.update(q['kind'] for q in s['bots']);visibleKinds.update(filter(None,(cv.get_attribute('data-arena-visual-kinds') or '').split(',')))
   if s['phase']=='intermission':intermission=True
   live=s['bots']
   if not midshot and s['wave']>=2 and len(live)>=3:
    shot(page,'arena-radar-wave.png',board);midshot=True;board.focus()
   nearest=min(live,key=lambda q:dist(s,q),default=None)
   if nearest and dist(s,nearest)<s['pulseRadius']-.10 and s['pulse']:
    page.keyboard.press('e');pulses+=1
   if any(q['intent']=='dash' and dist(s,q)<2.3 for q in live) and s['dodge']:
    page.keyboard.press('c');dodges+=1
   center={'x':s['cx'],'z':s['cz']}
   target=None
   if s['phase']=='intermission':target=next((q for q in s['pickups'] if q['kind']=='shield'),center)
   elif s['energy']<65:target=next((q for q in s['pickups'] if q['kind']=='energy'),None)
   if target is None:target=nearest or center
   safe=s['radius']-.85;dr=dist(center,target)
   if dr>safe:target={'x':center['x']+(target['x']-center['x'])*safe/dr,'z':center['z']+(target['z']-center['z'])*safe/dr}
   dx,dz=target['x']-s['x'],target['z']-s['z'];h=s['heading']
   right=dx*math.cos(h)-dz*math.sin(h);front=-dx*math.sin(h)-dz*math.cos(h)
   want=set()
   if dist(s,target)>.65 and (not nearest or dist(s,nearest)>2.8 or s['phase']=='intermission' or target is not nearest):
    if abs(front)>.13 and abs(front)>abs(right)*.45:want.add('w' if front>0 else 's')
    if abs(right)>.13 and abs(right)>abs(front)*.45:want.add('d' if right>0 else 'a')
   for k in held-want:page.keyboard.up(k)
   for k in want-held:page.keyboard.down(k)
   held=want
   if s['wave']!=last:
    print('Actual arena wave',s['wave'],'energy',s['energy'],'radar markers',len(live),flush=True);last=s['wave']
   page.wait_for_timeout(120)
 finally:
  for k in held:page.keyboard.up(k)
 hud=page.locator('.city-arena-hud')
 # The HUD is the actual end-result display. Capture and assert the won state.
 expect(hud).to_have_attribute('data-arena-status','won',timeout=15000)
 print('Arena HUD:',hud.inner_text(),flush=True)
 assert waves=={1,2,3} and len(kinds)==4 and visibleKinds==kinds and intermission
 assert cv.get_attribute('data-travel-epoch')==epoch and float(cv.get_attribute('data-travel-distance'))>origin+3 and pulses>=3
 best=int(page.evaluate("localStorage.getItem('amk-arena-best')||0"));assert best>=1000
 assert not errs,errs;assert not any('/models/' in u for u in req);assert midshot
 shot(page,'arena-radar-win.png',board)
 # Read the real result, not the count of attempted keyboard gestures.
 report=hud.locator('[data-arena-report]');expect(report).to_be_visible();report.locator('summary').click();expect(report).to_have_attribute('open','')
 def stat(name):return report.locator('[data-arena-stat="'+name+'"]').inner_text().strip()
 effective,accepted=map(int,stat('pulses').split('/'));assert 0<effective<=accepted<=pulses
 assert stat('cleared')=='21/21';assert int(stat('accuracy').strip('%'))==math.floor(100*effective/accepted+.5)
 assert int(stat('dodges'))<=dodges
 recorded=page.evaluate("JSON.parse(localStorage.getItem('amk-arena-best-by-difficulty-v1'))")
 assert recorded=={'standard':0,'relaxed':best},recorded
 expect(hud.locator('[data-arena-mode-best="relaxed"]')).to_have_text(str(best))
 expect(hud.locator('[data-arena-retry="relaxed"]')).to_be_visible()
 tip=report.locator('[data-arena-tip]');expect(tip).to_be_visible();expected_tip='timing' if effective*2<accepted else 'recharge' if int(stat('damage'))>0 and int(stat('pickups'))==0 else 'complete';expect(tip).to_have_attribute('data-arena-tip',expected_tip);tip.scroll_into_view_if_needed();shot(page,'arena-report-tip.png',board)
 report.scroll_into_view_if_needed();shot(page,'arena-report-win.png',board)
 result={name:stat(name) for name in ['pulses','accuracy','cleared','dodges','pickups','damage','shields','time']}
 (OUT/'arena-report-result.json').write_text(json.dumps({'waves':sorted(waves),'actualResult':result,'tip':expected_tip,'attemptedPulses':pulses,'attemptedDodges':dodges,'categoryBests':recorded,'travelMetres':float(cv.get_attribute('data-travel-distance'))-origin},indent=2))
 # Resize the same real completed run to a portrait viewport, ensuring the
 # report can be scrolled and no horizontal overflow occurs.
 page.set_viewport_size({'width':390,'height':844});board.scroll_into_view_if_needed()
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 report.locator('[data-arena-stat="accuracy"]').scroll_into_view_if_needed();shot(page,'arena-report-portrait.png',board)
 expect(report.locator('[data-arena-stat="cleared"]')).to_have_text('21/21');tip.scroll_into_view_if_needed();expect(tip).to_have_attribute('data-arena-tip',expected_tip);shot(page,'arena-report-tip-portrait.png',board)
 page.set_viewport_size({'width':1280,'height':900});hud.locator('[data-arena-switch="standard"]').click();expect(hud).to_have_attribute('data-arena-status','playing')
 expect(hud.locator('[data-arena-mode-best="standard"]')).to_have_text('0');expect(report).to_have_count(0)
 hud.get_by_role('button',name='مغادرة الساحة').click();expect(hud).to_have_count(0)
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-arena-best-by-difficulty-v1'))")==recorded
 page.reload(wait_until='domcontentloaded');assert int(page.evaluate("localStorage.getItem('amk-arena-best')||0"))==best
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-arena-best-by-difficulty-v1'))")==recorded
 print('Actual completed-run report',result,'isolated mode records',recorded,flush=True)
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mr=[];mobile.on('request',lambda r:mr.append(r.url));mb,mc=begin(mobile);mobile.locator('[data-arena-relaxed]').tap();mrdr=mobile.locator('[data-arena-radar]');expect(mrdr).to_be_visible(timeout=30000)
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');expect(mrdr.locator('[data-radar-bot]')).to_have_count(5)
 shot(mobile,'arena-radar-mobile.png',mb);assert not any('/models/' in u for u in mr);mobile.close()
 hd=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 hd.goto(BASE+'/ar/',wait_until='domcontentloaded');hd.locator('[data-city-start="hd"]').click(timeout=90000)
 hb=hd.locator('.city-stage');expect(hb).to_have_attribute('data-city-mode','world',timeout=90000);hc=hd.locator('canvas[data-city-canvas]')
 expect(hc).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 hd.locator('[data-arena-relaxed]').click();expect(hd.locator('[data-arena-radar]')).to_be_visible(timeout=30000);expect(hc).to_have_attribute('data-arena-visual-kinds',re.compile('tracker'))
 shot(hd,'arena-art-hd-start.png',hb);hd.close();b.close()
