/** Fictional three-exhibit pavilion, not a claim of a real institution. */
export const projectArchiveSite={x:-61,z:-71,w:13,d:12,h:8.2,front:-54.5,bay:{x:-51,z:-71}} as const;
export const projectArchiveForecourt={minX:-54.47,maxX:-49.3,minZ:-76.98,maxZ:-65.02};
export const projectArchiveNiches=[
 {x:-53.12,z:-75.31,w:1.22,d:2.32},
 {x:-53.12,z:-66.69,w:1.22,d:2.32}
] as const;
export const projectArchiveGroundObstacles=[
 {x:-54.38,z:-71,w:.24,d:11.26},
 ...projectArchiveNiches.map(p=>({...p,w:p.w+.08,d:p.d+.08}))
];
export const projectArchiveCameraObstacles=[
 {x:-53.28,z:-71,w:2.50,d:6.30,bottom:3.32,h:.28},
 {x:-61,z:-71,w:13.12,d:12.12,bottom:8.04,h:.52},
 {x:-60.68,z:-71,w:5.5,d:4.85,bottom:8.3,h:1.66},
 ...projectArchiveNiches.map(p=>({...p,bottom:.12,h:1.4}))
];
