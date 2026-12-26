from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,statistics
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','balanced','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();cv=page.locator('canvas[data-city-canvas]');stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier!='lite':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=150000)
  if tier=='hd':expect(page.locator('[data-city-graphics-status]')).to_have_attribute('data-city-graphics-status','ready',timeout=150000)
  page.locator('[data-scenery="coast"]').click();expect(stage).to_be_focused()
  page.evaluate("""()=>{window.cityTimings=[];window.cityEventObserver=new PerformanceObserver(list=>{for(const e of list.getEntries()){if(e.name==='keydown'||e.name==='keyup')window.cityTimings.push({type:e.name,duration:e.duration,inputDelay:e.processingStart-e.startTime,processing:e.processingEnd-e.processingStart,interactionId:e.interactionId})}});window.cityEventObserver.observe({type:'event',buffered:false,durationThreshold:16})}""")
  attempted=0
  for i in range(12):
   # Actual keyboard dispatch; vary a few control paths without mutating data.
   for k in ['w','s','a','d','q','r']:
    page.keyboard.press(k);page.wait_for_timeout(45);attempted+=1
  page.wait_for_timeout(1200)
  data=page.evaluate("()=>window.cityTimings");assert not errors,errors
  down=[e for e in data if e['type']=='keydown'];processing=sorted(e['processing'] for e in down);duration=sorted(e['duration'] for e in down)
  def pct(v,p):return v[min(len(v)-1,round((len(v)-1)*p))] if v else None
  rep={'attempted':attempted,'observed_keydown_events_threshold_16ms':len(down),'processing_max_ms':max(processing) if processing else None,'processing_p95_ms':pct(processing,.95),'input_delay_p95_ms':pct(sorted(e['inputDelay'] for e in down),.95),'presentation_p95_ms':pct(sorted(e['duration']-e['inputDelay']-e['processing'] for e in down),.95),'total_duration_max_ms':max(duration) if duration else None,'total_duration_p95_ms':pct(duration,.95),'render_ms_sample':cv.get_attribute('data-render-ms'),'gpu_frame_skips':cv.get_attribute('data-gpu-frame-skips'),'events':down};report[tier]=rep
  print(tier,{k:v for k,v in rep.items() if k!='events'},flush=True);page.close()
 (OUT/'interaction-timing.json').write_text(json.dumps(report,indent=2));b.close()
