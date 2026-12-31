(() => {
'use strict';
if(new URLSearchParams(location.search).get('personalized')!=='1')return;
const api=window.SahteinApi,$=id=>document.getElementById(id),route=path=>window.TabkhaRoutes?.href(path)||path,ui=window.TabkhaFeedback;
const t=(en,ar,dialect=ar)=>ui.copy(en,ar,dialect);
if(!api.token()){location.replace(route('login.html?return=subscribe.html%3Fpersonalized%3D1'));return;}
const stages=[
 ['Collecting your information','جمع معلوماتك','جمع معلوماتك','user'],
 ['Analyzing goals and lifestyle','تحليل أهدافك ونمط حياتك','تحليل هدفك وروتينك','target'],
 ['Calculating nutrition estimates','حساب الاحتياجات الغذائية التقديرية','حساب احتياجاتك الغذائية','chart'],
 ['Reviewing allergies and preferences','مراجعة الحساسية والتفضيلات الغذائية','مراجعة حساسياتك والأكلات اللي بتفضلها','shield'],
 ['Finding suitable recipes','البحث عن الوصفات المناسبة','البحث عن وصفات بتناسبك','search'],
 ['Personalizing recommendations','تخصيص اقتراحات الوجبات','ترتيب اقتراحات وجباتك','leaf'],
 ['Preparing your preview','إعداد المعاينة الشخصية','تجهيز معاينتك','calendar']
];
const icons={user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m-7 8v-2a7 7 0 0 1 14 0v2',target:'M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9m0 5a4 4 0 1 0 4 4 4 4 0 0 0-4-4m0 4h.01',chart:'M4 20V4m0 16h16M8 16v-5m5 5V7m5 9v-8',shield:'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3m-4 9 3 3 5-6',search:'M10 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12m4 10 6 6',leaf:'M5 20C3 10 10 3 21 3c0 11-7 18-16 17m0 0L16 8',calendar:'M5 6h14v15H5zM5 10h14M8 3v5m8-5v5m-7 7 3 3 5-5'};
function icon(name){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[name]||icons.leaf);svg.append(path);return svg;}
let state,sample,sampleError=null,completed=0,busy=false,leaving=false,failed=false,localeAtLoad='';
const seenKey='tabkha_preview_seen_'+(api.user()?.id||'unknown');
const url=new URL(location.href);
let firstVisit=url.searchParams.get('prepare')==='1';
let seen=false;try{seen=sessionStorage.getItem(seenKey)==='1'}catch(_){}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const stageDuration=reducedMotion?0:800;
async function advance(to,animate){
  while(completed<to&&!leaving){if(animate&&stageDuration)await pause(stageDuration);if(leaving)return;completed++;paintLoading();}
}
function rememberShown(){seen=true;firstVisit=false;try{sessionStorage.setItem(seenKey,'1')}catch(_){}url.searchParams.delete('prepare');history.replaceState(null,'',url);}

const doneView=$('personalizedContent'),loading=$('personalizedLoading');
doneView.hidden=firstVisit;loading.hidden=!firstVisit;
const lang=()=>window.SahteinLang?.getLanguage?.()||document.documentElement.lang;
async function dismiss(e){e?.preventDefault();if(leaving)return;leaving=true;try{await api.request('/user/weekly-planner/offer',{method:'POST',body:{action:'dismissed'},signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(5000):undefined})}catch(_){}location.replace(route('healthy-day.html'));}
for(const id of ['planLoadingFree','personalizedFreeBtn'])$(id).addEventListener('click',dismiss);

function paintLoading(){
 $('planLoadingCaption').textContent=t('From our kitchen, just for you','من مطبخنا، خصيصاً لك','من مطبخنا، إلك');
 $('planLoadingKicker').textContent=t('Your personal recommendations','اقتراحات مخصصة لك','اقتراحات على ذوقك');
 $('planLoadingTitle').textContent=t('Preparing your Tabkha preview','نحضّر معاينة طبخة الخاصة بك','عم نحضّر معاينة طبخة إلك');
 $('planLoadingIntro').textContent=t('We match your saved choices to the published recipes in our kitchen.','نطابق اختياراتك المحفوظة مع الوصفات المنشورة في مطبخنا.','عم نطابق اختياراتك مع الوصفات الموجودة بمطبخنا.');
 $('planLoadingStatus').textContent=failed?t('Preparation interrupted','توقف الإعداد','توقف التجهيز'):completed===7?t('Preview ready','المعاينة جاهزة','المعاينة جاهزة'):t(...stages[completed].slice(0,3));
 $('planProgressValue').textContent=Math.round(completed/7*100)+'%';$('planProgress').value=completed;
 $('planLoadingFree').textContent=t('Continue for free','المتابعة مجاناً','كمّل مجاناً');
 $('planLoadingStages').replaceChildren(...stages.map(([en,ar,lev,i],index)=>{const row=document.createElement('li');row.dataset.state=index<completed?'done':index===completed&&!failed?'active':'pending';const mark=document.createElement('span');mark.className='plan-stage-icon';mark.append(icon(i));const label=document.createElement('span');label.textContent=t(en,ar,lev);const check=document.createElement('span');check.className='plan-stage-check';check.textContent=index<completed?'✓':index===completed&&!failed?'•':'';row.append(mark,label,check);return row;}));
}
function paint(){
 const fmt=new Intl.NumberFormat(lang()==='ar'?'ar-JO':'en',{maximumFractionDigits:1});
 const e=state?.estimate||{},m=e.macros||{};
 $('personalizedBadge').textContent=t('Personalized for you','معاينة مخصصة لك','معاينة على ذوقك');
 $('personalizedTitle').textContent=t('Your nutrition starting point','نقطة البداية لاحتياجاتك الغذائية','نقطة البداية لاحتياجاتك الغذائية');
 $('personalizedIntro').textContent=t('A preview of published recipe ideas, not a complete meal plan. Unlock the seven-day planner with Plus.','هذه معاينة لاقتراحات وصفات منشورة، وليست خطة مكتملة. أتح مخطط سبعة أيام مع بلس.','هاي معاينة لوصفات موجودة، مش خطة كاملة. مع بلس بتفتح مخطط أسبوع كامل.');
 $('personalizedCalorie').hidden=e.suggested_target==null;
 const percentages=m.percentages;
 const ring=percentages?('conic-gradient(#285343 0 '+percentages.protein+'%, #d3a052 '+percentages.protein+'% '+(percentages.protein+percentages.carbs)+'%, #bd7957 '+(percentages.protein+percentages.carbs)+'% 100%)'):'conic-gradient(#285343 0 100%)';
 $('personalizedCalorie').style.setProperty('--plan-macro-ring',ring);
 $('personalizedCalorieLabel').textContent=t('Suggested target','الهدف المقترح','الهدف المقترح');$('personalizedCalorieAmount').textContent=e.suggested_target==null?'':fmt.format(e.suggested_target);$('personalizedCalorieUnit').textContent=t('kcal / day','سعرة / يوم','سعرة / يوم');
 $('personalizedFreeBtn').textContent=t('Not now, continue for free','المتابعة مجاناً','مش هلأ، كمّل مجاناً');
 $('personalizedMealsLabel').textContent=t('From the Tabkha kitchen','مختارات من مطبخ طبخة','مختارات من مطبخ طبخة');$('personalizedMealsHint').textContent=t('Sample recipe ideas','نماذج من اقتراحات الوصفات','كم فكرة لوجباتك');
 const vals=[e.tdee!=null?[t('Maintenance estimate','طاقة المحافظة على الوزن'),fmt.format(e.tdee),'chart']:null,m.protein!=null?[t('Protein','البروتين'),fmt.format(m.protein)+' '+t('g','غ'),'target']:null,m.carbs!=null?[t('Carbohydrates','الكربوهيدرات'),fmt.format(m.carbs)+' '+t('g','غ'),'leaf']:null,m.fat!=null?[t('Fats','الدهون'),fmt.format(m.fat)+' '+t('g','غ'),'shield']:null].filter(Boolean);
 $('personalizedMetrics').replaceChildren(...vals.map(([label,value,i])=>{const item=document.createElement('div'),small=document.createElement('small'),strong=document.createElement('strong');small.textContent=label;strong.textContent=value;item.append(icon(i),small,strong);return item;}));
 $('personalizedMeals').replaceChildren(...(sample?.meals||[]).map(r=>{const a=document.createElement('article'),label=document.createElement('div'),strong=document.createElement('strong'),small=document.createElement('small');label.dataset.allergyRecipeId=Number(r.recipe_id);if(r.image){const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=/^https?:\/\//.test(r.image)?r.image:api.base.replace(/\/api\/?$/,'')+'/'+String(r.image).replace(/^\/+/, '');a.append(img)}strong.textContent=r.title;small.textContent=fmt.format(r.calories)+' '+t('kcal','سعرة');label.append(small,strong);a.append(label);return a;}));
 if(sampleError)ui.state($('personalizedMeals'),{error:sampleError,description:t('Your nutrition preview is ready. Recipe suggestions could not load; try again.','\u0627\u0644\u0645\u0639\u0627\u064a\u0646\u0629 \u062c\u0627\u0647\u0632\u0629. \u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0627\u0642\u062a\u0631\u0627\u062d\u0627\u062a \u0627\u0644\u0648\u0635\u0641\u0627\u062a. \u0623\u0639\u062f \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.'),retry:retrySample});
 else if(!sample?.meals?.length)ui.state($('personalizedMeals'),{title:t('No matching sample recipes','لا توجد وصفات مطابقة للمعاينة','ما لقينا وصفات مناسبة للمعاينة'),description:t('Manual meal planning is still available.','يمكنك التخطيط للوجبات يدوياً.','بتقدر تخطط وجباتك بنفسك.')});
 const notice=$('personalizedEligibilityNotice');
 const hasAllergy=Boolean(state?.preferences?.allergy_ids?.length);
 const blocked=sample?.reason==='allergies';
 const low=e.bmi_category==='underweight';
 notice.hidden=!hasAllergy&&!low;
 $('personalizedMeals').hidden=Boolean(blocked&&!sample?.meals?.length);
 document.querySelector('.personalized-recipes-title').hidden=$('personalizedMeals').hidden;
 if(blocked)$('personalizedIntro').textContent=t('No reviewed recipes match all of your current preferences. Try changing the cooking-time or diet filters, or plan manually.','لم تتطابق أي وصفة مراجعة مع جميع تفضيلاتك الحالية. جرّب تعديل مدة الطبخ أو تفضيلات النظام الغذائي، أو خطط يدوياً.');
 notice.textContent=hasAllergy?t('Suggestions exclude your selected allergens from the reviewed ingredient lists. Always check package labels and cross-contact before eating. This is not an allergy-free guarantee.','تستبعد الاقتراحات مسببات الحساسية المحددة من قوائم المكونات المراجعة. تحقق دائماً من الملصقات واحتمال التلامس العرضي قبل الأكل. لا يُعد ذلك ضماناً لخلو الطعام من مسببات الحساسية.'):low?t('No weight-loss calorie target has been set for this profile; balanced meal ideas remain available.','لم يتم تحديد هدف سعرات لإنقاص الوزن. تبقى أفكار الوجبات المتوازنة متاحة.'):'';

}
function reveal(){
 paint();$('personalizedOffer').hidden=false;$('personalizedFree').hidden=false;$('personalizedBenefits').hidden=false;loading.hidden=true;doneView.hidden=false;rememberShown();
}
async function getSample(locale){
 return api.request('/user/weekly-planner/sample?locale='+encodeURIComponent(locale),{cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(20000):undefined});
}
async function retrySample(){
 if(busy||leaving)return;busy=true;sampleError=null;ui.skeleton($('personalizedMeals'),3);
 try{sample=await getSample(lang());}
 catch(error){sampleError=error;}
 finally{busy=false;ui.ready($('personalizedMeals'));if(!leaving)paint();}
}
async function run(){
 if(busy||leaving)return;busy=true;failed=false;sampleError=null;completed=0;$('planLoadingError').replaceChildren();
 const requestedAnimation=firstVisit&&!reducedMotion;
 loading.hidden=!requestedAnimation;doneView.hidden=requestedAnimation;paintLoading();
 if(!requestedAnimation){$('personalizedOffer').hidden=false;$('personalizedFree').hidden=false;ui.skeleton($('personalizedMetrics'),4,'stat');ui.skeleton($('personalizedMeals'),3);}
 try{
   localeAtLoad=lang();
   state=await api.request('/user/weekly-planner',{cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(12000):undefined});
   if(leaving)return;
   if(state.access?.tier==='plus'){location.replace(route('meal-planner.html?welcome=1'));return;}
   if(state.preferences?.offer_dismissed_at){location.replace(route('healthy-day.html'));return;}
   if(!state.preferences?.is_configured){location.replace(route('planner-setup.html'));return;}
   const animate=!reducedMotion&&(firstVisit||(!seen&&!state.preferences?.offer_shown_at));
   loading.hidden=!animate;doneView.hidden=animate;paintLoading();
   // Fetch immediately. Only reveal completed stages gradually on the first visit.
   const sampleTask=getSample(localeAtLoad).then(value=>({value}),error=>({error}));
   await advance(4,animate);
   const result=await sampleTask;if(leaving)return;
   sample=result.value||{meals:[]};sampleError=result.error||null;
   if(!sampleError)await advance(7,animate);
   if(leaving)return;ui.ready($('personalizedMetrics'));ui.ready($('personalizedMeals'));reveal();
   // Tracking that the offer was shown must never delay or block the result.
   if(!state.preferences?.offer_shown_at)api.request('/user/weekly-planner/offer',{method:'POST',body:{action:'shown'},signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(5000):undefined}).catch(()=>{});
 }catch(error){
   if(leaving)return;failed=true;paintLoading();
   if(state?.preferences?.is_configured){sampleError=error;sample={meals:[]};reveal();return;}
   loading.hidden=false;doneView.hidden=true;ui.state($('planLoadingError'),{error,description:t('Your saved preferences are safe. Try again or continue free.','\u062a\u0641\u0636\u064a\u0644\u0627\u062a\u0643 \u0645\u062d\u0641\u0648\u0638\u0629. \u0623\u0639\u062f \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629 \u0623\u0648 \u062a\u0627\u0628\u0639 \u0645\u062c\u0627\u0646\u0627\u064b.'),retry:run});$('planLoadingError').scrollIntoView({block:'nearest'});
 }finally{busy=false;if(!leaving&&localeAtLoad!==lang()&&!failed)run();}
}
window.addEventListener('tabkha:language-ready',()=>{paintLoading();if(!doneView.hidden&&state&&!busy)paint();});
window.addEventListener('tabkha:language-changed',()=>{if(!busy&&localeAtLoad!==lang())run();else paintLoading();});
paintLoading();run();
})();
