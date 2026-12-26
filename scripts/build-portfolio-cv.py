"""Generate Ahmed's single-page public English portfolio CV."""
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.pdfbase.pdfmetrics import stringWidth
from pathlib import Path
out=Path(__file__).resolve().parents[1]/"public/media/ahmed-kahlout-cv.pdf"
c=canvas.Canvas(str(out),pagesize=A4);c.setTitle("Ahmed Al-Kahlout | PERN Stack Developer");c.setAuthor("Ahmed Al-Kahlout")
W,H=A4;M=43;right=W-M;ink=HexColor("#202923");sub=HexColor("#5a645d");accent=HexColor("#9c492b");line=HexColor("#d1d2c8");y=H-48
def text(value,size=10,bold=False,color=ink,step=None):
 global y
 c.setFillColor(color);c.setFont("Helvetica-Bold" if bold else "Helvetica",size);c.drawString(M,y,value);y-=step or size*1.45
def para(value,size=9.4,color=ink,leading=14):
 global y
 words=value.split();cur=""
 for w in words:
  n=(cur+" "+w).strip()
  if cur and stringWidth(n,"Helvetica",size)>right-M:text(cur,size,color=color,step=leading);cur=w
  else:cur=n
 if cur:text(cur,size,color=color,step=leading)
def section(value):
 global y
 y-=13;c.setStrokeColor(line);c.setLineWidth(.65);c.line(M,y,right,y);y-=17;text(value,10.3,True,accent,15)
def link(label,url):
 global y
 yy=y;text(label,9.2,color=accent,step=13);c.linkURL(url,(M,yy-2,M+stringWidth(label,"Helvetica",9.2),yy+10),relative=0,thickness=0)
text("AHMED AL-KAHLOUT",25,True,ink,30)
text("PERN Stack Developer",14,False,accent,19)
text("PostgreSQL · Express.js · React · Node.js · Next.js",10,False,sub,15)
text("Gaza, Palestine | ahmedkahlout258@gmail.com",10,False,sub,14)
link("ahmed-kahlout-portfolio.vercel.app","https://ahmed-kahlout-portfolio.vercel.app/")
link("GitHub: ENGahmed-2005","https://github.com/ENGahmed-2005")
link("LinkedIn: Ahmed Al-Kahlout","https://www.linkedin.com/in/ahmed-alkahlout/")
section("PROFILE")
para("PERN Stack developer and Computer Systems Engineering student focused on responsive web applications, data-backed dashboards, landing pages and bilingual Arabic/English experiences. 1.5 years across learning and projects, including frontend team leadership. Uses AI-assisted iteration while retaining human judgment and verification.")
section("TECHNICAL SKILLS")
para("PostgreSQL, Express.js, React, Node.js, Next.js, TypeScript, JavaScript (ECMAScript), REST APIs, Axios, Zustand, Zod, React Hook Form, Tailwind CSS, HTML, CSS, Git/GitHub, Vite, RTL/LTR")
section("SELECTED PROJECTS")
def project(title,stack,body,url):
 global y
 text(title,10.5,True,ink,15);text(stack,9,False,sub,13);para(body,9.2,ink,13);link(url.replace("https://",""),url);y-=5
project("MenuPilot | Frontend Team Lead","React, Vite, Tailwind CSS, REST APIs | TAQAT training/incubator","Led frontend work on QR menus and staff dashboards; collaborated on responsive Arabic/English workflows and REST API integration. Project in development.","https://ahmed-kahlout-portfolio.vercel.app/work/menupilot/")
project("Khotwa | Product & Interface Development","Flutter, Dart, Arabic RTL | Prototype in development","Arabic educational prototype for assessment organization, individual plans and progress follow-up. Uses sample data; specialist review remains essential.","https://ahmed-kahlout-portfolio.vercel.app/work/khotwa/")
project("Rukza | Product & Frontend Development","React, TypeScript | Study workspace and Chrome extension in development","Explores study-session controls, bilingual interfaces and support for returning to a task after distraction.","https://ahmed-kahlout-portfolio.vercel.app/work/rukza/")
section("EDUCATION & TRAINING")
text("Computer Systems Engineering | Al-Azhar University, Gaza (in progress)",10.4,True,ink,15)
para("Frontend foundations (120 hours); React, Next.js, ECMAScript and REST API coursework nearing completion.",9.2,sub,13)
assert y>55,y
c.setFont("Helvetica",8);c.setFillColor(sub);c.drawRightString(right,32,"2026 | Portfolio CV");c.save()
print(out,y)
