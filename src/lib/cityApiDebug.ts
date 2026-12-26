/** Fictional incident desk: bounded choices and deterministic outcomes, no IO.
 * Examples are illustrative contracts, not claims about a deployed endpoint. */
type Text={en:string;ar:string};
const tx=(en:string,ar:string):Text=>({en,ar});
type Choice={label:Text;feedback:Text;correct:boolean};
type Incident={id:string;title:Text;request:string;status:number;error:string;choices:readonly Choice[];recoveryRequest:string;recoveryStatus:number;recoveryBody:string;state:Text};
export const apiIncidents:readonly Incident[]=[
 {id:"validation",title:tx("Invalid form input","بيانات نموذج غير صحيحة"),request:'POST /api/products\n{ "name": "Demo notebook", "price": 8.5, "stock": -2, "category": "stationery" }',status:400,error:'{ "error": "VALIDATION_ERROR", "field": "stock" }',
  choices:[
   {label:tx("Retry without changing values","أعد الإرسال دون تغيير القيم"),feedback:tx("The same invalid stock still violates the request contract.","المخزون السالب ما زال يخالف شروط الطلب."),correct:false},
   {label:tx("Show a field error and correct the stock","اعرض خطأ الحقل وصحّح المخزون"),feedback:tx("Validate in the UI, and still enforce validation on the server.","تحقّق في الواجهة، مع استمرار التحقق على الخادم."),correct:true},
   {label:tx("Show success despite the 400 response","اعرض نجاحًا رغم استجابة 400"),feedback:tx("A failed write must not be displayed as saved.","لا تعرض عملية حفظ فاشلة على أنها ناجحة."),correct:false}],
  recoveryRequest:'POST /api/products\n{ "name": "Demo notebook", "price": 8.5, "stock": 2, "category": "stationery" }',recoveryStatus:201,recoveryBody:'{ "id": 4, "name": "Demo notebook", "price": 8.5, "stock": 2, "category": "stationery" }',state:tx("Saved only after 201","محفوظ بعد 201 فقط")},
 {id:"session",title:tx("Expired session","جلسة منتهية"),request:'GET /api/auth/me\nAuthorization: Bearer [expired mock token]',status:401,error:'{ "error": "SESSION_EXPIRED" }',
  choices:[
   {label:tx("Clear the invalid session and ask for sign-in","امسح الجلسة غير الصالحة واطلب تسجيل الدخول"),feedback:tx("401 means valid authentication is missing. This demonstration simulates sign-in; it never requests a real password.","يشير 401 إلى غياب المصادقة الصالحة. تسجيل الدخول هنا افتراضي، دون كلمة مرور حقيقية."),correct:true},
   {label:tx("Keep retrying the expired token","كرّر الطلب بالرمز المنتهي"),feedback:tx("The expired token does not become valid by retrying.","تكرار الطلب لا يجعل الرمز المنتهي صالحًا."),correct:false},
   {label:tx("Display the protected page as authenticated","اعرض الصفحة المحمية وكأن المصادقة نجحت"),feedback:tx("Never treat unauthorized access as authenticated.","لا تتعامل مع طلب غير مصادق عليه كجلسة صالحة."),correct:false}],
  recoveryRequest:'GET /api/auth/me\nAuthorization: Bearer [new mock session]',recoveryStatus:200,recoveryBody:'{ "id": 1, "role": "learner" }',state:tx("Signed in again (simulated)","أعيد تسجيل الدخول (محاكاة)")},
 {id:"permission",title:tx("Insufficient permission","صلاحيات غير كافية"),request:'GET /api/dashboard/admin\nAuthorization: Bearer [learner mock session]',status:403,error:'{ "error": "FORBIDDEN" }',
  choices:[
   {label:tx("Display the admin data as if permitted","اعرض بيانات المدير وكأن الصلاحية موجودة"),feedback:tx("The server has refused access; the UI must respect that decision.","رفض الخادم الوصول؛ يجب على الواجهة احترام ذلك."),correct:false},
   {label:tx("Treat it as a network error","تعامل معه كأنه خطأ اتصال"),feedback:tx("403 is a server response, not a lost connection.","403 استجابة من الخادم وليس انقطاع اتصال."),correct:false},
   {label:tx("Explain the role restriction and offer the allowed dashboard","وضّح قيد الصلاحية واعرض لوحة المستخدم المسموحة"),feedback:tx("401 and 403 differ. Authentication succeeded, but this role lacks permission.","يختلف 401 عن 403: المصادقة صالحة، لكن الدور لا يملك الإذن."),correct:true}],
  recoveryRequest:'GET /api/dashboard\nAuthorization: Bearer [learner mock session]',recoveryStatus:200,recoveryBody:'{ "dashboard": "learner", "admin": false }',state:tx("Allowed route; admin remains restricted","المسار المسموح؛ صلاحية المدير ما زالت مقيّدة")},
 {id:"missing",title:tx("Missing product","منتج غير موجود"),request:"GET /api/products/999",status:404,error:'{ "error": "PRODUCT_NOT_FOUND" }',
  choices:[
   {label:tx("Show an empty detail page without explanation","اعرض صفحة تفاصيل فارغة بلا تفسير"),feedback:tx("The visitor needs a clear reason and a safe way back.","يحتاج الزائر إلى سبب واضح وطريقة للعودة."),correct:false},
   {label:tx("Show not found and return to the product list","اعرض غير موجود والعودة لقائمة المنتجات"),feedback:tx("Do not fabricate the missing item; use a meaningful empty state.","لا تختلق عنصرًا مفقودًا؛ اعرض حالة فارغة مفهومة."),correct:true},
   {label:tx("Retry the same ID indefinitely","كرر طلب نفس الرقم بلا نهاية"),feedback:tx("A 404 does not justify endless retries.","لا يبرر 404 تكرار الطلب بلا نهاية."),correct:false}],
  recoveryRequest:"GET /api/products",recoveryStatus:200,recoveryBody:'{ "products": [{ "id": 1, "name": "Demo mug" }] }',state:tx("Product list restored","تمت العودة إلى قائمة المنتجات")},
 {id:"conflict",title:tx("Stock conflict","تعارض المخزون"),request:'POST /api/orders\n{ "productId": 1, "quantity": 2 }',status:409,error:'{ "error": "OUT_OF_STOCK", "available": 1 }',
  choices:[
   {label:tx("Refresh stock, confirm a new quantity, then submit","حدّث المخزون وأكّد الكمية الجديدة ثم أرسل"),feedback:tx("Reconcile the conflict with current server state before a new write. In this mock, one unit remains.","صالح التعارض مع حالة الخادم الحالية قبل الحفظ مجددًا. في هذا المثال تبقت وحدة واحدة."),correct:true},
   {label:tx("Keep resending the original order","كرّر الطلب الأصلي"),feedback:tx("A blind write retry can create further conflicts or duplicates.","قد يؤدي التكرار الأعمى لطلبات الحفظ إلى تعارضات أو نسخ مكررة."),correct:false},
   {label:tx("Silently pretend both units were ordered","تظاهر بأن الوحدتين طُلبتا"),feedback:tx("Never change the displayed quantity without a confirmed server result.","لا تعرض كمية مؤكدة دون استجابة ناجحة من الخادم."),correct:false}],
  recoveryRequest:'GET /api/products/1 → stock: 1\nPOST /api/orders\n{ "productId": 1, "quantity": 1 }',recoveryStatus:201,recoveryBody:'{ "orderId": 42, "quantity": 1 }',state:tx("Updated quantity confirmed (simulated)","أُكّدت الكمية الجديدة (محاكاة)")},
 {id:"service",title:tx("Temporary service outage","تعطّل مؤقت للخدمة"),request:"GET /api/products",status:503,error:'{ "error": "SERVICE_UNAVAILABLE" }\nRetry-After: 5',
  choices:[
   {label:tx("Show an infinite loading spinner","اعرض مؤشر تحميل بلا نهاية"),feedback:tx("A clear failure state lets the visitor decide what to do next.","تسمح حالة الخطأ الواضحة للزائر باختيار الخطوة التالية."),correct:false},
   {label:tx("Report success and show an invented list","اعرض النجاح وقائمة مختلقة"),feedback:tx("Never substitute invented data for an unavailable service.","لا تستبدل خدمة غير متاحة ببيانات مختلقة."),correct:false},
   {label:tx("Show retry state, respect Retry-After, retry this GET","اعرض حالة إعادة المحاولة واحترم Retry-After ثم أعد GET"),feedback:tx("A bounded retry is suitable for a safe GET. Mutating requests need separate idempotency safeguards. Recovery here is simulated.","إعادة محاولة محدودة مناسبة لـ GET الآمن. تتطلب طلبات التعديل احتياطات منفصلة لمنع التكرار. التعافي هنا محاكاة."),correct:true}],
  recoveryRequest:"GET /api/products\n[after simulated service recovery]",recoveryStatus:200,recoveryBody:'{ "products": [] }',state:tx("Recovered empty state (simulated)","حالة فارغة بعد التعافي (محاكاة)")},
];
export type ApiDebugState={active:number;resolved:string[];last:{caseId:string;choice:number;correct:boolean}|null;attempts:number};
export const createApiDebug=():ApiDebugState=>({active:0,resolved:[],last:null,attempts:0});
export function selectIncident(s:ApiDebugState,index:number):ApiDebugState{
 if(!Number.isInteger(index)||index<0||index>=apiIncidents.length)return s;
 return {...s,active:index,last:null};
}
export function respondToIncident(s:ApiDebugState,index:number):ApiDebugState{
 const incident=apiIncidents[s.active],choice=incident?.choices[index];
 if(!Number.isInteger(index)||!choice||s.resolved.includes(incident.id))return s;
 return {...s,attempts:s.attempts+1,last:{caseId:incident.id,choice:index,correct:choice.correct},resolved:choice.correct?[...s.resolved,incident.id]:s.resolved};
}
