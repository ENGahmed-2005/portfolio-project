/** An original fictional coastal market in the narrow parcel by the
 * apartment frontage, not a reconstruction of an actual business or street.
 * All declared hard obstacles have rendered geometry. The overhanging cloth
 * belongs only to the camera query; the pedestrian passage beneath is open. */
export const marketBounds={minX:-88.49,maxX:-82.42,minZ:23.05,maxZ:39.43};
export const marketStalls=[
 {x:-87.16,z:26.10,w:2.48,d:3.62,label:"زيتون",en:"OLIVES",cloth:"#668975",accent:"#e5d6b2",wood:"#8a7755",kind:"produce"},
 {x:-87.12,z:31.22,w:2.42,d:3.78,label:"خزف",en:"POTTERY",cloth:"#a85f49",accent:"#f0ddad",wood:"#927358",kind:"pottery"},
 {x:-87.22,z:36.16,w:2.45,d:3.52,label:"نسيج",en:"TEXTILES",cloth:"#537c8d",accent:"#dbcaa3",wood:"#8a7154",kind:"textile"},
] as const;
export const marketView={x:-84.23,z:38.85,yaw:0,parking:{x:-76.3,z:40.4,yaw:Math.PI}};
export const marketPassage=[{x:-84.23,z:39.55},{x:-84.23,z:36.16},{x:-84.23,z:31.22},{x:-84.23,z:26.10},{x:-84.23,z:22.6}];
export const marketGroundObstacles=marketStalls.map(s=>({x:s.x,z:s.z,w:s.w,d:s.d}));
export const marketCameraObstacles=[
 ...marketStalls.map(s=>({x:s.x,z:s.z,w:s.w,d:s.d,h:1.87,bottom:.115})),
 ...marketStalls.map(s=>({x:-86.38,z:s.z,w:4.0,d:s.d+.40,h:.69,bottom:2.30})),
 {x:-87.19,z:38.37,w:2.3,d:.17,h:.68,bottom:2.65},
];
