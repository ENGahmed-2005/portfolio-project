/** Original educational simulation inspired by the MenuPilot portfolio case
 * study. No real menu, account, backend, payment or remote request is used. */
export const demoMenu=[
 {id:"wrap",en:"Falafel wrap",ar:"ساندويش فلافل",price:12,icon:"▰"},
 {id:"lemonade",en:"Mint lemonade",ar:"ليموناضة بالنعناع",price:7,icon:"◈"},
 {id:"coffee",en:"Iced coffee",ar:"قهوة باردة",price:9,icon:"◉"},
] as const;
export type ItemId=typeof demoMenu[number]["id"];
export type LabOrderStatus="submitted"|"confirmed"|"preparing"|"ready";
export type OrderItem={id:ItemId;quantity:number};
export type LabOrder={id:string;table:number;items:OrderItem[];total:number;status:LabOrderStatus};
export type LabState={order:LabOrder|null;log:LabResponse[];completed:boolean};
export type LabRequest={method:string;path:string;body:unknown};
export type LabResponse={method:string;path:string;status:number;code:string;body:Record<string,unknown>};
export const ticket:Readonly<Record<ItemId,number>>={wrap:1,lemonade:2,coffee:0};
export const emptyLab:LabState={order:null,log:[],completed:false};
const validIds=new Set(demoMenu.map(x=>x.id));
const statusFlow:LabOrderStatus[]=["submitted","confirmed","preparing","ready"];
const record=(s:LabState,r:LabResponse,order=s.order,completed=s.completed):LabState=>({order,completed,log:[r,...s.log].slice(0,12)});
const response=(request:LabRequest,status:number,code:string,body:Record<string,unknown>):LabResponse=>({method:request.method,path:request.path,status,code,body});
const obj=(x:unknown):x is Record<string,unknown>=>x!==null&&typeof x==="object"&&!Array.isArray(x);
export function orderBody(quantities:Readonly<Record<ItemId,number>>){return{table:4,items:demoMenu.filter(x=>quantities[x.id]>0).map(x=>({id:x.id,quantity:quantities[x.id]}))}}
export function simulateMenuPilot(s:LabState,r:LabRequest):LabState{
 const reject=(status:number,code:string)=>record(s,response(r,status,code,{error:code}));
 if(r.path==="/demo/orders"){
  if(r.method!=="POST")return reject(405,"method_not_allowed");
  if(s.order)return reject(409,"order_already_exists");
  if(!obj(r.body)||r.body.table!==4||!Array.isArray(r.body.items)||!r.body.items.length)return reject(422,"invalid_order");
  const seen=new Set<string>();const items:OrderItem[]=[];
  for(const item of r.body.items){
   if(!obj(item)||typeof item.id!=="string"||!validIds.has(item.id as ItemId)||seen.has(item.id)||typeof item.quantity!=="number"||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>9)return reject(422,"invalid_item");
   seen.add(item.id);items.push({id:item.id as ItemId,quantity:item.quantity});
  }
  if(demoMenu.some(i=>(items.find(x=>x.id===i.id)?.quantity??0)!==ticket[i.id]))return reject(422,"ticket_mismatch");
  const order:LabOrder={id:"MP-DEMO-04",table:4,items,total:items.reduce((n,i)=>n+demoMenu.find(m=>m.id===i.id)!.price*i.quantity,0),status:"submitted"};
  return record(s,response(r,201,"order_created",{id:order.id,table:order.table,total:order.total,status:order.status}),order);
 }
 if(r.path==="/demo/orders/MP-DEMO-04/status"){
  if(r.method!=="PATCH")return reject(405,"method_not_allowed");
  if(!s.order)return reject(404,"order_not_found");
  if(!obj(r.body)||typeof r.body.status!=="string"||!statusFlow.includes(r.body.status as LabOrderStatus))return reject(422,"invalid_status");
  if(statusFlow.indexOf(r.body.status as LabOrderStatus)!==statusFlow.indexOf(s.order.status)+1)return reject(409,"invalid_transition");
  const order={...s.order,status:r.body.status as LabOrderStatus};
  return record(s,response(r,200,"status_updated",{id:order.id,status:order.status,guestStatus:order.status}),order,order.status==="ready"||s.completed);
 }
 return reject(404,"route_not_found");
}
