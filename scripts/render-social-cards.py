"""Render bilingual static metadata cards from the real city frame and existing published portrait.
Run after capture-city-social-scene.py with the chosen actual PNG path.
Only local image/font data is used; no generated person, scene, or external fetch.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
import argparse,base64,hashlib,json
ROOT=Path(__file__).resolve().parents[1];PUBLIC=ROOT/'public'
P=argparse.ArgumentParser();P.add_argument('scene',type=Path);P.add_argument('--out',type=Path,default=PUBLIC/'social');a=P.parse_args();a.out.mkdir(parents=True,exist_ok=True)
def data(p,mime):return f'data:{mime};base64,'+base64.b64encode(p.read_bytes()).decode()
scene=data(a.scene,'image/png');portrait=data(PUBLIC/'media/ahmed.webp','image/webp');brand=data(PUBLIC/'icon.svg','image/svg+xml')
font400=data(PUBLIC/'fonts/plex-arabic-400.woff2','font/woff2');font700=data(PUBLIC/'fonts/plex-arabic-700.woff2','font/woff2')
style=f"""
@font-face{{font-family:Plex;src:url('{font400}') format('woff2');font-weight:400}}
@font-face{{font-family:Plex;src:url('{font700}') format('woff2');font-weight:700}}
*{{box-sizing:border-box}}body{{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Arial,'Liberation Sans',sans-serif}}
body[dir=rtl]{{font-family:Plex,Arial,sans-serif}}img{{display:block}}p,h1,h2{{margin:0}}
.card{{width:1200px;height:630px;display:grid;position:relative;overflow:hidden}}
.latin{{font-family:Arial,'Liberation Sans',sans-serif;direction:ltr;unicode-bidi:isolate}}
.eyebrow{{font-size:19px;font-weight:700;letter-spacing:.11em}}
[dir=rtl] .eyebrow{{letter-spacing:0}}
.identity{{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:700;letter-spacing:.08em}}
.identity img{{width:56px;height:56px}}
.city{{background:#162d27;color:#f4ebd6;grid-template-columns:438px 1fr;padding:30px;gap:23px}}
.city .content{{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:12px 6px 12px 17px;min-width:0}}
[dir=rtl] .city .content{{padding:12px 17px 12px 6px}}
.city .identity{{color:#e7bd80}}
.city .eyebrow{{color:#c8d7c7;font-size:18px;margin:0 0 14px}}
.city h1{{font-size:65px;letter-spacing:-.04em;line-height:1.09;font-weight:700}}
[dir=rtl] .city h1{{font-size:72px;letter-spacing:0;line-height:1.13}}
.city h1 em{{color:#e8bc7c;font-style:normal}}
.city .sub{{font-size:25px;line-height:1.34;color:#d2dfd2;margin-top:21px;max-width:398px}}
.city .author{{font-size:27px;font-weight:700;line-height:1.15;margin-top:20px}}
.city .role{{font-size:22px;color:#dfc18b;margin-top:9px;line-height:1.25}}
[dir=rtl] .city .sub{{line-height:1.5}} [dir=rtl] .city .author{{line-height:1.42}} [dir=rtl] .city .role{{line-height:1.46}}
.scene{{position:relative;overflow:hidden;border:1px solid #e8bd7b7a;border-radius:4px;background:#203b31;min-width:0}}
.scene > img{{width:100%;height:125%;object-fit:cover;object-position:60% 0%}}
.scene .scene-tag{{position:absolute;bottom:14px;inset-inline-start:14px;display:flex;align-items:center;gap:9px;background:#142d27e8;color:#f7edd8;padding:9px 12px;border:1px solid #dfc18b8a;border-radius:3px;font-size:15px}}
.scene-tag b{{width:9px;height:9px;border-radius:50%;background:#d8b87c}}
.profile{{background:#f0eadc;color:#20352d;grid-template-columns:1.6fr .92fr;gap:35px;padding:44px 51px 94px}}
.profile .content{{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:0 0 8px;min-width:0}}
.profile .identity,.profile .eyebrow{{color:#94563b}}
.profile .eyebrow{{margin-bottom:14px}}
.profile h1{{font-size:84px;line-height:1.09;letter-spacing:-.045em;color:#213b32}}
[dir=rtl] .profile h1{{font-size:80px;letter-spacing:0;line-height:1.1}}
.profile h1 em{{font-style:normal;color:#94563b}}
.profile .stack{{font-size:24px;font-weight:700;color:#4f5e50;line-height:1.35;margin-top:23px;white-space:nowrap}}
.profile .author{{font-size:36px;font-weight:700;line-height:1.2}}
.profile .sub{{font-size:23px;margin-top:8px;color:#536a5d}}
[dir=rtl] .profile .author{{line-height:1.45}}
.photo{{border:10px solid #d9cdb7;align-self:start;height:470px;width:100%;background:#d9cdb7}}
.photo img{{width:100%;height:100%;object-fit:cover;object-position:center}}
.profile .footer{{position:absolute;bottom:0;inset-inline:0;background:#243c32;color:#f0eadc;height:78px;padding:0 52px;display:flex;justify-content:space-between;align-items:center;font-size:22px;font-weight:700}}
.profile .footer span:first-child{{color:#e5bd88;letter-spacing:.06em}}
"""
def html(kind,lang):
 ar=lang=='ar';direction='rtl' if ar else 'ltr';identity='AMK / GAZA'
 if ar: identity='AMK / GAZA' # original monogram and Latin brand
 if kind=='city':
  h='<span>مدينة</span><br><em class="latin">AMK</em>' if ar else 'AMK<br><em>Creative City</em>'
  # Keep the English heading within the text column at all widths.
  if not ar:h='AMK<br><em>Creative<br>City</em>'
  eyebrow='بورتفوليو تفاعلي' if ar else 'INTERACTIVE PORTFOLIO'
  sub='استكشف مشاريعي ومهاراتي في مدينة ثلاثية الأبعاد.' if ar else 'Explore my projects and skills in a playable 3D city.'
  name='أحمد الكحلوت' if ar else 'Ahmed Al-Kahlout'
  role='<span>مطوّر</span> <span class="latin">PERN Stack</span>' if ar else 'PERN Stack Developer'
  tag='لقطة فعلية من اللعبة' if ar else 'Actual game scene'
  body=f'<main class="card city"><section class="content"><div class="identity"><img src="{brand}" alt=""><span class="latin">{identity}</span></div><div><p class="eyebrow">{eyebrow}</p><h1>{h}</h1><p class="sub">{sub}</p></div><div><p class="author">{name}</p><p class="role">{role}</p></div></section><div class="scene"><img src="{scene}" alt=""><span class="scene-tag"><b></b>{tag}</span></div></main>'
 else:
  eyebrow='مطور ويب متكامل' if ar else 'FULL-STACK WEB PORTFOLIO'
  h='مطوّر<br><em class="latin">PERN Stack</em>' if ar else 'PERN Stack<br><em>Developer</em>'
  name='أحمد الكحلوت' if ar else 'Ahmed Al-Kahlout'
  sub='المشاريع · المهارات · السيرة الذاتية' if ar else 'Projects · skills · CV'
  footer='غزة، فلسطين' if ar else 'GAZA, PALESTINE'
  footer2='معرض الأعمال / 2026' if ar else 'PORTFOLIO / 2026'
  body=f'<main class="card profile"><section class="content"><div class="identity"><img src="{brand}" alt=""><span class="latin">{identity}</span></div><div><p class="eyebrow">{eyebrow}</p><h1>{h}</h1><p class="stack latin">PostgreSQL · Express.js · React · Node.js</p></div><div><p class="author">{name}</p><p class="sub">{sub}</p></div></section><div class="photo"><img src="{portrait}" alt=""></div><footer class="footer"><span>{footer2}</span><span>{footer}</span></footer></main>'
 return f'<!doctype html><html lang="{lang}" dir="{direction}"><meta charset="utf-8"><style>{style}</style><body dir="{direction}">{body}</body></html>'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1200,'height':630},device_scale_factor=1)
 report={}
 for kind,prefix in [('city','city-share-v196'),('profile','profile-pern-v196')]:
  for lang in ['en','ar']:
   page.set_content(html(kind,lang),wait_until='load');page.evaluate('document.fonts.ready')
   assert page.evaluate("()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0)")
   if lang=='ar':assert page.evaluate("document.fonts.check('700 60px Plex','مدينة')")
   overflow=page.evaluate("""()=>{const boxes=[...document.querySelectorAll('h1,.eyebrow,.sub,.author,.role,.stack')];return boxes.filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||e.getBoundingClientRect().bottom>550&&e.closest('.profile')).map(e=>({text:e.textContent,w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight,rect:e.getBoundingClientRect().toJSON()}))}""")
   assert not overflow,overflow
   out=a.out/f'{prefix}-{lang}.jpg'
   for quality in [86,82,78,74,70,66,62,58]:
    page.screenshot(path=str(out),type='jpeg',quality=quality,animations='disabled')
    if out.stat().st_size<=70000:break
   with Image.open(out) as im:assert im.size==(1200,630) and im.format=='JPEG'
   assert out.stat().st_size<=70000,(out,out.stat().st_size)
   report[out.name]={'quality':quality,'bytes':out.stat().st_size,'sha256':hashlib.sha256(out.read_bytes()).hexdigest()}
   print(out.name,report[out.name],flush=True)
 b.close()
print(json.dumps(report,indent=2))
