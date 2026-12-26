/** The fictional contact landmark reuses the existing station and walkable bay.
 * The upper mass is fully within the ground footprint; no new traversable floor. */
export const contactTowerSite={x:18,z:-35,w:12,d:11,h:7,front:12,bay:{x:9,z:-35}} as const;
export const contactTowerUpper={x:19.1,z:-35,w:6.7,d:6.5,bottom:7,h:8.4} as const;
export const contactTowerCameraObstacles=[
 {...contactTowerUpper},
 {x:19.1,z:-35,w:7.1,d:6.9,bottom:15.4,h:.46},
 {x:19.1,z:-35,w:3.2,d:3.2,bottom:15.85,h:1.05},
 {x:18,z:-35,w:12.3,d:11.3,bottom:7,h:.38},
 {x:11.47,z:-35,w:1.0,d:5.7,bottom:3.45,h:.25},
] as const;
