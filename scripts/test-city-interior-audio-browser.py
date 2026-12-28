from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
PROBE=r"""(()=>{const Native=window.AudioContext,connect=AudioNode.prototype.connect,target=AudioParam.prototype.setTargetAtTime,start=AudioBufferSourceNode.prototype.start;let ctx,roomFilter,foot,latch,nature,anal,counts=0,peak=0,recording=false;
 const out=new WeakMap(),targets=new Map();
 window.AudioContext=class extends Native{constructor(...a){super(...a);ctx=this}};
 AudioNode.prototype.connect=function(dest,...a){out.set(this,dest);if(this instanceof BiquadFilterNode){if(this.frequency.value===18000)roomFilter=this;if(this.frequency.value===590)foot=this;if(this.frequency.value===1730)latch=this}if(dest===roomFilter&&this instanceof GainNode)nature=this;return connect.call(this,dest,...a)};
 AudioParam.prototype.setTargetAtTime=function(v,t,c){if(roomFilter&&this===roomFilter.frequency)targets.set('room',v);if(foot&&this===foot.frequency)targets.set('foot',v);if(nature&&this===nature.gain)targets.set('nature',v);return target.call(this,v,t,c)};
 AudioBufferSourceNode.prototype.start=function(...a){if(latch&&out.get(out.get(this))===latch)counts++;return start.apply(this,a)};
 window.__interiorAudio={read(){return {state:ctx?.state,room:targets.get('room'),foot:targets.get('foot'),nature:targets.get('nature'),counts,peak}},meter(){if(!ctx||!latch)return false;if(!anal){anal=ctx.createAnalyser();anal.fftSize=1024;let sink=ctx.createGain();sink.gain.value=0;latch.connect(anal);anal.connect(sink);sink.connect(ctx.destination);const data=new Float32Array(anal.fftSize);setInterval(()=>{if(!recording)return;anal.getFloatTimeDomainData(data);peak=Math.max(peak,Math.sqrt(data.reduce((s,v)=>s+v*v,0)/data.length))},15)}return true},reset(){peak=0;recording=true}};
})()"""
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def wait(page,cond):page.wait_for_function("()=>{const p=window.__interiorAudio.read();return "+cond+"}",timeout=60000)
def state(page):return page.evaluate("window.__interiorAudio.read()")
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.add_init_script(PROBE);errors=[];requests=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:requests.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 wait(page,"p.state==='running'&&p.room===18000&&p.nature===.51&&p.foot===590");assert page.evaluate("window.__interiorAudio.meter()");page.locator('[data-scenery="harborwalk"]').click();expect(cv).to_have_attribute("data-player-x","-94.00",timeout=90000);expect(cv).to_have_attribute("data-player-z","44.00",timeout=90000);expect(cv.locator("..")).to_have_attribute("data-city-relocating","false",timeout=90000);expect(stage).to_be_focused()
 page.keyboard.down('d')
 try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000');x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");base=state(page)['counts'];page.evaluate('window.__interiorAudio.reset()')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89');wait(page,"p.room===780&&p.nature===.14&&p.foot===970&&p.counts==="+str(base+2));page.wait_for_timeout(400);result={'entered':state(page)}
 assert result['entered']['peak']>0.00005,result
 stage.focus();page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
 finally:page.keyboard.up('w')
 page.evaluate('window.__interiorAudio.reset()');stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-interior-light','false');wait(page,"p.counts==="+str(base+3));page.wait_for_timeout(400);result['switch']=state(page);shot(page,'inside-muted-ambience.png')
 page.evaluate('window.__interiorAudio.reset()');stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');wait(page,"p.room===18000&&p.nature===.51&&p.foot===590&&p.counts==="+str(base+5));page.wait_for_timeout(400);result['exit']=state(page)
 assert (x,z)==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'))
 page.get_by_role('button',name='مستويات الصوت').click();mix=page.locator('.city-mixer');mix.get_by_label('مؤثرات').uncheck();mix.get_by_label('طبيعة').uncheck();wait(page,"p.nature===0");page.get_by_role('button',name='مستويات الصوت').click();page.evaluate('window.__interiorAudio.reset()')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89');wait(page,"p.room===780&&p.nature===0");page.wait_for_timeout(500);result['muted']=state(page);assert result['muted']['counts']==base+5 and result['muted']['peak']<.0001
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');page.wait_for_timeout(300);assert state(page)['counts']==base+5
 assert (x,z)==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'));assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 assert not errors,errors;assert not any('/models/' in u or '/audio/' in u for u in requests),requests
 (OUT/'interior-audio.json').write_text(json.dumps(result));print(result,flush=True);b.close()
