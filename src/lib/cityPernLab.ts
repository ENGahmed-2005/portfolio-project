/** Pure local simulation of a small PERN products API. Nothing is sent to a server. */
export type Product={id:number;name:string;price:number;stock:number;category:string};
export type Method="GET"|"POST"|"PATCH"|"DELETE";
export type Request={method:Method;resource:"collection"|"item";id:number;name:string;price:string;stock:string;category:string};
export type Response={status:200|201|204|400|404|405|409;body:unknown;sql:string;params:unknown[]};
export type PernState={products:Product[];nextId:number;phase:number;createdId:number|null;response:Response|null};
const seed:Product[]=[{id:1,name:"Demo notebook",price:8.5,stock:12,category:"stationery"},{id:2,name:"Demo mug",price:11,stock:4,category:"home"},{id:3,name:"Demo pencil",price:2,stock:30,category:"stationery"}];
export function createPernLab():PernState{return{products:seed.map(p=>({...p})),nextId:4,phase:0,createdId:null,response:null}}
export const initialRequest:Request={method:"GET",resource:"collection",id:1,name:"",price:"",stock:"",category:""};
export function requestBody(r:Request){if(r.method!=="POST"&&r.method!=="PATCH")return null;const b:Record<string,unknown>={};for(const key of ["name","category"] as const)if(r[key].trim())b[key]=r[key].trim();for(const key of ["price","stock"] as const)if(r[key].trim()){const value=Number(r[key]);b[key]=Number.isFinite(value)?value:r[key]};return b}
export function simulatePern(s:PernState,r:Request):PernState{
 const result=(status:Response["status"],body:unknown,sql:string="",params:unknown[]=[],extra:Partial<PernState>={}):PernState=>({...s,...extra,response:{status,body,sql,params}});
 const path=r.resource==="item";
 const existing=path?s.products.find(p=>p.id===r.id):undefined;
 if((r.method==="POST"&&path)||((r.method==="PATCH"||r.method==="DELETE")&&!path))return result(405,{error:"METHOD_NOT_ALLOWED"});
 if(r.method==="GET"){
  if(path&&!existing)return result(404,{error:"PRODUCT_NOT_FOUND"},"SELECT * FROM products WHERE id = $1",[r.id],{phase:s.phase===4&&r.id===s.createdId?5:s.phase});
  const complete=s.phase===4&&!path;
  return result(200,path?{product:existing}:{products:s.products.map(p=>({...p})),total:s.products.length},path?"SELECT * FROM products WHERE id = $1":"SELECT * FROM products ORDER BY id",path?[r.id]:[],{phase:complete?5:s.phase===0&&!path?1:s.phase});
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
