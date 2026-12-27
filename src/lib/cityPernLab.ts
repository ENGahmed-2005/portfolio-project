/** Pure local simulation of a small PERN products API. Nothing is sent to a server. */
export type Product={id:number;name:string;price:number;stock:number;category:string};
export type Method="GET"|"POST"|"PATCH"|"DELETE";
export type Query={q?:string;filterCategory?:string;sort?:string;page?:string;limit?:string};
export type Request=Query&{method:Method;resource:"collection"|"item";id:number;name:string;price:string;stock:string;category:string};
export type Response={status:200|201|204|400|404|405|409;body:unknown;sql:string;params:unknown[]};
export type PernState={products:Product[];nextId:number;phase:number;createdId:number|null;response:Response|null};
const seed:Product[]=[{id:1,name:"Demo notebook",price:8.5,stock:12,category:"stationery"},{id:2,name:"Demo mug",price:11,stock:4,category:"home"},{id:3,name:"Demo pencil",price:2,stock:30,category:"stationery"}];
export function createPernLab():PernState{return{products:seed.map(p=>({...p})),nextId:4,phase:0,createdId:null,response:null}}
export const initialRequest:Request={method:"GET",resource:"collection",id:1,name:"",price:"",stock:"",category:""};
const sortSQL={id:"id ASC",priceAsc:"price ASC, id ASC",priceDesc:"price DESC, id ASC",nameAsc:"LOWER(name) ASC, id ASC"} as const;
export function queryString(r:Request){if(r.method!=="GET"||r.resource!=="collection")return "";const q=new URLSearchParams();for(const [key,value] of [["q",r.q],["category",r.filterCategory],["sort",r.sort],["page",r.page],["limit",r.limit]] as const)if(value?.trim())q.set(key,value.trim());return q.size?"?"+q.toString():""}
function queryProducts(products:Product[],r:Request){
 const q=r.q?.trim()??"",category=r.filterCategory?.trim()??"",sort=r.sort?.trim()||"id",pageText=r.page?.trim()??"",limitText=r.limit?.trim()??"";
 const validInt=(v:string,cap:number)=>/^\d+$/.test(v)&&Number(v)>=1&&Number(v)<=cap;
 if(q.length>60||category.length>35||!Object.hasOwn(sortSQL,sort)||(pageText&&!validInt(pageText,1000))||(limitText&&!validInt(limitText,20)))return null;
 const page=pageText?Number(pageText):1,limit=limitText?Number(limitText):10,paginated=Boolean(pageText||limitText),parts:string[]=[],params:unknown[]=[];
 let matches=products.filter(p=>(!q||p.name.toLowerCase().includes(q.toLowerCase()))&&(!category||p.category.toLowerCase()===category.toLowerCase()));
 if(q){params.push(q);parts.push(`POSITION(LOWER($${params.length}) IN LOWER(name)) > 0`)}
 if(category){params.push(category);parts.push(`LOWER(category) = LOWER($${params.length})`)}
 if(sort==="priceAsc")matches.sort((a,b)=>a.price-b.price||a.id-b.id);else if(sort==="priceDesc")matches.sort((a,b)=>b.price-a.price||a.id-b.id);else if(sort==="nameAsc")matches.sort((a,b)=>a.name.toLowerCase()<b.name.toLowerCase()?-1:a.name.toLowerCase()>b.name.toLowerCase()?1:a.id-b.id);else matches.sort((a,b)=>a.id-b.id);
 const total=matches.length;let sql="SELECT * FROM products"+(parts.length?" WHERE "+parts.join(" AND "):"")+" ORDER BY "+sortSQL[sort as keyof typeof sortSQL];
 if(paginated){params.push(limit);sql+=` LIMIT $${params.length}`;params.push((page-1)*limit);sql+=` OFFSET $${params.length}`;matches=matches.slice((page-1)*limit,page*limit)}
 return{body:{products:matches.map(p=>({...p})),total,...(paginated?{page,limit,totalPages:Math.ceil(total/limit)}:{})},sql,params};
}
export function requestBody(r:Request){if(r.method!=="POST"&&r.method!=="PATCH")return null;const b:Record<string,unknown>={};for(const key of ["name","category"] as const)if(r[key].trim())b[key]=r[key].trim();for(const key of ["price","stock"] as const)if(r[key].trim()){const value=Number(r[key]);b[key]=Number.isFinite(value)?value:r[key]};return b}
export function simulatePern(s:PernState,r:Request):PernState{
 const result=(status:Response["status"],body:unknown,sql:string="",params:unknown[]=[],extra:Partial<PernState>={}):PernState=>({...s,...extra,response:{status,body,sql,params}});
 const path=r.resource==="item";
 const existing=path?s.products.find(p=>p.id===r.id):undefined;
 if((r.method==="POST"&&path)||((r.method==="PATCH"||r.method==="DELETE")&&!path))return result(405,{error:"METHOD_NOT_ALLOWED"});
 if(r.method==="GET"){
  if(path&&!existing)return result(404,{error:"PRODUCT_NOT_FOUND"},"SELECT * FROM products WHERE id = $1",[r.id],{phase:s.phase===4&&r.id===s.createdId?5:s.phase});
  if(path)return result(200,{product:existing},"SELECT * FROM products WHERE id = $1",[r.id]);
  const query=queryProducts(s.products,r);if(!query)return result(400,{error:"INVALID_QUERY",fields:["q","category","sort","page","limit"]});
  const complete=s.phase===4&&!queryString(r);
  return result(200,query.body,query.sql,query.params,{phase:complete?5:s.phase===0?1:s.phase});
 }
 if(path&&!existing)return result(404,{error:"PRODUCT_NOT_FOUND"});
 if(r.method==="DELETE")return result(204,null,"DELETE FROM products WHERE id = $1",[r.id],{products:s.products.filter(p=>p.id!==r.id),phase:s.phase===3&&r.id===s.createdId?4:s.phase});
 const b=requestBody(r)??{},post=r.method==="POST";
 const name=typeof b.name==="string"?b.name:existing?.name;
 const category=typeof b.category==="string"?b.category:existing?.category;
 const price=b.price!==undefined?b.price:existing?.price;
 const stock=b.stock!==undefined?b.stock:existing?.stock;
 if(!name||name.length>60||!category||category.length>35||typeof price!=="number"||!Number.isFinite(price)||price<0||price>100000||typeof stock!=="number"||!Number.isInteger(stock)||stock<0||stock>100000||(!post&&Object.keys(b).length===0))return result(400,{error:"VALIDATION_ERROR",fields:["name","price","stock","category"]});
 if(s.products.some(p=>(post||p.id!==r.id)&&p.name.toLowerCase()===name.toLowerCase()))return result(409,{error:"DUPLICATE_PRODUCT"});
 const product={id:post?s.nextId:r.id,name,price,stock,category};
 if(post)return result(201,{product},"INSERT INTO products (name, price, stock, category) VALUES ($1, $2, $3, $4) RETURNING *",[name,price,stock,category],{products:[...s.products,product],nextId:s.nextId+1,phase:s.phase===1?2:s.phase,createdId:s.phase===1?product.id:s.createdId});
 const changed=existing&&(existing.name!==name||existing.price!==price||existing.stock!==stock||existing.category!==category);
 return result(200,{product},"UPDATE products SET name=$1, price=$2, stock=$3, category=$4 WHERE id=$5 RETURNING *",[name,price,stock,category,r.id],{products:s.products.map(p=>p.id===r.id?product:p),phase:s.phase===2&&r.id===s.createdId&&changed?3:s.phase});
}

