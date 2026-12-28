const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-khotwa-kiosk-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const c=require(path.join(dir,'city.js')),k=c.places.find(p=>p.id==='khotwa'),[x,z]=c.kioskPosition(k),scale=c.kioskDepthScale(k),b=c.kioskFootprint(k),wall=k.x-k.w/2;
 assert.deepEqual([x,z,scale],[7.85,31.4,.82]);assert.deepEqual(k.bay,[7,29]);assert(x+.98<wall);assert(x+.29<wall);assert.equal(b.d,3.1*scale);assert.equal(b.w,1.96);
 assert(!c.collides(k.bay[0],k.bay[1],.485));assert(!c.collides(k.bay[0],k.bay[1],1.05));assert(c.collides(x,z,.36));
 // Actual south planter remains outside the desktop; no loss of front approach.
 const south=c.obstacles.find(p=>p.x===8.54&&p.z===33.03);assert(south);assert(z+b.d/2<=south.z-south.d/2+.001);
 for(let xx=0;xx<=k.bay[0];xx+=.25)assert(!c.collides(xx,29,.485),xx);
 assert(c.nearestPlace(x,z)?.id==='khotwa');
 const parking=c.khotwaKioskParking;assert(Math.hypot(parking.x-7,parking.z-29)<5.1);assert(parking.x+1.10<b.x-b.w/2);assert(!c.collides(parking.x,parking.z,1.02));assert(c.kioskParkingClear(k,parking.x,parking.z));assert(!c.kioskParkingClear(k,7,33.8));
 // Sample actual full north/south car silhouette against static ground obstacles.
 for(let dx=-1.10;dx<=1.101;dx+=.22)for(let dz=-2.25;dz<=2.251;dz+=.25)assert(!c.collides(parking.x+dx,parking.z+dz,.04),{dx,dz});

 for(const p of c.places.filter(p=>p.id!=='khotwa')){assert.equal(c.kioskDepthScale(p),1);const r=c.kioskFootprint(p);assert.equal(r.w,1.8);assert.equal(r.d,3.5)}
 console.log('PASS compact real Khotwa kiosk entirely outside facade, monitor exposed, prior bay open for walking/car, planter clear, other desks unchanged');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
