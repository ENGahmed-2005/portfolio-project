"""Actual walking and audio graph evidence for original local surface effects."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
PROBE=r"""(()=>{const Native=window.AudioContext,con=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start;
 let ctx,foot,anal,peak=0;const links=new WeakMap(),events=[];
 window.AudioContext=class extends Native{constructor(...args){super(...args);ctx=this}};
 AudioNode.prototype.connect=function(dest,...args){links.set(this,dest);if(this instanceof BiquadFilterNode&&this.type==='lowpass'&&this.frequency.value===590)foot=this;return con.call(this,dest,...args)};
 AudioBufferSourceNode.prototype.start=function(...args){const d=links.get(this);if(d instanceof BiquadFilterNode&&d.type==='bandpass'&&[825,1175,385,515,945,1675,315].includes(d.frequency.value)){const stage=document.querySelector('.city-stage');events.push({grain:d.frequency.value,surface:stage?.dataset.cityFootSurface,airborne:stage?.dataset.cityFootAirborne,at:ctx?.currentTime})}return start.apply(this,args)};
 window.__footProbe={read:()=>({state:ctx?.state,events:events.slice(),peak}),reset(){peak=0},meter(){if(!foot||!ctx)return false;if(!anal){anal=ctx.createAnalyser();anal.fftSize=1024;const sink=ctx.createGain();sink.gain.value=0;foot.connect(anal);anal.connect(sink);sink.connect(ctx.destination);const a=new Float32Array(anal.fftSize);setInterval(()=>{anal.getFloatTimeDomainData(a);peak=Math.max(peak,Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length))},15)}return true}};
})()"""
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def probe(page):return page.evaluate('window.__footProbe.read()')
def wait(page,condition,arg=None):
 page.wait_for_function(condition,arg=arg,timeout=90000)
def walk(page,stage,key,grain,surface):
 before=len(probe(page)['events']);page.evaluate('window.__footProbe.reset()');stage.focus();page.keyboard.down(key)
 try:wait(page,"([n,h,s])=>window.__footProbe.read().events.slice(n).some(e=>e.grain===h&&e.surface===s&&e.airborne==='no')",[before,grain,surface])
 finally:page.keyboard.up(key)
 page.wait_for_timeout(250);out=probe(page);assert out['peak']>.00005,(surface,out);return {'surface':surface,'grain':grain,'peak':out['peak'],'events':out['events'][before:]}
def visit(page,stage,cv,id,x,z,name):
 page.get_by_role('button',name='انتقال سريع إلى '+name).click(timeout=90000);expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');page.add_init_script(PROBE);req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 wait(page,"()=>window.__footProbe.read().state==='running'");assert page.evaluate('window.__footProbe.meter()')
 if page.locator('.city-tools').get_attribute('data-city-tools')=='compact':page.locator('[data-city-tools-toggle]').click()
 page.get_by_role('button',name='مستويات الصوت').click();mix=page.locator('.city-mixer');mix.get_by_label('موسيقى').uncheck();mix.get_by_label('طبيعة').uncheck();expect(mix.get_by_label('مؤثرات')).to_be_checked();page.get_by_role('button',name='مستويات الصوت').click()
 saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");result={}
 def check_progress(label):
  actual=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  assert actual==saved,(label,saved,actual)

 expect(stage).to_have_attribute('data-city-foot-surface','asphalt');result['asphalt']=walk(page,stage,'s',825,'asphalt');shot(page,'asphalt.png');check_progress('asphalt')
 # Move away from the nearby northbound code chip; the audio test must not collect points.
 # Real jump in motion: no new sound may start while the visible airborne
 # state is active. The preceding ground scuff may decays naturally.
 stage.focus();page.keyboard.down('s')
 try:
  page.keyboard.press('Space');expect(stage).to_have_attribute('data-city-foot-airborne','yes',timeout=90000);expect(stage).to_have_attribute('data-city-foot-airborne','no',timeout=90000)
 finally:page.keyboard.up('s')
 assert not any(e['airborne']=='yes' for e in probe(page)['events'])
 visit(page,stage,cv,'menupilot','8.00','0.00','مطعم MenuPilot');expect(stage).to_have_attribute('data-city-foot-surface','pavement');result['pavement']=walk(page,stage,'d',1175,'pavement');check_progress('pavement')
 visit(page,stage,cv,'rukza','-8.00','-5.00','مكتبة رُكزة');page.locator('[data-city-enter-interior]').click();expect(cv).to_have_attribute('data-interior-id','rukza',timeout=90000)
 expect(stage).to_have_attribute('data-city-foot-surface','carpet');result['carpet']=walk(page,stage,'w',315,'carpet');shot(page,'carpet.png')
 stage.focus();page.keyboard.down('d')
 try:expect(stage).to_have_attribute('data-city-foot-surface','wood',timeout=90000);wait(page,"()=>window.__footProbe.read().events.some(e=>e.grain===945&&e.surface==='wood')")
 finally:page.keyboard.up('d')
 result['wood']=walk(page,stage,'w',945,'wood');shot(page,'wood-floor.png');check_progress('wood floor')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','')
 visit(page,stage,cv,'khotwa','7.00','29.00','مدرسة خطوة');page.locator('[data-city-enter-interior]').click();expect(cv).to_have_attribute('data-interior-id','khotwa',timeout=90000)
 stage.focus();page.keyboard.down('d')
 try:expect(stage).to_have_attribute('data-city-foot-surface','tile',timeout=90000);wait(page,"()=>window.__footProbe.read().events.some(e=>e.grain===1675&&e.surface==='tile')")
 finally:page.keyboard.up('d')
 result['tile']=walk(page,stage,'w',1675,'tile');shot(page,'tile-floor.png');check_progress('tile floor')
 page.get_by_role('button',name='مستويات الصوت').click();mix.get_by_label('مؤثرات').uncheck();page.get_by_role('button',name='مستويات الصوت').click();page.wait_for_timeout(300)
 n=len(probe(page)['events']);page.evaluate('window.__footProbe.reset()');stage.focus();page.keyboard.down('s');page.wait_for_timeout(1100);page.keyboard.up('s');page.wait_for_timeout(300)
 assert len(probe(page)['events'])==n and probe(page)['peak']<.0001,probe(page);shot(page,'muted-effects.png')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');check_progress('exit')
 assert not any(e['airborne']=='yes' for e in probe(page)['events']);assert not err,err;assert not any('/models/' in u or '/api/' in u or '/audio/' in u for u in req),req
 (OUT/'foot-surface.json').write_text(json.dumps({'profiles':result,'jumpNoFoot':True,'muted':True,'events':probe(page)['events']},indent=2));print(result,flush=True);print('PASS actual surface-dependent WebAudio profiles, jumping, effects mute, no API/model/audio fetch.',flush=True);b.close()