/** Visit-only snapshots of actual simulated requests. Serialized bodies are
 * immutable evidence, not another call or a database audit log. */
export const PERN_HISTORY_LIMIT=8;
export type PernHistoryEntry={
 sequence:number;method:Method;path:string;requestJson:string|null;
 status:Response["status"];responseJson:string|null;sql:string;paramsJson:string;
 beforeCount:number;afterCount:number;
};
export type PernConsoleState={simulation:PernState;history:readonly PernHistoryEntry[];nextSequence:number;selected:number|null};
export function createPernConsole():PernConsoleState{return {simulation:createPernLab(),history:[],nextSequence:1,selected:null}}
export function sendPernRequest(console:PernConsoleState,request:Request):PernConsoleState{
 const simulation=simulatePern(console.simulation,request),response=simulation.response!;
 const body=requestBody(request),entry:PernHistoryEntry={
  sequence:console.nextSequence,method:request.method,path:"/api/products"+(request.resource==="item"?"/"+request.id:"")+queryString(request),
  requestJson:body===null?null:JSON.stringify(body,null,2),status:response.status,
  responseJson:response.body===null?null:JSON.stringify(response.body,null,2),sql:response.sql,paramsJson:JSON.stringify(response.params),
  beforeCount:console.simulation.products.length,afterCount:simulation.products.length,
 };
 return {simulation,history:[entry,...console.history].slice(0,PERN_HISTORY_LIMIT),nextSequence:console.nextSequence+1,selected:null};
}
export function inspectPernHistory(console:PernConsoleState,sequence:number):PernConsoleState{
 return console.history.some(entry=>entry.sequence===sequence)?{...console,selected:console.selected===sequence?null:sequence}:console;
}
