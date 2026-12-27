const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const root=process.cwd(),T=require(root+'/node_modules/three'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-facade-contact-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityFacadeContact.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck']);
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const city=require(path.join(dir,'lib/city.js')),f=require(path.join(dir,'components/cityFacadeContact.js'));
 const buildings=city.secondaryBuildings.filter(p=>!p.showcase&&!(p.x===15&&p.z===67)&&!(p.x===35&&p.z===65)),eligible=buildings.filter(f.facadeContactEligible);
 assert(eligible.length>75&&eligible.length<buildings.length);assert(!eligible.some(p=>p.damaged||p.showcase));
 const groups=new Map();for(const p of eligible){
  const key=Math.floor(p.x/72)+':'+Math.floor(p.z/72);if(!groups.has(key)){const g=new T.Group();g.name='architecture tile / '+key;groups.set(key,g)}
  const b=f.facadeContactBand(p);assert.equal(b.positions.length,32*9);assert.equal(b.colors.length,32*12);
  const alpha=b.colors.filter((_,i)=>i%4===3);assert.deepEqual([...new Set(alpha)].sort(),[0,.105,.3]);
  for(let i=0;i<b.positions.length;i+=3){const [x,y,z]=b.positions.slice(i,i+3);assert(Number.isFinite(x+y+z)&&y>=.129&&y<.30);assert(Math.abs(x-p.x)<=p.w/2+.78001&&Math.abs(z-p.z)<=p.d/2+.78001);assert(Math.abs(x-p.x)>=p.w/2||Math.abs(z-p.z)>=p.d/2)}
  for(let i=0;i<b.positions.length;i+=9){const [ax,,az,bx,,bz,cx,,cz]=b.positions.slice(i,i+9);assert((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0)}
 }
 const out=f.addCityFacadeContact([...groups.values()],buildings);assert.equal(out.count,eligible.length);assert.equal(out.triangles,eligible.length*32);assert.equal(out.cells,groups.size);assert.equal(out.visibleCells(),out.cells);
 for(const m of out.meshes){assert(m.material.transparent&&!m.material.depthWrite&&!m.material.map&&!m.castShadow);assert.equal(m.geometry.attributes.color.itemSize,4);assert(m.geometry.boundingSphere&&m.geometry.boundingBox);m.parent.visible=false}
 assert.equal(out.visibleCells(),0);assert.equal(out.setAppearance(false,false),1);assert.equal(out.setAppearance(true,false),.8);assert.equal(out.setAppearance(true,true),.496);
 console.log('Facade ground contact',out.count,'intact flat buildings',out.triangles,'triangles',out.cells,'existing visibility cells; no assets or collisions');
 const materials=new Set();for(const m of out.meshes){m.geometry.dispose();materials.add(m.material)}for(const m of materials)m.dispose();
}finally{fs.rmSync(dir,{recursive:true,force:true})}
