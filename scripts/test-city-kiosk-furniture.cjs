const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-kiosk-furniture-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','src/components/cityKioskFurniture.ts','--rootDir','src','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),d=require(path.join(dir,'components/cityKioskFurniture.js'));let total=0,per=0;
 for(const p of city.places){
  const side=p.x<0?1:-1,g=d.kioskFurnitureGeometry(p.color,side),a=g.attributes.position,c=g.attributes.color,b=g.boundingBox;
  assert(a.count===c.count&&a.count%3===0);assert(Array.from(a.array).every(Number.isFinite)&&Array.from(c.array).every(Number.isFinite));
  assert(b.min.x>=-.98001&&b.max.x<=.98001&&b.min.z>=-1.55001&&b.max.z<=1.55001&&b.min.y>=-.005&&b.max.y<=2.30001,b);
  // The exact pre-existing clickable screen opening: local x=-side*.29,
  // y=1.66±.58 and z=±1.18, including triangles not only vertex centers.
  for(let i=0;i<a.count;i+=3){
   const ys=[a.getY(i),a.getY(i+1),a.getY(i+2)],zs=[a.getZ(i),a.getZ(i+1),a.getZ(i+2)];
   if(Math.max(...ys)<1.08||Math.min(...ys)>2.24||Math.max(...zs)<-1.18||Math.min(...zs)>1.18)continue;
   const xs=[a.getX(i)*side,a.getX(i+1)*side,a.getX(i+2)*side];assert(Math.max(...xs)<-.2899,JSON.stringify({p:p.id,ys,zs,xs}));
  }
  const accent=new T.Color(p.color);assert(Array.from({length:c.count},(_,i)=>Math.abs(c.getX(i)-accent.r)+Math.abs(c.getY(i)-accent.g)+Math.abs(c.getZ(i)-accent.b)).some(v=>v<1e-6));
  assert(g.boundingSphere.radius>0);const n=a.count/3;assert(n<=2200&&n>500,n);if(per)assert(n===per);per=n;total+=n;g.dispose();
 }
 assert.equal(city.places.length,9);console.log('PASS nine original kiosks, one merged geometry each',per,total,'actual triangles, retained bounds and screen plane clearance, project accents');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
