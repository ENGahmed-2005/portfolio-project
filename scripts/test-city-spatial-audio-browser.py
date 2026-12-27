from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
# Observe actual browser Web Audio objects/targets (not a simulated audio graph).
# The optional analyser tap is parallel and connected only to zero output gain.
PROBE=r"""
(() => {
 const Original=window.AudioContext||window.webkitAudioContext;
 if(!Original)return;
 const contexts=[],gains=[],pan=[],targets={},schedules=[],refs=new WeakMap();
 const proto=Original.prototype,originalGain=proto.createGain,originalPan=proto.createStereoPanner;
 const add=(param,id)=>refs.set(param,id);
 proto.createGain=function(){const n=originalGain.call(this),id='g'+gains.length;gains.push(n);add(n.gain,id);return n};
 if(typeof originalPan==='function')proto.createStereoPanner=function(){const n=originalPan.call(this),id='p'+pan.length;pan.push(n);add(n.pan,id);return n};
 const original=AudioParam.prototype.setTargetAtTime;
 AudioParam.prototype.setTargetAtTime=function(value,time,constant){
   const id=refs.get(this);if(id){targets[id]=value;if(schedules.length<20000)schedules.push({id,value,constant});}
   return original.call(this,value,time,constant)
 };
 window.AudioContext=class extends Original { constructor(...args){super(...args);contexts.push(this)} };
 const meters={};
 window.__citySoundProbe={
   read(){return {contexts:contexts.length,states:contexts.map(c=>c.state),gains:gains.length,panners:pan.length,targets:{...targets},panValues:pan.map(n=>n.pan.value),gainValues:gains.slice(0,12).map(n=>n.gain.value),schedules:schedules.length}},
   attachMeters(which='water'){
     const index=which==='water'?1:0;
     if(meters[which]||!pan[index]||!contexts[0])return false;
     const c=contexts[0],split=c.createChannelSplitter(2),sink=originalGain.call(c);sink.gain.value=0;sink.connect(c.destination);pan[index].connect(split);
     meters[which]=[0,1].map(i=>{const a=c.createAnalyser();a.fftSize=4096;split.connect(a,i);a.connect(sink);return a});return true;
   },
   rms(which='water'){return meters[which]?.map(a=>{const v=new Float32Array(a.fftSize);a.getFloatTimeDomainData(v);return Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length)})??[];},
   async peak(which,ms){const high=[0,0],until=performance.now()+ms;let samples=0;
     while(performance.now()<until){const r=this.rms(which);for(let i=0;i<2;i++)high[i]=Math.max(high[i],r[i]||0);samples++;await new Promise(r=>setTimeout(r,40));}
     return {high,samples};
   }
 };
 if(window.__cityTestCentered)Object.defineProperty(proto,'createStereoPanner',{value:undefined,writable:true,configurable:true});
})()
"""
def read(page):return page.evaluate("window.__citySoundProbe.read()")
def cvstate(cv):return cv.evaluate("e=>({x:+e.dataset.playerX,z:+e.dataset.playerZ,heading:+e.dataset.playerHeading,travel:+e.dataset.travelDistance,mode:e.dataset.playerMode})")
def wait_audio(page,expr,timeout=45000):
 page.wait_for_function("()=>{const a=window.__citySoundProbe?.read();return a&&("+expr+")}",timeout=timeout)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
def capture(page,cv,name):
 a=read(page);data={'world':cvstate(cv),'state':a['states'],'targets':{k:a['targets'].get(k) for k in ['g0','g1','g2','g3','g4','g5','g6','g7','p0','p1']},'panValues':a['panValues'],'waterRMS':page.evaluate("window.__citySoundProbe.rms()")}
 print(name,data,flush=True);return data
