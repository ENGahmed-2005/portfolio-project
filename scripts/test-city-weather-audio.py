from playwright.sync_api import sync_playwright,expect
import os
BASE=os.environ['CITY_BASE']
probe=r"""(()=>{const Native=window.AudioContext;const connect=AudioNode.prototype.connect;const target=AudioParam.prototype.setTargetAtTime;let rainfall=null,last=null,analyser=null,ctx=null;window.AudioContext=class extends Native{constructor(...args){super(...args);ctx=this}};
AudioNode.prototype.connect=function(dest,...args){if(this instanceof BiquadFilterNode&&this.frequency.value===3650&&dest instanceof GainNode)rainfall=dest;return connect.call(this,dest,...args)};
AudioParam.prototype.setTargetAtTime=function(v,t,c){if(rainfall&&this===rainfall.gain)last=v;return target.call(this,v,t,c)};
window.__rainProbe={state(){return {present:!!rainfall,target:last,state:ctx?.state}},meter(){if(!rainfall||!ctx)return false;if(!analyser){analyser=ctx.createAnalyser();analyser.fftSize=2048;const sink=ctx.createGain();sink.gain.value=0;rainfall.connect(analyser);analyser.connect(sink);sink.connect(ctx.destination)}return true},rms(){if(!analyser)return 0;const a=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)}}})()"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');page.add_init_script(probe)
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
 expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 page.wait_for_function("window.__rainProbe.state().state==='running'&&window.__rainProbe.state().target===0",timeout=60000)
 assert page.evaluate("window.__rainProbe.meter()")
 page.locator('[data-city-weather="clear"]').click();page.locator('[data-city-weather="overcast"]').click()
 page.wait_for_function("window.__rainProbe.state().target===.21",timeout=60000);page.wait_for_timeout(1700)
 wet=page.evaluate("window.__rainProbe.rms()");assert wet>.002,wet
 page.get_by_role('button',name='مستويات الصوت').click();page.locator('.city-mixer').get_by_label('طبيعة').uncheck()
 page.wait_for_function("window.__rainProbe.state().target===0");page.wait_for_timeout(1700)
 muted=page.evaluate("window.__rainProbe.rms()");assert muted<wet*.15,(wet,muted)
 page.locator('.city-mixer').get_by_label('طبيعة').check()
 page.wait_for_function("window.__rainProbe.state().target===.21")
 page.locator('[data-city-weather="rain"]').click();page.wait_for_function("window.__rainProbe.state().target===0")
 print('Real browser rain signal RMS',wet,'nature muted RMS',muted,'clear restores zero rain gain',flush=True);b.close()
