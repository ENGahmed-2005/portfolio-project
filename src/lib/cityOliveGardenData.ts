type Obstacle={x:number;z:number;w:number;d:number};
export const olivePositions=[
 {x:124.5,z:147.0,s:1.05},{x:128.5,z:150.0,s:.80},{x:130.1,z:144.7,s:.95},
 {x:142.4,z:146.9,s:.91},{x:145.9,z:150.5,s:.82},
 {x:123.0,z:161.1,s:.87},{x:128.5,z:164.9,s:1.03},{x:140.7,z:161.5,s:.9},
 {x:145.8,z:164.1,s:1.02},
] as const;
export const pergolaPosts=[{x:132.05,z:148.50},{x:136.05,z:148.50},{x:132.05,z:151.45},{x:136.05,z:151.45}];
export const seatPositions=[{x:134.05,z:148.98,w:2.28,d:.56},{x:141.35,z:156.85,w:2.25,d:.56}];
export const oliveGardenObstacles:readonly Obstacle[]=[
 ...olivePositions.map(p=>({x:p.x,z:p.z,w:.43*p.s,d:.43*p.s})),
 ...pergolaPosts.map(p=>({...p,w:.25,d:.25})),...seatPositions,
];
