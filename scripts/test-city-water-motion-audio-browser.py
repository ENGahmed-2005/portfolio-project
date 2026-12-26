from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import ast,os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
script=Path('scripts/test-city-spatial-audio-browser.py').read_text()
PROBE=next(ast.literal_eval(n.value) for n in ast.parse(script).body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='PROBE' for t in n.targets))
PROBE=PROBE.replace("   attachMeters(which='water'){",'''   attachSplash(){
      if(!gains[16]||meters.splash||!contexts[0])return false;
      const c=contexts[0],a=c.createAnalyser(),sink=originalGain.call(c);sink.gain.value=0;
      a.fftSize=4096;gains[16].connect(a);a.connect(sink);sink.connect(c.destination);meters.splash=[a];return true;
   },
   async splashPeak(ms){
     const a=meters.splash[0],v=new Float32Array(a.fftSize),until=performance.now()+ms;
     let peak=0,samples=0;
     while(performance.now()<until){a.getFloatTimeDomainData(v);peak=Math.max(peak,Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length));samples++;await new Promise(r=>setTimeout(r,35));}
     return {peak,samples};
   },
   attachMeters(which='water'){''',1)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def wait_audio(page,condition):
 page.wait_for_function("()=>{const a=window.__citySoundProbe?.read();return a&&("+condition+")}",timeout=60000)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');page.add_init_script(PROBE);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded')
 page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
 wait_audio(page,"a.contexts===1&&a.states[0]==='running'&&a.targets.g0===.52&&a.targets.g16===0")
 assert page.evaluate("window.__citySoundProbe.attachSplash()")
 # Actual walking to pier, original walking sound remains.
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');stage.focus();page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
 results={}
 for kind in ['boat','swim']:
  if kind=='boat':stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true')
  else:page.locator('[data-city-swim]').click();expect(cv).to_have_attribute('data-swimming','true')
  stage.focus();page.keyboard.down('w')
  try:
   wait_audio(page,"a.targets.g16>.28&&a.targets.g4===0&&a.targets.g6===0")
   peak=page.evaluate("window.__citySoundProbe.splashPeak(1400)");assert peak['peak']>.0001,peak
   results[kind]=peak;shot(page,'actual-'+kind+'-splash.png')
  finally:page.keyboard.up('w')
  page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-player-mode','walking');wait_audio(page,"a.targets.g16===0")
 # While effects muted, actual swimmer advances without splash or engine.
 page.get_by_role('button',name='مستويات الصوت').click();mix=page.locator('.city-mixer');mix.get_by_label('مؤثرات').uncheck();wait_audio(page,"a.targets.g4===0&&a.targets.g6===0&&a.targets.g16===0")
 page.get_by_role('button',name='مستويات الصوت').click();page.locator('[data-city-swim]').click();expect(cv).to_have_attribute('data-swimming','true');stage.focus();page.keyboard.down('w')
 try:
  page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerSpeed>.5",timeout=60000)
  peak=page.evaluate("window.__citySoundProbe.splashPeak(1200)");assert peak['peak']<.0002,peak;results['muted']=peak
 finally:page.keyboard.up('w')
 page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-player-mode','walking');wait_audio(page,"a.targets.g16===0")
 assert not errors,errors;assert not any('/models/' in u or '/audio/' in u for u in req),req
 (OUT/'water-motion-audio.json').write_text(json.dumps(results));print(results,flush=True);b.close()
