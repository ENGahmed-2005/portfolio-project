import type {Language} from "@/lib/portfolio";
import "./menuPilotEvidence.css";
export default function MenuPilotResearchEvidence({lang}:{lang:Language}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 return <section className="mp-research" data-menu-research aria-label={t("Anonymized usability finding","نتيجة بحث استخدام مجهّلة")}>
  <p className="mp-research-kicker">{t("COURSEWORK · PROTOTYPE TEST","بحث جامعي · اختبار النموذج")}</p>
  <h3>{t("Connection loss: the order must remain unconfirmed","انقطاع الاتصال: لا تفترض أن الطلب تأكّد")}</h3>
  <p>{t("In my individual HCI coursework, five participants attempted a simulated connection-loss recovery task. These are the recorded task outcomes, not production usage metrics.","في بحثي الفردي لمقرر HCI، جرّب خمسة مشاركين مهمة استعادة الطلب بعد انقطاع اتصال محاكى. هذه نتائج المهمة الموثّقة، وليست مؤشرات استخدام إنتاجية.")}</p>
  <dl className="mp-research-metrics"><div><dt>{t("Independent","نجاح مستقل")}</dt><dd data-research-independent>0/5</dd></div><div><dt>{t("With assistance","بمساعدة")}</dt><dd data-research-assisted>2/5</dd></div><div><dt>{t("Failed","لم ينجحوا")}</dt><dd data-research-failed>3/5</dd></div></dl>
  <p><strong>{t("Design response:","القرار التصميمي:")}</strong> {t("Preserve the cart, show that submission is unconfirmed, and separate checking the previous attempt from resubmitting. The revised prototype was not retested with participants; real connection recovery and duplicate prevention still require backend verification.","حفظ السلة وإظهار حالة الإرسال غير المؤكد، وفصل التحقق من المحاولة السابقة عن إعادة الإرسال. لم يُعَد اختبار النموذج المعدّل مع المشاركين؛ التحقق من الاتصال الحقيقي ومنع الطلب المكرر يحتاج اختبارًا للخادم.")}</p>
  <small>{t("Source: individual MenuPilot HCI report, December 2026, results and design response (pp. 22–23). The separate TAQAT listing confirms project credit, not these research outcomes.","المصدر: تقرير MenuPilot الفردي لمقرر HCI، ديسمبر 2026، النتائج والقرار التصميمي (ص 22–23). معرض طاقات يوثّق المشروع، وليس نتائج البحث.")}</small>
 </section>;
}
