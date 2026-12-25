// Original fictional landscape pocket just north of the fishing harbor.
// Boardwalk remains open; the landscaped apron is on its inland side.
export const coastalOverlookBounds={minX:-125.0,maxX:-110.98,minZ:82.78,maxZ:91.90};
export const coastalOverlookObstacles=[
 {x:-117.90,z:83.38,w:.34,d:.34}, // cantilever shade posts (outer edges)
 {x:-113.35,z:83.38,w:.34,d:.34},
 {x:-117.90,z:86.22,w:.34,d:.34},
 {x:-113.35,z:86.22,w:.34,d:.34},
 {x:-115.31,z:83.76,w:3.70,d:.54}, // long shaded bench
 {x:-120.40,z:87.00,w:2.08,d:1.88}, // existing palm + raised ring
 {x:-116.85,z:90.63,w:3.48,d:1.52}, // curved low planted edge
] as const;
export const coastalOverlookView={x:-123.50,z:89.10,yaw:Math.PI/2};
export const coastalOverlookShadeView={x:-116.15,z:85.10,yaw:Math.PI/2-.40};
// The second view faces through the low planting and open west side toward
// water. First view is on existing promenade, open to sea horizon.
// No terrain changes. Crosswalk and waterfront path remain existing grade.
