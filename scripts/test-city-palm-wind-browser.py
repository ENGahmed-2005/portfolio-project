from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
PROBE=r"""(()=>{let sourceCount=0,values={time:[],strength:[]};const locations=new WeakMap();
 const P=WebGL2RenderingContext.prototype,source=P.shaderSource,loc=P.getUniformLocation,uniform=P.uniform1f;
 P.shaderSource=function(sh,s){if(s.includes('amkWindWeight')&&s.includes('amkPalmTime'))sourceCount++;return source.call(this,sh,s)};
 P.getUniformLocation=function(p,n){const r=loc.call(this,p,n);if(r&&n==='amkPalmTime')locations.set(r,'time');if(r&&n==='amkPalmStrength')locations.set(r,'strength');return r};
 P.uniform1f=function(l,v){const k=locations.get(l);if(k&&values[k].length<500)values[k].push(v);return uniform.call(this,l,v)};
 window.__palmProbe={read:()=>({sourceCount,time:values.time.slice(),strength:values.strength.slice()})};
})()"""
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def wait(page,cond):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=90000)
def state(cv):return cv.evaluate("c=>{const d=c.dataset;return {phase:+d.palmWindTime,strength:+d.palmWindStrength,crowns:+d.palmWindCrownCount,sample:d.palmWindSample,max:+d.palmWindMax,frame:+d.renderCount}}")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd','reduced']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce' if tier=='reduced' else 'no-preference');page.add_init_script(PROBE);errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None);page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+('hd' if tier=='hd' else 'lite')+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00')
  if tier=='hd':wait(page,"+d.palmWindCrownCount>0 && +d.palmWindMax>0")
  if tier=='reduced':
   wait(page,"+d.palmWindStrength===0 && +d.palmWindTime===0");page.locator('[data-city-weather="clear"]').click();page.locator('[data-city-weather="overcast"]').click();wait(page,"d.weatherMode==='rain' && +d.palmWindStrength===0");a=state(cv);page.wait_for_timeout(600);assert state(cv)['phase']==0;report[tier]=a
  else:
   wait(page,"+d.palmWindStrength===.065&&+d.palmWindTime>0")
   a=state(cv);wait(page,"+d.palmWindTime>"+str(a['phase']+.35));second=state(cv);assert second['phase']>a['phase']
   if tier=='hd':assert a['sample']!=second['sample'],(a,second)
   shot(page,tier+'-coast-wind-clear.png')
   page.locator('[data-city-weather="clear"]').click();page.locator('[data-city-weather="overcast"]').click();wait(page,"+d.palmWindStrength===.16&&d.weatherMode==='rain'");rain=state(cv);shot(page,tier+'-coast-wind-rain.png')
   if tier=='hd':assert 0<rain['max']<=.0273
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.wait_for_timeout(500);freeze=state(cv)['phase'];page.wait_for_timeout(650);assert state(cv)['phase']==freeze,(freeze,state(cv))
   page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');wait(page,"+d.palmWindTime>"+str(freeze+.1));report[tier]={'clear':a,'next':second,'rain':rain,'photoFrozenPhase':freeze}
   probe=page.evaluate('window.__palmProbe.read()');assert probe['sourceCount']>0,probe;assert any(v>=.064 and v<=.066 for v in probe['strength']),probe
   assert any(v>=.159 and v<=.161 for v in probe['strength']),probe;assert len(set(probe['time']))>1,probe
   report[tier]['shaderUniforms']={'sourceCount':probe['sourceCount'],'uniqueTimes':len(set(probe['time'])),'strengths':sorted(set(probe['strength']))}
  assert not errs,errs
  if tier!='hd':assert not any('/models/' in u for u in req),req
  print(tier,report[tier],flush=True);page.close()
 (OUT/'wind.json').write_text(json.dumps(report));b.close()
