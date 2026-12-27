const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-commons-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/city.ts','src/lib/cityPedestrian.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const c=require(path.join(dir,'city.js')),d=require(path.join(dir,'cityCommonsData.js')),b=d.commonsBounds;
 const overlap=p=>p.x+p.w/2>b.minX&&p.x-p.w/2<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ;
 assert(![...c.places,...c.secondaryBuildings].some(overlap),'no existing building overlap');
 for(const x of c.bridges)assert(x+(x===0?6:2.75)<b.minX||x-(x===0?6:2.75)>b.maxX);
 for(const z of c.crossStreets)assert(z+3.15<b.minZ||z-3.15>b.maxZ);
 for(const p of [...c.fragments,...c.crates])assert(p.x<b.minX-1||p.x>b.maxX+1||p.z<b.minZ-1||p.z>b.maxZ+1);
 for(const p of d.commonsGroundObstacles){assert(c.collides(p.x,p.z,.36));assert(p.x-p.w/2>=b.minX&&p.x+p.w/2<=b.maxX&&p.z-p.d/2>=b.minZ&&p.z+p.d/2<=b.maxZ)}
 for(const z of [-57.0,-56.5,-56,-55.5,-55])for(let x=49.2;x<=57.7;x+=.1){assert(!c.collides(x,z,.36),[x,z]);assert(c.heightAt(x,z)<.05)}
 for(let z=-60.3;z<=-51.7;z+=.1)assert(!c.collides(52,z,.36),[52,z]);
 assert(!c.collides(d.commonsView.x,d.commonsView.z,.36));assert(!c.collides(d.commonsParking.x,d.commonsParking.z,1.08));
 const q=d.commonsParking,bay=d.commonsParkingBay,route=require(path.join(dir,'cityPedestrian.js')).pedestrianPaths.find(p=>p.id==='workshop-east');
 // Conservative local/HD footprint with margin and the entire side of the pedestrian route.
 const halfW=1.10,halfL=2.25;assert(q.yaw===Math.PI&&Math.abs(q.x-route.x)-halfW>=.75);
 // Confirm the licensed HD GLB's declared position bounds after node transforms
 // fit the same envelope used for the original local-roadster wheels/body.
 const T=require('three'),glb=fs.readFileSync('public/models/amk-roadster.glb'),g=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString()),bounds=new T.Box3().makeEmpty();
 function walk(id,parent){const n=g.nodes[id],local=new T.Matrix4();if(n.matrix)local.fromArray(n.matrix);else local.compose(new T.Vector3(...(n.translation??[0,0,0])),new T.Quaternion(...(n.rotation??[0,0,0,1])),new T.Vector3(...(n.scale??[1,1,1])));const m=parent.clone().multiply(local);if(n.mesh!=null)for(const primitive of g.meshes[n.mesh].primitives){const a=g.accessors[primitive.attributes.POSITION];assert(a.min&&a.max);bounds.union(new T.Box3(new T.Vector3(...a.min),new T.Vector3(...a.max)).applyMatrix4(m))}for(const child of n.children??[])walk(child,m)}
 for(const n of g.scenes[g.scene??0].nodes)walk(n,new T.Matrix4().makeRotationY(Math.PI));const size=bounds.getSize(new T.Vector3());assert(size.z>0&&size.x*4.25/size.z/2<=halfW&&4.25/2<=halfL);
 assert(q.z+halfL<d.commonsView.z-1.0&&q.z+bay.halfLength<d.commonsView.z-1.0);
 assert(Math.hypot(q.x-d.commonsView.x,q.z-d.commonsView.z)<5.1);
 for(let dx=-halfW;dx<=halfW+.001;dx+=.22)for(let dz=-halfL;dz<=halfL+.001;dz+=.225)assert(!c.collides(q.x+dx,q.z+dz,.08),['body',dx,dz]);
 for(let i=0;i<=20;i++){const t=i/20;assert(!c.collides(q.x+(d.commonsView.x-q.x)*t,q.z+(d.commonsView.z-q.z)*t,.36),'walk from bay to view')}
 assert(bay.halfWidth>=halfW&&bay.halfLength>=halfL);
 assert(Math.abs(q.x-route.x)-bay.halfWidth>=.65);
 // Five meters of forward driving practice must remain physically clear.
 for(let d=0;d<=5.3;d+=.1)assert(!c.collides(q.x-Math.sin(q.yaw)*d,q.z-Math.cos(q.yaw)*d,1.02),'forward practice clearance');
 assert(c.sceneryStops.some(stop=>stop.id==='commons'&&stop.x===d.commonsView.x&&stop.z===d.commonsView.z));
 console.log('Commons: no building/roads/objective overlap, planter and basin collision, 8.5m central lanes and 8.6m west approach, scenic view and parking clear.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
