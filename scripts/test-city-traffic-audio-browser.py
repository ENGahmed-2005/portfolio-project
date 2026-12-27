from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
PROBE=r"""(()=>{
 const Native=window.AudioContext||window.webkitAudioContext,proto=Native.prototype,pan=proto.createStereoPanner,connect=AudioNode.prototype.connect,target=AudioParam.prototype.setTargetAtTime,gain=proto.createGain;
 let ctx,bus=null,panners=[],gainTarget=0,panTarget=0,meters=[];
 window.AudioContext=class extends Native{constructor(...args){super(...args);ctx=this}};
 proto.createStereoPanner=function(){let p=pan.call(this);panners.push(p);return p};
 AudioNode.prototype.connect=function(d,...a){if(this instanceof GainNode&&d===panners[2])bus=this;return connect.call(this,d,...a)};
 AudioParam.prototype.setTargetAtTime=function(v,t,c){if(bus&&this===bus.gain)gainTarget=v;if(panners[2]&&this===panners[2].pan)panTarget=v;return target.call(this,v,t,c)};
 window.__trafficAudio={
  read(){return {state:ctx?.state,panners:panners.length,bus:Boolean(bus),gain:gainTarget,pan:panTarget}},
  attach(){if(!ctx||!bus||!panners[2])return false;if(meters.length)return true;const split=ctx.createChannelSplitter(2),sink=gain.call(ctx);sink.gain.value=0;sink.connect(ctx.destination);panners[2].connect(split);meters=[0,1].map(i=>{const a=ctx.createAnalyser();a.fftSize=4096;split.connect(a,i);a.connect(sink);return a});return true},
  rms(){return meters.map(a=>{const d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);return Math.sqrt(d.reduce((s,v)=>s+v*v,0)/d.length)})}
 };
})()"""
def wait(page,cond):page.wait_for_function("()=>{const p=window.__trafficAudio.read();return "+cond+"}",timeout=90000)
def read(page):return page.evaluate("({audio:window.__trafficAudio.read(),rms:window.__trafficAudio.rms(),d:JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]'),pos:[document.querySelector('canvas[data-city-canvas]').dataset.playerX,document.querySelector('canvas[data-city-canvas]').dataset.playerZ]})")
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def quick(page,name):page.get_by_role('button',name='انتقال سريع إلى '+name).click(timeout=90000)
def mixer(page):page.get_by_role('button',name='مستويات الصوت').click(timeout=90000);return page.locator('.city-mixer')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');page.add_init_script(PROBE);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');assert page.evaluate('window.__trafficAudio.read().panners')==0
 page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
 wait(page,"p.state==='running'&&p.panners===3&&p.bus")
 assert page.evaluate('window.__trafficAudio.attach()')
 quick(page,'مطعم MenuPilot');expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000)
 wait(page,'p.gain>.045&&Math.abs(p.pan)>.22')
 page.wait_for_timeout(350);near=read(page);print('near',near,flush=True)
 assert near['audio']['gain']>.025 and max(near['rms'])>.001
 l,r=near['rms'];pan=near['audio']['pan'];assert (r>l*1.12 if pan>.15 else l>r*1.12 if pan<-.15 else max(l,r)>.001),(near,)
 assert any(v['visible'] and v['speed']>0.1 for v in near['d'])
 shot(page,'passing-car-audio.png');report={'near':near}
 # Change actual browser motion preference while vehicles are in view.
 page.emulate_media(reduced_motion='reduce');expect(cv).to_have_attribute('data-reduced-motion','true',timeout=60000)
 wait(page,'p.gain===0');page.wait_for_timeout(1150);calm=read(page);assert max(calm['rms'])<.001,calm;report['calm']=calm
 page.emulate_media(reduced_motion='no-preference');expect(cv).to_have_attribute('data-reduced-motion','false',timeout=60000)
 # Use actual real-time traffic and the visible effects setting.
 wait(page,'p.gain>.025')
 mix=mixer(page);mix.get_by_label('مؤثرات').uncheck();wait(page,'p.gain===0');page.wait_for_timeout(1150)
 muted=read(page);assert max(muted['rms'])<.001,muted;report['effectsMuted']=muted;shot(page,'traffic-effects-muted.png')
 mix.get_by_label('مؤثرات').check();page.get_by_role('button',name='مستويات الصوت').click(timeout=90000)
 # Interior must silence the street bus; actual room UI entry and exit.
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','menupilot',timeout=60000);wait(page,'p.gain===0');page.wait_for_timeout(800);assert max(read(page)['rms'])<.001
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=60000)
 # Far actual location and no stale audio during photo suspension.
 quick(page,'معرض المشاريع');expect(cv).to_have_attribute('data-player-x','-51.00',timeout=60000)
 wait(page,'p.gain===0');page.wait_for_timeout(800);far=read(page);assert max(far['rms'])<.001,far;report['far']=far
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000);wait(page,"p.state==='suspended'&&p.gain===0");report['photo']=read(page)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000);wait(page,"p.state==='running'")
 assert not errs and not any('/models/' in u or u.endswith(('.mp3','.wav','.ogg')) for u in req),(errs,req)
 (OUT/'traffic-audio-results.json').write_text(json.dumps(report,indent=2));print('PASS actual WebAudio traffic signal/stereo, calm/effects/room/far/photo suppression, no audio/model downloads',flush=True);b.close()