def open_world(page):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded')
 expect(page.locator('[data-city-start="lite"]')).to_be_enabled(timeout=90000)
 assert read(page)['contexts']==0
 page.locator('[data-city-start="lite"]').click()
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');wait_audio(page,"a.contexts===1&&a.states[0]==='running'&&a.targets.g0===.52")
 return board,cv
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);result={}
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');page.add_init_script(PROBE);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 board,cv=open_world(page);assert read(page)['panners']==3
 page.get_by_role('button',name='مستويات الصوت').click()
 mixer=page.locator('.city-mixer');status=mixer.locator('[data-city-sound-state]')
 def open_mixer():
  if not mixer.is_visible():page.get_by_role('button',name='مستويات الصوت').click()
  expect(mixer).to_be_visible()
 def close_mixer():
  if mixer.is_visible():page.get_by_role('button',name='مستويات الصوت').click()
  expect(mixer).to_have_count(0)

 board.scroll_into_view_if_needed()
 expect(status).to_have_attribute('data-city-sound-state','active',timeout=60000);expect(status).to_have_attribute('data-sound-mix','stereo')
 # Actual scenic relocation is user-facing and does not inject game state.
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(cv).to_have_attribute('data-player-z','44.00')
 wait_audio(page,"a.states[0]==='running'&&a.targets.g7>.9&&Math.abs(a.targets.p1)<.08&&a.targets.g3===0")
 assert page.evaluate("window.__citySoundProbe.attachMeters('water')")
 # The mixer intentionally captures focus and blocks gameplay keys. Close it for real movement.
 close_mixer();board.focus()
 for _ in range(5):page.keyboard.press('q')
 wait_audio(page,"a.targets.p1<-.65&&a.targets.g7>.9")
 page.wait_for_timeout(1250);result['waterLeft']=capture(page,cv,'water left')
 l,r=result['waterLeft']['waterRMS'];assert l>0.001 and l>r*1.6,(l,r)
 open_mixer();mixer.scroll_into_view_if_needed();shot(page,'water-mixer.png');close_mixer();board.scroll_into_view_if_needed()
 board.focus()
 for _ in range(10):page.keyboard.press('r')
 wait_audio(page,"a.targets.p1>.65&&a.targets.g7>.9")
 page.wait_for_timeout(1250);result['waterRight']=capture(page,cv,'water right')
 l,r=result['waterRight']['waterRMS'];assert r>0.001 and r>l*1.6,(l,r)
 # Independent nature mute controls its bus and the water distance gain.
 open_mixer();mixer.get_by_label('طبيعة').uncheck();board.scroll_into_view_if_needed();wait_audio(page,"a.targets.g2===0&&a.targets.g7===0&&a.targets.g1===.61&&a.targets.g0===.52")
 page.wait_for_timeout(1600);result['natureMuted']=capture(page,cv,'nature muted')
 assert max(result['natureMuted']['waterRMS'])<.002
 mixer.get_by_label('طبيعة').check();board.scroll_into_view_if_needed();wait_audio(page,"a.targets.g2===.51&&a.targets.g7>.9")
 mixer.get_by_label('موسيقى').uncheck();board.scroll_into_view_if_needed();wait_audio(page,"a.targets.g1===0&&a.targets.g2===.51&&a.targets.g7>.9")
 result['musicMuted']=capture(page,cv,'music muted')
 # Visit an actual workstation; stereo keyboard source follows its kiosk.
 page.get_by_role('button',name='انتقال سريع إلى بداية الرحلة').click();expect(cv).to_have_attribute('data-player-x','-7.00');expect(cv).to_have_attribute('data-player-z','34.00')
 wait_audio(page,"a.targets.g3>.6&&a.targets.g7>.1&&a.targets.g7<.65")
 close_mixer();board.focus()
 for _ in range(5):page.keyboard.press('q')
 wait_audio(page,"a.targets.p0<-.6&&a.targets.g3>.6")
 assert page.evaluate("window.__citySoundProbe.attachMeters('typing')")
 page.wait_for_timeout(850)
 result['stationNear']=capture(page,cv,'station near')
 result['typingPeak']=page.evaluate("window.__citySoundProbe.peak('typing',3000)")
 L,R=result['typingPeak']['high'];assert L>.001 and L>R*1.6,(L,R)
 print('actual typing peak',result['typingPeak'],flush=True)
 # Walk east away from the workstation with real keyboard input. Keep the
 # tested pose short to avoid any assumption about a second station.
 board.focus();page.keyboard.down('d')
 try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX>-2.9",timeout=90000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=45000)
 near=result['stationNear']['targets']['g3'];wait_audio(page,f"a.targets.g3<{near-.07}&&a.targets.g3>0")
 result['stationAway']=capture(page,cv,'station moved away');assert result['stationAway']['world']['travel']>result['stationNear']['world']['travel']+3
 board.scroll_into_view_if_needed();shot(page,'station-movement.png')
 open_mixer();mixer.get_by_label('مؤثرات').uncheck();board.scroll_into_view_if_needed();wait_audio(page,"a.targets.g3===0&&a.targets.g4===0&&a.targets.g5===0&&a.targets.g6===0&&a.targets.g2===.51")
 result['effectsMuted']=capture(page,cv,'effects muted')
 page.wait_for_timeout(1000)
 result['typingMutedPeak']=page.evaluate("window.__citySoundProbe.peak('typing',1200)")
 assert max(result['typingMutedPeak']['high'])<.0002,result['typingMutedPeak']
 print('actual typing muted peak',result['typingMutedPeak'],flush=True)
 mixer.get_by_label('مؤثرات').check();board.scroll_into_view_if_needed();wait_audio(page,"a.targets.g3>0")
 # Water becomes inaudible at an actual inland scenic destination, with
 # nature still enabled. This is not just a mute switch.
 page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00')
 wait_audio(page,"a.targets.g7===0&&a.targets.g2===.51&&a.targets.g3>0")
 page.wait_for_timeout(1600)
 result['waterInland']=capture(page,cv,'water inland')
 assert max(result['waterInland']['waterRMS'])<.002
 # Real Photo UI must suspend existing context, then resume the same graph.
 close_mixer();board.focus();page.keyboard.press('p');expect(cv).to_have_attribute('data-photo-mode','yes')
 wait_audio(page,"a.contexts===1&&a.states[0]==='suspended'&&a.targets.g0===0")
 page.locator('[data-photo-close]').click()
 wait_audio(page,"a.contexts===1&&a.states[0]==='running'&&a.targets.g0===.52")
 open_mixer();expect(status).to_have_attribute('data-city-sound-state','active')
 # Master opt-out, then explicit user gesture reuses the same context.
 sound=page.locator('.city-tools button').filter(has_text='الصوت').first
 sound.click();wait_audio(page,"a.states[0]==='suspended'&&a.targets.g0===0");expect(status).to_have_attribute('data-city-sound-state','muted')
 sound.click();board.scroll_into_view_if_needed();wait_audio(page,"a.contexts===1&&a.states[0]==='running'&&a.targets.g0===.52")
 assert not errs,errs;assert not any('/models/' in u or u.endswith(('.mp3','.wav','.ogg','.aac','.flac')) for u in req),req
 result['desktopFinal']=read(page);page.close()
 # Real browser with unavailable stereo-panner feature, in narrow portrait.
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion='reduce');mobile.add_init_script("window.__cityTestCentered=true;"+PROBE);mr=[];me=[];mobile.on('request',lambda r:mr.append(r.url));mobile.on('pageerror',lambda e:me.append(str(e)))
 mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);assert read(mobile)['contexts']==0
 mobile.locator('[data-city-start="map"]').tap();wait_audio(mobile,"a.contexts===1&&a.states[0]==='running'&&a.panners===0&&a.targets.g7===0&&a.targets.g3===0")
 # Map has no simulated position-dependent source and no extra world downloads.
 map_panel=mobile.locator('.city-map-panel');expect(map_panel).to_be_visible()
 map_panel.locator('[data-city-retry-3d]').tap();expect(mobile.locator('.city-stage')).to_have_attribute('data-city-mode','ready')
 mobile.locator('[data-city-start="lite"]').tap();mb=mobile.locator('.city-stage');expect(mb).to_have_attribute('data-city-mode','world',timeout=90000);mcv=mobile.locator('canvas[data-city-canvas]')
 mobile.locator('[data-scenery="coast"]').tap();expect(mcv).to_have_attribute('data-player-x','-122.00')
 expect(mobile.locator('.city-tools')).to_have_attribute('data-city-tools','compact');mobile.locator('[data-city-tools-toggle]').tap()
 mobile.get_by_role('button',name='مستويات الصوت').tap();mb.scroll_into_view_if_needed()
 wait_audio(mobile,"a.contexts===1&&a.panners===0&&a.states[0]==='running'&&a.targets.g7>.9")
 ms=mobile.locator('[data-city-sound-state]');expect(ms).to_have_attribute('data-sound-mix','centered');expect(ms).to_have_attribute('data-city-sound-state','active')
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 mobile.locator('.city-mixer').evaluate('e=>e.scrollIntoView({block:"start",behavior:"auto"})');expect(ms).to_be_visible();expect(ms).to_have_attribute('data-city-sound-state','active')
 assert mobile.locator('.city-mixer').evaluate("""e=>{const r=e.getBoundingClientRect(),h=document.querySelector('header')?.getBoundingClientRect();return r.top>=0&&(!h||r.top>=h.bottom-1)&&r.bottom<=innerHeight}"""),'mixer must not hide behind site header'
 shot(mobile,'centered-mobile-mixer.png')
 result['centeredMobile']=read(mobile);assert not me,me;assert not any('/models/' in u or u.endswith(('.mp3','.wav','.ogg')) for u in mr)
 mobile.close();b.close()
 (OUT/'spatial-audio-results.json').write_text(json.dumps(result,indent=2));print('PASS actual WebAudio position/pan/gain, water stereo RMS, independent mute, photo suspension, opted-in master reuse, centered portrait fallback, no audio/model downloads.',flush=True)
