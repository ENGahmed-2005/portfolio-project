"""Browser/SSR proof of the city's actual professional identity, not search ranking."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from urllib.request import urlopen
from html.parser import HTMLParser
import os,json

BASE=os.environ["CITY_BASE"].rstrip("/")
OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
PUBLIC="https://ahmed-kahlout-portfolio.vercel.app"
class Head(HTMLParser):
 def __init__(self):super().__init__(); self.json=[]; self.in_json=False; self.buf=""; self.canonical=None
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=="script" and a.get("type")=="application/ld+json":self.in_json=True;self.buf=""
  if tag=="link" and a.get("rel")=="canonical":self.canonical=a.get("href")
 def handle_endtag(self,tag):
  if tag=="script" and self.in_json:self.json.append(json.loads(self.buf));self.in_json=False
 def handle_data(self,data):
  if self.in_json:self.buf+=data
 def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs)

report=[]
for route,canonical,language in [("/","/","en"),("/explore/","/","en"),("/ar/","/ar/","ar"),("/ar/explore/","/ar/","ar")]:
 with urlopen(BASE+route,timeout=40) as res:
  assert res.status==200
  h=Head();h.feed(res.read().decode())
 assert h.canonical==PUBLIC+canonical,(route,h.canonical)
 graph=next(j["@graph"] for j in h.json if "@graph" in j)
 nodes={x["@type"]:x for x in graph}
 assert set(nodes)=={"Person","WebSite","CreativeWork","CollectionPage"},nodes.keys()
 city,site,person,page=(nodes[x] for x in ["CreativeWork","WebSite","Person","CollectionPage"])
 assert city["@id"]==PUBLIC+"/#creative-city" and city["name"]=="AMK Creative City"
 assert "Ahmed Al-Kahlout" in city["description"] and "Gaza" in city["description"] and "PERN Stack" in city["description"]
 assert site["@id"]==PUBLIC+"/#website" and site["name"]==city["name"] and site["publisher"]["@id"]==person["@id"]
 assert city["creator"]["@id"]==person["@id"] and page["mainEntity"]["@id"]==city["@id"] and page["isPartOf"]["@id"]==site["@id"]
 assert page["inLanguage"]==language and page["@id"]==PUBLIC+canonical and page["url"]==PUBLIC+canonical
 assert len(page["hasPart"])>=6 and "Ahmed Al-Kahlout" in person["alternateName"]
 report.append({"route":route,"verifiedIdentityGraph":True,"canonical":h.canonical})

with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=["--no-sandbox","--disable-dev-shm-usage"])
 for lang in ["ar","en"]:
  route="/ar/" if lang=="ar" else "/"
  for width in [320,390,1280]:
   page=b.new_page(viewport={"width":width,"height":890 if width<500 else 900},java_script_enabled=False,device_scale_factor=1)
   req=[];page.on("request",lambda r:req.append(r.url))
   page.goto(BASE+route,wait_until="domcontentloaded")
   h1=page.locator(".city-intro h1")
   expect(h1).to_have_text("AMK Creative City")
   expect(h1).to_be_visible()
   copy=page.locator(".city-intro p").last;expect(copy).to_be_visible()
   txt=copy.inner_text();assert ("أحمد الكحلوت" in txt and "غزة" in txt and "PERN Stack" in txt) if lang=="ar" else ("Ahmed Al-Kahlout" in txt and "Gaza" in txt and "PERN Stack" in txt)
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2"),(lang,width)
   hbox=h1.bounding_box();assert hbox and hbox["x"]>=0 and hbox["x"]+hbox["width"]<=width+1
   assert not any("/models/" in u for u in req)
   page.screenshot(path=str(OUT/f"{lang}-{width}-identity.png"),full_page=False)
   report.append({"lang":lang,"width":width,"noJS":True,"heading":h1.inner_text(),"visibleByline":txt,"models":0})
   page.close()
 b.close()
(OUT/"identity-seo.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
print("PASS 4 SSR route identity graphs and 6 visible no-JS viewports; no model requests or overflow.")
