"""Actual browser comparison: hinted Arabic core vs licensed original; extended fallback."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
SAMPLES=['استكشف بطريقتك. مدينتي ومهاراتي','أكاديمية المهارات — خطوة بخطوة','مُطوّر ويب متكامل، لا لإ لا لآ الله','القراءة والتقييم: ١٢٣٤٥٦٧٨٩٠','پژگچ ک ي يَتَعَلَّم','موقعك محفوظ، اضغط للمتابعة']
ARGS=['--no-sandbox','--disable-dev-shm-usage','--window-size=1280,900']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="map"]').tap();expect(page.locator('.city-map-panel')).to_be_visible()
 # Explicitly load common Arabic; verify the full font is not needed by normal UI.
 page.evaluate("""async s=>{await document.fonts.load('400 20px "Plex City"',s);await document.fonts.ready}""",SAMPLES[0]);assert any('amk-city-arabic-core-v198.woff2' in u for u in req)
 assert not any('plex-arabic-' in u for u in req),req
 page.locator('.city-map-panel').evaluate('e=>e.scrollTop=0');shot(page,'core-map.png')
 # Rare extended letter explicitly loads existing full licensed font, no change
 # of the global traditional portfolio face.
 extended='\u0750\u08a0';page.evaluate("""async s=>{await document.fonts.load('400 20px "Plex City"',s);await document.fonts.ready}""",extended)
 assert any('plex-arabic-400.woff2' in u for u in req),req
 # In-page QA only: equivalent comparison face using the original licensed
 # WOFF2 and the same unicode range, never added to the production source.
 # font-display:optional may use the system font even after download in a
 # cold page. Explicitly register loaded QA aliases for pixel-level testing,
 # so neither side accidentally compares the platform fallback.
 page.evaluate("""async ()=>{
  const common='U+0600-06FF,U+200C-200E',rare='U+0750-077F,U+08A0-08FF,U+FB50-FDFF,U+FE70-FEFF';
  const faces=[new FontFace('QA Core','url(/fonts/amk-city-arabic-core-v198.woff2)',{unicodeRange:common}),
    new FontFace('QA Full','url(/fonts/plex-arabic-400.woff2)',{unicodeRange:common+','+rare}),
    new FontFace('QA Split','url(/fonts/amk-city-arabic-core-v198.woff2)',{unicodeRange:common}),
    new FontFace('QA Split','url(/fonts/plex-arabic-400.woff2)',{unicodeRange:rare})];
  await Promise.all(faces.map(f=>f.load()));faces.forEach(f=>document.fonts.add(f));
 }""")
 metrics=page.evaluate("""async samples=>{
 const c=document.createElement('canvas');c.width=1500;c.height=100;const x=c.getContext('2d',{willReadFrequently:true});
 await document.fonts.load('400 24px "QA Full"',samples.join(' '));await document.fonts.ready;
 const render=(s,f,size,weight)=>{x.clearRect(0,0,c.width,c.height);x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';x.font=weight+' '+size+'px "'+f+'", Arial';x.fillStyle='#132a24';x.fillText(s,1470,67);return {w:x.measureText(s).width,data:new Uint8ClampedArray(x.getImageData(0,0,c.width,c.height).data)}};
 const out=[];for(const s of samples)for(const size of [14,20,32])for(const weight of [400,700]){const a=render(s,'QA Core',size,weight),b=render(s,'QA Full',size,weight);let delta=0,changed=0;for(let i=0;i<a.data.length;i++){const d=Math.abs(a.data[i]-b.data[i]);delta+=d;if(d)changed++}out.push({sample:s,size,weight,widthDelta:Math.abs(a.w-b.w),meanAbs:delta/a.data.length,changed})}
 return out;
 }""",SAMPLES)
 assert max(x['widthDelta'] for x in metrics)<.01,metrics
 assert max(x['meanAbs'] for x in metrics)<.015,metrics
 # No missing font for uncommon characters; verify purely-extended width and
 # actual canvas pixel comparison against the unchanged original face.
 uncommon=page.evaluate("""async s=>{const c=document.createElement('canvas');c.width=500;c.height=100;const x=c.getContext('2d',{willReadFrequently:true});await document.fonts.load('400 30px "QA Full"',s);const draw=f=>{x.clearRect(0,0,500,100);x.direction='rtl';x.font='400 30px "'+f+'",Arial';x.fillText(s,300,60);return [x.measureText(s).width,[...x.getImageData(0,0,500,100).data]]};const a=draw('QA Split'),b=draw('QA Full');return {widthDelta:Math.abs(a[0]-b[0]),pixelDiff:a[1].reduce((sum,v,i)=>sum+Math.abs(v-b[1][i]),0)}}""",extended)
 assert uncommon=={'widthDelta':0,'pixelDiff':0},uncommon
 mixed=page.evaluate("""samples=>{const c=document.createElement('canvas');c.width=500;c.height=100;const x=c.getContext('2d',{willReadFrequently:true});return samples.map(s=>{const draw=f=>{x.clearRect(0,0,500,100);x.direction='rtl';x.font='400 30px "'+f+'",Arial';x.fillText(s,300,60);return [x.measureText(s).width,[...x.getImageData(0,0,500,100).data]]};const a=draw('QA Split'),b=draw('QA Full');return {s,widthDelta:Math.abs(a[0]-b[0]),pixelDiff:a[1].reduce((sum,v,i)=>sum+Math.abs(v-b[1][i]),0)}})}""",['ب\u0750ت','ب\u08A0ت','لغة \u0750\u08A0 لغة','ب\u0750\u08A0ت'])
 assert all(x['widthDelta']==0 and x['pixelDiff']==0 for x in mixed),mixed
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2');assert not errs,errs;page.close()
 # Traditional Arabic portfolio keeps original full face.
 classic=b.new_page(viewport={'width':1280,'height':900});fonts=[];classic.on('request',lambda r:fonts.append(r.url) if '/fonts/' in r.url else None);classic.goto(BASE+'/ar/profile/',wait_until='networkidle');family=classic.locator('main h1').first.evaluate('e=>getComputedStyle(e).fontFamily')
 assert 'Plex Arabic' in family and 'Plex City' not in family
 assert not any('amk-city-arabic-core' in u for u in fonts)
 b.close()
 report={'samples':metrics,'uncommon':uncommon,'mixed':mixed,'profileFamily':family,'profileFonts':fonts,'maxWidthDelta':max(x['widthDelta'] for x in metrics),'maxMeanAbs':max(x['meanAbs'] for x in metrics),'maxChanged':max(x['changed'] for x in metrics)}
 (OUT/'font-shaping.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print({k:report[k] for k in ['maxWidthDelta','maxMeanAbs','maxChanged','uncommon','mixed','profileFamily']},flush=True)
