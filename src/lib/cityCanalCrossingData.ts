export const canalCrossingSite={x:0,z:18,width:4.8,roadWidth:12};
export const isCanalCrossing=(x:number,z:number)=>Math.abs(x)<.001&&Math.abs(z-18)<.001;
type Bank={x0:number;x1:number;z:number};
export const bankSegments:Bank[]=[
 {x0:6.55,x1:21.55,z:15.45},
 {x0:-21.55,x1:-6.55,z:15.45},
 {x0:6.55,x1:21.55,z:20.55},
 {x0:-10.02,x1:-6.55,z:20.55}, // north-west residential plot left open
 {x0:-21.55,x1:-18.05,z:20.55},
];
// Optional narrow hard-prop collision strips. Neither bridge lane nor the
// adjacent x=±25.5 crossings are restricted by these decorative intervals.
export const canalCrossingObstacles=[
 {x:-5.80,z:18,w:.35,d:6.04},
 {x:5.80,z:18,w:.35,d:6.04},
 ...bankSegments.map(b=>({x:(b.x0+b.x1)/2,z:b.z,w:b.x1-b.x0+.30,d:.33})),
 {x:17.80,z:21.66,w:2.18,d:.55},
 {x:20.68,z:21.62,w:.88,d:.78},
] as const;
