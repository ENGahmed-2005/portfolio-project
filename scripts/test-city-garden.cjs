const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-city-garden-'));
try {
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','src/lib/cityOliveGardenData.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {bounds,spawn,places,sceneryStops,harborTrail,fragments,crates,collides,heightAt,secondaryBuildings}=require(path.join(dir,'city.js'));
 const {oliveGardenObstacles}=require(path.join(dir,'cityOliveGardenData.js'));
 const {coastalPlazaObstacles,coastalPlazaBounds}=require(path.join(dir,'cityCoastalPlazaData.js'));
 const {schoolCourtyardObstacles}=require(path.join(dir,'citySchoolCourtyardData.js'));
 const {canalCrossingObstacles}=require(path.join(dir,'cityCanalCrossingData.js'));
 const {welcomePavilionObstacles}=require(path.join(dir,'cityWelcomePavilionData.js'));
 const targets=[...places.map(p=>({id:p.id,x:p.bay[0],z:p.bay[1]})),...fragments,...crates,...sceneryStops,...harborTrail,{id:"welcomeInterior",x:-17.5,z:34}];
 const w=bounds.maxX+136+1,h=bounds.maxZ-bounds.minZ+1,visited=new Uint8Array(w*h),queue=new Int32Array(w*h);
 const key=(x,z)=>(z-bounds.minZ)*w+x+136;
 let a=0,b=0;const k=key(spawn.x,spawn.z);visited[k]=1;queue[b++]=k;
 while(a<b){const q=queue[a++],x=q%w-136,z=Math.floor(q/w)+bounds.minZ;
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,zz=z+dz,i=key(xx,zz);if(xx<-136||xx>bounds.maxX||zz<bounds.minZ||zz>bounds.maxZ||visited[i]||collides(xx,zz,.36))continue;visited[i]=1;queue[b++]=i;}}
 for(const t of targets){assert(!collides(t.x,t.z,.36),JSON.stringify(t));assert(visited[key(Math.round(t.x),Math.round(t.z))]||[-1,0,1].some(dx=>[-1,0,1].some(dz=>visited[key(Math.round(t.x)+dx,Math.round(t.z)+dz)])),JSON.stringify(t))}
 assert.equal(secondaryBuildings.filter(p=>p.x+p.w/2>116&&p.x-p.w/2<151&&p.z+p.d/2>139&&p.z-p.d/2<171).length,0);
 for(const t of [...oliveGardenObstacles,...coastalPlazaObstacles,...schoolCourtyardObstacles,...canalCrossingObstacles,...welcomePavilionObstacles])assert(collides(t.x,t.z,.36),'garden prop must block');
 assert(!collides(134.2,155.3,.36));assert(collides(134.2,155.3,1.02));assert(heightAt(134.2,155.3)>3);
 assert.equal(heightAt(151,155),0);assert.equal(heightAt(134,171),0);
 for(const [x,z] of [[119.6,154.7],[124.6,154],[129.1,156.9],[134.2,155.3],[139.4,153.7],[143,155],[147.6,155.6],[133.4,167.2],[135.4,163.1],[133.8,159],[134.1,153.6],[134.1,151.5],[134.1,150.2]])assert(!collides(x,z,.36),[x,z]);
 for(let z=44;z<=54;z+=.20)assert(!collides(-94.1,z,.36),'courtyard approach');
 for(let x=-101.6;x<=-83.2;x+=.2)assert(!collides(x,52.4,.36),'courtyard passage');
 assert(collides(-94.1,49.2,1.02));assert(!collides(-94.1,49.2,.36));
 assert(!secondaryBuildings.some(p=>p.x+p.w/2>coastalPlazaBounds.minX&&p.x-p.w/2<coastalPlazaBounds.maxX&&p.z+p.d/2>coastalPlazaBounds.minZ&&p.z-p.d/2<coastalPlazaBounds.maxZ),'no plaza building overlaps');
 for(const x of [-25.5,-3.2,0,3.2,25.5])for(let z=14;z<=22;z+=.2)assert(!collides(x,z,1.02),'vehicle lane across canal');
 for(const path of [[[-7,34],[-7,31.65],[-10.90,31.65],[-10.90,32.35],[-17.5,32.35],[-17.5,34]],[[-7,34],[-7,36.35],[-10.90,36.35],[-10.90,35.65],[-17.5,35.65],[-17.5,34]]]){
  for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.15);for(let j=0;j<=n;j++){const t=j/n;assert(!collides(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.36),'pavilion pedestrian corridor')}}
 }
 assert(collides(-17.5,34,1.02));assert(!collides(-17.5,34,.36));
 console.log('Passed',targets.length,'reachable targets; all 52 prop footprints, pedestrian pavilion, courtyard/garden and canal vehicle paths; reachable cells',b);
} finally{fs.rmSync(dir,{recursive:true,force:true})}
