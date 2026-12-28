/** Original static double-leaf main-entry trim for the fictional Khotwa
 * landmark. Fits within its authored facade aperture and approach.
 * The existing interior interaction and collision are deliberately untouched. */
export type EntryDoorPart={kind:"box"|"pull";color:string;x:number;y:number;z:number;w:number;h:number;d:number};
export function khotwaEntryDoorParts():EntryDoorPart[]{
 const out:EntryDoorPart[]=[];
 const box=(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>out.push({kind:"box",color,x,y,z,w,h,d});
 const pull=(color:string,x:number,y:number,z:number,w:number,h:number,d:number)=>out.push({kind:"pull",color,x,y,z,w,h,d});
 const center=29,stile="#3e5853",rail="#344b45",shadow="#253c38",metal="#a8a18b";
 // The old slab front is x=8.775. The new leaf bodies and trim sit forward
 // of it while staying well inside the old threshold/approach.
 box(shadow,8.751,1.19,center,.040,1.925,1.326);
 for(const side of [-1,1]){
  const z=center+side*.327;
  box(stile,8.726,1.19,z,.044,1.89,.634);
  // Flush recessed vision panels: opaque glass-like colours avoid a false
  // view of an interior that is not geometrically connected to this entrance.
  box(shadow,8.702,1.555,z,.025,.974,.486);
  box("#517570",8.685,1.555,z,.012,.918,.434);
  box("#618780",8.677,1.897,z,.004,.155,.422);
  box("#3d625c",8.677,1.214,z,.004,.156,.422);
  // Narrow mullions, structural transom and low impact/kick protection.
  for(const offset of [-.275,.275])box(rail,8.692,1.19,z+offset,.028,1.844,.049);
  box(rail,8.690,1.038,z,.027,.056,.545);
  box("#48665e",8.699,.677,z,.020,.612,.484);
  box("#718077",8.683,.422,z,.015,.16,.474);
  // Brushed pull bar and two stand-offs, each leaf independently mirrored.
  const handle=center+side*.108;
  for(const yy of [1.01,1.28])box(metal,8.648,yy,handle,.092,.045,.045);
  pull("#c4b99a",8.594,1.145,handle,.042,.33,.042);
 }
 // Two jambs, lintel, sill and centre reveal, all within existing aperture.
 for(const side of [-1,1])box(rail,8.702,1.19,center+side*.645,.045,1.925,.042);
 box(metal,8.696,2.135,center,.048,.050,1.32);
 box("#777f72",8.696,.257,center,.048,.046,1.32);
 box("#263e39",8.684,1.19,center,.028,1.87,.025);
 return out;
}
