/** Tips for the fictional debugging exercise, not a real-life assessment. */
export function arenaPracticeTip(stats:{pulses:number;effectivePulses:number;damageEvents:number;pickups:number;clearedWaves:number}){
 if(stats.pulses===0)return {id:"first-pulse",en:"Try a pulse near a visible glitch; A pulse is effective when it clears a glitch or unlocks a buffer.",ar:"جرّب نبضة قرب خطأ رقمي مرئي؛ تُحسب فعّالة عند تصحيح خطأ أو فكّ قفل المخزن المؤقت."};
 if(stats.effectivePulses*2<stats.pulses)return {id:"timing",en:"Fewer than half of your pulses were effective. Try waiting until the glitch is in range.",ar:"أقل من نصف نبضاتك كانت فعّالة. جرّب الانتظار حتى يصبح الخطأ ضمن النطاق."};
 if(stats.damageEvents>0&&stats.pickups===0)return {id:"recharge",en:"You lost energy without collecting a recharge. Look for the resource markers in the next round.",ar:"فقدت طاقة دون التقاط مورد إعادة الشحن. ابحث عن علامات الموارد في الجولة التالية."};
 if(stats.clearedWaves===3)return {id:"complete",en:"All three waves were cleared. Replay to compare your own results, not other players.",ar:"أتممت الموجات الثلاث. أعد الجولة لمقارنة نتائجك الخاصة، لا نتائج اللاعبين الآخرين."};
 return {id:"review",en:"Review the effective pulses and resources in your report before another practice round.",ar:"راجع النبضات الفعّالة والموارد في التقرير قبل جولة تدريب أخرى."};
}
