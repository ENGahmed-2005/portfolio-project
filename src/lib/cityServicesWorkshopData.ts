/** Fictional client-brief studio, no claim of a real company or institution. */
export const servicesWorkshopSite={x:59,z:-68,w:13,d:13,h:9,front:52.5,bay:{x:50,z:-68},desk:{x:51.43,z:-68}} as const;
export const servicesWorkshopParking={x:49.2,z:-72.8,yaw:0} as const;
export const servicesWorkshopForecourt={minX:48.7,maxX:52.49,minZ:-74.48,maxZ:-61.52};
export const servicesWorkshopNiches=[
 {x:51.72,z:-72.75,w:1.30,d:2.38},
 {x:51.72,z:-63.25,w:1.30,d:2.38},
] as const;
export const servicesWorkshopGroundObstacles=[
 {x:52.42,z:-68,w:.15,d:12.5},
 ...servicesWorkshopNiches.map(p=>({...p,w:p.w+.08,d:p.d+.08}))
];
export const servicesWorkshopCameraObstacles=[
 {x:51.55,z:-68,w:2.0,d:6.6,bottom:3.32,h:.31},
 {x:59,z:-68,w:13.18,d:13.18,bottom:8.75,h:.45},
 {x:60.05,z:-68,w:8.8,d:7.8,bottom:9,h:1.45},
 ...servicesWorkshopNiches.map(p=>({...p,bottom:.12,h:1.42}))
];
