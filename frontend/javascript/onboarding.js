(() => {
'use strict';
const $ = id => document.getElementById(id), form = $('obForm'), fields = form.elements, api = window.SahteinApi;
const copy = {
adultAgeAuto:['Age is calculated from your date of birth. Adult nutrition estimates require age 20 or older.','يُحسب العمر من تاريخ الميلاد. تقديرات البالغين متاحة لمن بلغ ٢٠ عاماً.'],
sedentary:['Mostly seated','قليل الحركة'],sedentaryHint:['Little daily activity','جلوس أغلب اليوم'],extreme:['Extremely active','نشاط مرتفع جداً'],extremeHint:['Very demanding daily activity','نشاط يومي مكثف'],
bmr:['Estimated resting energy (BMR)','الأيض الأساسي التقديري'],suggestedDaily:['Suggested daily calories','هدف السعرات اليومي المقترح'],referenceRange:['Illustrative starting range','نطاق بداية تقديري'],macroTitle:['Suggested macronutrients','توزيع العناصر الغذائية المقترح'],carbs:['Carbohydrates','الكربوهيدرات'],fat:['Fats','الدهون'],proteinLabel:['Protein','البروتين'],grams:['g','غ'],caloriesDay:['kcal/day','سعرة يومياً'],obesity_1:['Obesity class I','السمنة من الدرجة الأولى'],obesity_2:['Obesity class II','السمنة من الدرجة الثانية'],obesity_3:['Obesity class III','السمنة من الدرجة الثالثة'],targetGoalHint:['An optional starting estimate, not a prescription.','تقدير اختياري كبداية، وليس وصفة طبية.'],lowBmiNote:['The recorded measurements fall in the low BMI range. No weight-loss calorie target was generated.','تقع القياسات المسجلة ضمن نطاق مؤشر كتلة الجسم المنخفض؛ لذلك لم يتم تحديد هدف لسعرات إنقاص الوزن.'],allergyPreviewNote:['We will filter reviewed ingredient lists based on your selected allergies. Check labels and possible cross-contact before eating.','سنستبعد المكونات المرتبطة بالحساسيات التي حددتها من الوصفات المراجعة. تحقق من الملصقات واحتمال التلامس العرضي قبل الأكل.'],nextStepTitle:['Your preferences are saved','تم حفظ تفضيلاتك'],nextStepHint:['Review meal ideas and subscription options next. You can continue for free.','الخطوة التالية: معاينة أفكار الوجبات وخيارات الاشتراك، مع إمكانية المتابعة مجاناً.'],preferencesSummary:['Your preferences','تفضيلاتك'],estimateNoTarget:['No goal-specific numerical target has been set. Balanced meal ideas remain available.','لم يتم تحديد هدف رقمي خاص بالوزن. ما زالت أفكار الوجبات المتوازنة متاحة.'],

walkthroughLabel:['How your preview is prepared','كيف يتم إعداد المعاينة'],viewReady:['View my preview now','عرض المعاينة الآن'],previewReadyHint:['Your preview is ready. Here is how your choices were used.','أصبحت المعاينة جاهزة. هكذا تؤثر اختياراتك في الاقتراحات.'],
stageGoal:['Reviewing your goal','مراجعة هدفك'],stageDiet:['Using your dietary preferences','مراعاة التفضيلات الغذائية'],stageAllergy:['Reviewing your allergy settings','مراجعة إعدادات الحساسية'],stageTime:['Considering your cooking time','مراعاة وقت الطهي'],stageIdeas:['Preparing recipe suggestions','تجهيز اقتراحات الوصفات'],
stageRecorded:['Preferences saved','تم حفظ التفضيلات'],stageNoRestrictions:['No restrictions recorded','لا توجد قيود مسجلة'],stageNoAllergy:['No allergies recorded','لا توجد حساسيات مسجلة'],stageAllergyBlocked:['Automatic suggestions are unavailable with recorded allergies','الاقتراحات الآلية غير متاحة عند تسجيل حساسية'],stageNoTime:['Any cooking time','أي وقت للطهي'],stagePending:['Matching published recipes','مطابقة الوصفات المنشورة'],stageReady:['Matching recipe suggestions are ready','اقتراحات الوصفات المطابقة جاهزة'],stageCount:['selected','تم اختيارها'],

ageBalanced:['Users under 20 can explore balanced meal ideas without adult BMI or calorie targets.','يمكن لمن هم دون ٢٠ عاماً متابعة اقتراحات الوجبات المتوازنة دون مؤشر كتلة الجسم أو أهداف السعرات المخصصة للبالغين.'],
balancedContinue:['Continue with balanced meals','متابعة الوجبات المتوازنة'],ageUnknown:['You can continue with balanced meals without confirming your age.','يمكنك متابعة الوجبات المتوازنة دون تأكيد العمر.'],
ageAssessment:['Adult BMI and calorie estimates are not provided for users under 20, or when age is not confirmed. You can continue with balanced meal ideas.','لا تُعرض تقديرات مؤشر كتلة الجسم والسعرات للبالغين لمن هم دون ٢٠ عاماً أو إذا لم يتم تأكيد العمر. يمكنك متابعة أفكار الوجبات المتوازنة.'],

formalExample:['For example: إعداد وصفة جديدة','مثال: إعداد وصفة جديدة'],levantineExample:['For example: نعمل طبخة جديدة','مثال: نعمل طبخة جديدة'],customTime:['Or set a custom time','أو حدد وقتاً مخصصاً'],timePlaceholder:['—','—'],

dobPlaceholder:['Day / month / year','اليوم / الشهر / السنة'],
arabicTone:['Arabic writing style','أسلوب اللغة العربية'],formalTone:['Modern Standard Arabic','العربية الفصحى'],levantineTone:['Jordanian / Levantine Arabic','اللهجة الأردنية والشامية'],toneHint:['You can change this anytime in your profile.','يمكن تعديل هذا الاختيار من الملف الشخصي في أي وقت.'],preparingFinal:['Organizing your recipe preview','تنظيم معاينة الوصفات'],closeOffer:['Close plan offer','إغلاق عرض الاشتراك'],

noDiet:['No dietary restrictions','ما عندي قيود بالأكل'],noAllergy:['No known allergies','ما عندي حساسية معروفة'],
useEstimate:['Use my suggested goal-based calorie estimate for planning','استخدام تقدير السعرات وفق هدفي للتخطيط'],estimateConsent:['Optional. For adults 20–78, not during pregnancy or breastfeeding or for a medically prescribed diet.','اختياري للبالغين من ٢٠ إلى ٧٨ سنة، وليس للحامل أو المرضعة أو لمن يتبع نظاماً طبياً.'],
assessmentKicker:['Your personal overview','ملخصك الشخصي'],assessmentTitle:['Here is your starting point','هاي نقطة البداية إلك'],assessmentHint:['Based on the information you shared. BMI is a screening measure, not a diagnosis, and energy needs are estimates.','حسب المعلومات اللي شاركتيها. مؤشر كتلة الجسم مؤشر عام وليس تشخيصاً، والسعرات تقديرية.'],
category:['BMI range','فئة مؤشر كتلة الجسم'],underweight:['Underweight range','نطاق الوزن المنخفض'],healthy_weight:['Healthy weight range','نطاق الوزن الصحي'],overweight:['Overweight range','نطاق الوزن الزائد'],obesity:['Obesity range','نطاق السمنة'],
noEstimate:['Provide age, height, weight, sex and activity to estimate daily energy. You can still create meal ideas without a calorie target.','أدخلي العمر والطول والوزن والجنس والنشاط لتقدير السعرات اليومية. فيك تكمّلي بدون هدف سعرات.'],
targetApplied:['Your estimated maintenance energy will guide meal portions, not prescribe a weight-loss diet.','رح نستخدم تقدير المحافظة على الوزن كمرجع للحصص، مش كحمية لتنزيل الوزن.'],targetOptional:['This is your approximate maintenance energy, not a prescribed target or limit.','هذا تقدير سعرات المحافظة على الوزن، مش هدف إلزامي أو حد للأكل.'],prepareNow:['Get my personalized plan','احصل على خطتي الشخصية'],

preparingTitle:['Preparing your meal ideas','بنجهّز أفكار وجباتك'],preparingHint:['Matching recipes to your preferences and cooking time.','بنطابق الوصفات مع تفضيلاتك ووقت الطبخ اللي اخترتيه.'],weeklyPlus:['TABKHA PLUS · 7 DAYS','طبخة بلس · ٧ أيام'],plusReady:['Your full week is included','خطتك الأسبوعية ضمن اشتراكك'],plusReadyHint:['Create seven days of meal ideas, then review and save your plan.','جهّزي اقتراحات وجبات لسبعة أيام، وراجعي الخطة قبل حفظها.'],manualPlan:['Plan my own meals','أخطط وجباتي بنفسي'],

brandName:['Tabkha','طبخة'],
title:['Make Tabkha yours','طبخة على ذوقك'],intro:['Tell us what works for you, and we’ll suggest meals that fit your day.','خبرينا شو بناسبك، ومنقترح عليكِ وجبات بتلائم يومك.'],
optionalSteps:['Optional · edit anytime','اختياري · عدّلي بأي وقت'],stepGoal:['Goal','الهدف'],stepLifestyle:['Lifestyle','نمط الحياة'],stepFood:['Preferences','التفضيلات'],stepRoutine:['Routine','الروتين'],
sideKicker:['From our kitchen to yours','من مطبخنا لمطبخك'],sideTitle:['Good food, your way.','أكل بتحبّيه، بطريقتك.'],sideDescription:['Discover recipes and track your day for free.','اكتشفي وصفات وسجّلي يومك مجاناً.'],
sideLifestyle:['Little details, better suggestions','تفاصيل صغيرة، واقتراحات أقرب إلك'],sideLifestyleText:['Share only what you feel comfortable sharing.','شاركينا بس المعلومات اللي بترتاحي تشاركيها.'],sideFood:['Made for your taste','وصفات على ذوقك'],sideFoodText:['Choose what suits you.','اختاري الأكل اللي بناسبك.'],sideRoutine:['A plan that fits your day','أكل يناسب يومك'],sideRoutineText:['Your time and preferences come first.','وقتك وتفضيلاتك بالأول.'],sideDone:['A little inspiration for today','أفكار لوجباتك اليوم'],sideDoneText:['Your preferences are saved.','تفضيلاتك محفوظة، ابدئي على راحتك.'],
selectedGoal:['Your goal','هدفك المختار'],lifestyleSummary:['Your lifestyle','نمط حياتك'],foodSummary:['Your preferences','تفضيلاتك'],routineSummary:['Your routine','روتينك'],completedSummary:['All set!','كل شي جاهز!'],noneSelected:['Not specified yet','لسا ما اخترتي'],dietCount:['Diet preferences','تفضيلات الأكل'],allergyCount:['Allergies','الحساسية'],optionalMeasure:['Optional','اختياري'],editLater:['You can edit your choices anytime.','بتقدري تعدّلي خياراتك بأي وقت.'],editable:['Your preferences can always be changed.','بتقدري تعدّلي تفضيلاتك بأي وقت.'],pauseMotion:['Pause motion','إيقاف الحركة'],resumeMotion:['Resume motion','تشغيل الحركة'],lightHint:['Some movement','حركة بسيطة'],moderateHint:['Regular movement','حركة منتظمة'],activeHint:['Very active','حركة عالية'],noneHint:['Optional','اختياري'],visualSaved:['Preferences saved','تم حفظ التفضيلات'],estimateLater:['Your estimate is calculated after saving.','منحسب تقدير احتياجاتك بعد الحفظ.'],selectedDetails:['Based on your own choices.','بناءً على اختياراتك.'],multiHint:['Choose any that apply.','اختاري كل اللي بناسبك.'],clearChoices:['Clear selections','امسحي الاختيارات'],activityHint:['Think about a typical day, not just workouts.','فكّري بيومك العادي، مو بس وقت الرياضة.'],noLimit:['Any time','أي وقت'],heightExample:['e.g. 165','مثلاً ١٦٥'],weightExample:['e.g. 64','مثلاً ٦٤'],timeExample:['e.g. 30','مثلاً ٣٠'],targetExample:['Optional · e.g. 1850','اختياري · مثلاً ١٨٥٠'],minutes:['min','دقيقة'],complete:['Setup complete','تمام، خلصنا!'],continueLifestyle:['Continue to lifestyle','كمّلي لنمط الحياة'],continueFood:['Continue to preferences','كمّلي للتفضيلات'],continueRoutine:['Continue to routine','كمّلي للروتين'],adultTargetError:['Confirm your age before setting a calorie target.','أكّدي عمرك أولاً عشان تضيفي هدف السعرات.'],ageConflict:['The birth date entered indicates an age below 20. Choose balanced meals instead.','تاريخ الميلاد أقل من ٢٠ سنة. ارجعي واختاري أكل متوازن.'],
balancedDetail:['A variety of everyday meals','وجبات متنوعة لكل يوم'],loseDetail:['Support your weight goal','أفكار تناسب هدفك'],maintainDetail:['Keep a steady routine','حافظي على روتينك'],gainDetail:['Meals for your weight goal','وجبات تناسب هدفك'],bulkDetail:['Focus on protein in your meals','اهتمي بالبروتين بوجباتك'],
goalHeading:['What would you like to achieve?','شو حابة تحققي؟'],goalHint:['Pick one goal. You can always change it later.','اختاري هدف واحد، وبتقدري تغيّريه بعدين.'],balanced:['Eat more balanced meals','أكل متوازن'],lose:['Lose weight','نزول الوزن'],maintain:['Maintain weight','المحافظة على الوزن'],gain:['Gain weight','زيادة الوزن'],bulk:['Build muscle','بناء العضلات'],adult:['I am 20 or older','عمري ٢٠ سنة أو أكثر'],adultHint:['Needed for weight goals, calorie targets and adult estimates.','عشان أهداف الوزن والسعرات وتقدير احتياجات الجسم.'],
aboutHeading:['A little about your lifestyle','احكيلنا شوي عن نمط حياتك'],optionalHint:['Optional. Leave anything blank that you prefer not to share.','اختياري. اتركي أي معلومة ما بتحبي تشاركيها فاضية.'],dob:['Date of birth','تاريخ الميلاد'],gender:['Sex for energy estimate','الجنس لحساب تقدير الطاقة'],height:['Height (cm)','الطول (سم)'],weight:['Weight (kg)','الوزن (كغم)'],activity:['Activity level','مستوى النشاط'],female:['Female','أنثى'],male:['Male','ذكر'],light:['Light','خفيف'],moderate:['Moderate','متوسط'],active:['Active','نشط'],none:['Not specified','غير محدد'],
foodHeading:['What do you like to eat?','شو بتحبي تاكلي؟'],diet:['Diet preferences','تفضيلات الأكل'],allergies:['Allergies','الحساسية الغذائية'],allergyHint:['We filter reviewed ingredient lists, but cannot verify package labels or cross-contact. Always check before eating.','نراجع قوائم المكونات، لكن لا يمكننا التحقق من ملصقات المنتجات أو التلامس العرضي. تحقق دائماً قبل الأكل.'],
scheduleHeading:['Make it fit your day','خلّي الخطة تناسب يومك'],time:['Maximum cooking time (minutes)','أقصى وقت للطبخ (دقائق)'],target:['Your existing daily calorie target','هدف السعرات اليومي إذا عندك هدف'],targetHint:['Only enter a target you already use. We do not prescribe a calorie deficit.','اكتبي هدفك الحالي فقط إذا عندك هدف. ما بنحدّد عجز سعرات كعلاج.'],
next:['Continue','كمّلي'],save:['Save and see a sample','احفظي وشوفي عيّنة'],back:['Back','رجوع'],skip:['Skip for now','تخطّي هلأ'],retry:['Try again','حاولي مرة ثانية'],step:['Step','الخطوة'],of:['of','من'],loading:['Loading your preferences…','جارٍ تحميل تفضيلاتك…'],saving:['Saving your preferences…','جارٍ حفظ تفضيلاتك…'],failed:['Could not save. Your choices are still here; try again.','ما قدرنا نحفظ. اختياراتك موجودة، حاولي مرة ثانية.'],invalid:['Check the highlighted fields.','تأكدي من المعلومات المظلّلة.'],adultError:['Choose balanced meals or confirm that you are 20 or older.','اختاري أكل متوازن أو أكّدي إنك بعمر ٢٠ سنة أو أكثر.'],
resultHeading:['Your preferences are ready','تفضيلاتك جاهزة!'],resultHint:['These are suggestions, not a dietitian-reviewed diet. You can edit preferences any time.','هاي اقتراحات، مش نظام غذائي راجعه أخصائي. بتقدري تعدّلي تفضيلاتك بأي وقت.'],sampleHeading:['A few ideas for your day','أفكار ليومك'],plus:['Unlock your full week with Plus','جهّزي أسبوعك الكامل مع بلس'],plusHint:['Plan your week, swap dishes and review the portions before saving.','خطّطي لأسبوعك وبدّلي الوجبات وراجعي الحصص قبل الحفظ.'],explore:['Explore Plus','شوفي اشتراك بلس'],openPlan:['Open my planner','افتحي مخطّطي'],continue:['Continue for free','كمّلي مجانًا'],edit:['Edit preferences','عدّلي تفضيلاتك'],bmi:['BMI (screening only)','مؤشر كتلة الجسم (للاسترشاد فقط)'],tdee:['Estimated maintenance energy','تقدير طاقة المحافظة على الوزن'],kcal:['kcal','سعرة'],protein:['g protein','غ بروتين'],noSample:['No matching suggestions yet. Browse recipes or adjust your preferences.','ما لقينا اقتراحات مناسبة هلأ. تصفّحي الوصفات أو عدّلي تفضيلاتك.'],sampleLoading:['Loading meal ideas…','جارٍ تحميل أفكار الوجبات…']
};
let step=0,ready=false,busy=false,saved=null,lookups=null;
const ar=()=>document.documentElement.lang==='ar', t=k=>copy[k]?(window.SahteinLang?.uiCopy?.(...copy[k])??copy[k][ar()?1:0]):k;
const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
// One small vector icon system for goals, preferences, activity and form labels.
const iconPaths={
 balanced:'M12 3a9 9 0 1 0 9 9M12 6a6 6 0 1 0 6 6M13 11c0-4 3-7 8-8 0 5-3 8-8 8Zm0 0-2 2',
 lose:'M5 4h14l2 15H3L5 4Zm3 5a4 4 0 0 1 8 0m-4 2v4m-2-2 2 2 2-2',
 maintain:'M12 3v15M5 20h14M4 7h16M6 7l-3 6h6L6 7Zm12 0-3 6h6l-3-6Z',
 gain:'M5 4h14l2 15H3L5 4Zm3 5a4 4 0 0 1 8 0m-4 6v-4m-2 2 2-2 2 2',
 bulk:'M3 9v6m3-8v10m12-10v10m3-8v6M6 12h12M2 11h1m18 0h1',
 female:'M12 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12Zm0 12v6m-3-3h6',
 male:'M10 9a6 6 0 1 0 6 6c0-1.4-.5-2.7-1.3-3.8L21 5m-5 0h5v5',
 light:'M12 3a1.6 1.6 0 1 0 0 3.2A1.6 1.6 0 0 0 12 3ZM11 7l-2 5 3 3 1 6m-4-9-4 8m7-9 5 2',
 moderate:'M14 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm-1 4-4 5 4 3 2 6m-5-8-5 6m7-9 4 1 3-2M3 8h4M2 11h3',
 active:'M16 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm-2 4-5 5 4 3 5 5m-9-8-4 7m9-9 4 1 3-3M2 7h5M1 10h4',
 none:'M5 12h14m-14 0a7 7 0 0 1 14 0 7 7 0 0 1-14 0Z',
 shield:'M12 3c3 2 6 3 8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6c2 0 5-1 8-3Zm-3 9 2 2 4-4',
 leaf:'M4 19C2 14 5 7 20 4c0 10-5 15-12 15H4Zm0 0 10-9',
 sprout:'M12 21v-9C4 12 3 7 4 4c5 0 8 3 8 8 0-6 3-9 8-9 0 6-3 9-8 9M6 21h12',
 carrot:'M19 5c-2-2-5-1-7 1L4 20c-.3.6.2 1.1.8.8L19 12c3-2 3-5 0-7Zm-3 1 3 3M9 12l3 3m1-7 3 3M19 5l3-3m-5 3V2m4 5h2',
 milk:'M8 3h8v4l3 4v10H5V11l3-4V3Zm0 4h8M5 11h14M9 15h6m-6 3h4',
 wheat:'M12 21V3m0 7C8 10 6 7 6 5c4 0 6 2 6 5Zm0 5c-4 0-6-3-6-5 4 0 6 2 6 5Zm0 5c-4 0-6-3-6-5 4 0 6 2 6 5Zm0-10c4 0 6-3 6-5-4 0-6 2-6 5Zm0 5c4 0 6-3 6-5-4 0-6 2-6 5Zm0 5c4 0 6-3 6-5-4 0-6 2-6 5Z',
 nut:'M12 3c5 0 8 5 8 9 0 5-3 8-8 9-5-1-8-4-8-9 0-4 3-9 8-9Zm0 0c-2 3-2 5 0 8-2 3-2 6 0 10m-7-8 3 2m8-2 3-2',
 peanut:'M7 4c-3 1-4 4-2 7l2 2c-1 4 2 7 5 7 4 0 7-4 5-7l-2-2c1-4-2-8-6-7L7 4Zm1 4 2 2m2 5 2 2M7 13l8-2',
 egg:'M12 3c-4 0-7 7-7 11a7 7 0 0 0 14 0c0-4-3-11-7-11Zm-4 12c0 1.5 1 3 3 3',
 sesame:'M7 4c2 0 3 4 1 5S4 6 7 4Zm10 1c2 1 1 4-1 5s-2-4 1-5ZM5 13c3-1 5 2 3 4s-4-2-3-4Zm10 1c3-1 4 2 2 4s-4-2-2-4ZM11 9c2-1 4 2 2 4s-4-1-2-4Z',
 fish:'M3 12s5-6 11-3l7-4-2 7 2 7-7-4c-6 3-11-3-11-3Zm6-1h.01M11 8q3 4 0 8',
 soy:'M4 18C8 18 18 13 20 4c-6 0-12 4-15 9-1 2-1 5-1 5ZM8 14a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Zm5-4a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0Z',
 shellfish:'M19 6a7 7 0 1 0-9 10l-2 4 4-1 3 2 1-5c4-2 5-6 3-10ZM5 8l4 1m-1-5 2 4m5-5-1 5m5 0-4 3m1 5-4-3M19 6l2-2',
 ruler:'M5 3h14v18H5V3Zm0 4h6m-6 4h4m-4 4h6m-6 4h4',
 scale:'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm3 7a4 4 0 0 1 8 0m-4 0 2-3',
 calendar:'M4 6h16v15H4V6Zm4-3v6m8-6v6M4 11h16m-12 4h2m4 0h2',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l4 2',
 book:'M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2V5Zm9 2v14',
 chat:'M4 5h16v12H9l-5 4V5Zm4 5h8m-8 3h5',
 energy:'M13 2 5 14h6l-1 8 9-12h-6l1-8'
};
const foodIcons={'dairy-free':'milk','gluten-free':'wheat','nut-free':'nut',vegan:'sprout',vegetarian:'carrot',egg:'egg',milk:'milk',sesame:'sesame',fish:'fish',soy:'soy',peanuts:'peanut',wheat:'wheat',shellfish:'shellfish','tree-nuts':'nut'};
// Small food illustrations use a warm, food-specific palette. All markup is authored
// here; lookup text and slugs only choose a known icon and never provide SVG code.
const foodIllustrations={
 balanced:[['M3 11h18a9 9 0 0 1-18 0Z','#d0a761','#6a5134'],['M6 11C5 7 8 5 12 8c0-5 5-6 7-4 0 4-2 7-7 7','#87ad75','#2f6946'],['M8 18h8','none','#6a5134']],
 shield:[['M12 2.7 20 6v6c0 4.5-3.2 7.6-8 9.4C7.2 19.6 4 16.5 4 12V6Z','#b9d2ae','#356547'],['m8 12 2.5 2.5 5-5','none','#356547']],
 milk:[['M7 3h9l3 4v14H5V7Z','#edf3fa','#456879'],['M7 3v4h12M5 7h2v14','#a8c8d8','#456879'],['M8.5 11h7v6h-7Z','#b3d9e1','#456879'],['M12 12.5c-1.5 2-2.3 2.7-1.1 3.3 1.2.6 2 0 2-1 0-.7-.4-1.4-.9-2.3Z','#fff8ea','#456879']],
 wheat:[['M12 22V3','none','#816023'],['M12 8C7 8 5 5 5 3c4 0 6 2 7 5Zm0 4c-5 0-7-3-7-5 4 0 6 2 7 5Zm0 4c-5 0-7-3-7-5 4 0 6 2 7 5Z','#e6b969','#816023'],['M12 8c5 0 7-3 7-5-4 0-6 2-7 5Zm0 4c5 0 7-3 7-5-4 0-6 2-7 5Zm0 4c5 0 7-3 7-5-4 0-6 2-7 5Z','#f1cf87','#816023']],
 nut:[['M11 3C6 3 3 8 4 13c1 5 4 8 8 8s8-4 8-9c0-5-4-9-9-9Z','#c99a63','#80552f'],['M11 3c-2 3-2 6 1 9-2 3-2 6 0 9M5 11l3 2m7-4 4 3m-13 4 3 1m6-1 2 2','none','#80552f']],
 peanut:[['M7 4c-4 1-5 5-2 8l2 2c-1 4 2 7 5 7 5 0 8-4 5-8l-2-2c2-4-2-9-6-8L7 4Z','#e0b679','#946638'],['M6 8l3 1m-3 2 6 2m-2 3 4 1m1-3 2 1m-7-9 2 2','none','#946638']],
 egg:[['M12 2.8c-4.3 0-8 7.2-8 11.5a8 8 0 0 0 16 0c0-4.3-3.7-11.5-8-11.5Z','#fff5df','#876a4a'],['M9 13a4.2 4.2 0 1 0 8.4 0 4.2 4.2 0 0 0-8.4 0Z','#eab65a','#bd8731'],['M6.5 14.5c0 2 1.1 3.7 2.7 4.2','none','#c9ab7a']],
 sesame:[['M3 7c1-3 5-2 5 1s-4 4-5-1Zm8-2c1-3 5-2 5 1s-4 4-5-1Zm6 7c1-3 5-2 5 1s-4 4-5-1ZM5 15c1-3 5-2 5 1s-4 4-5-1Zm7 3c1-3 5-2 5 1s-4 4-5-1Z','#deb67c','#8d6235']],
 fish:[['M3 12c4-5 8-6 13-2l5-4v12l-5-4c-5 4-9 3-13-2Z','#87b8ad','#366a68'],['M13 8.5c-1 2-1 5 0 7','none','#366a68'],['M7 11.7h.01','none','#274747']],
 soy:[['M3 18C5 8 13 3 21 3c-1 10-9 17-18 15Z','#9ec785','#44734c'],['M6 14c0-2 2.5-2.8 3.5-.9S6.8 16 6 14Zm5-4c0-2 2.5-2.8 3.5-.9S11.8 12 11 10Zm5-3c0-1.5 2-2 2.7-.5S16.6 8.5 16 7Z','#e8e7ab','#44734c']],
 shellfish:[['M20 8a8 8 0 1 0-10 10l-2 3 4-1 3 1 1-5c3-2 5-5 4-8Z','#e8a38d','#9e5643'],['M4 7 9 9m-1-6 3 5m4-5-2 5m7 0-5 3m1 5-4-3M20 6l2-2','none','#9e5643']],
 sprout:[['M12 22v-9','none','#396a48'],['M12 13C5 13 3 9 3 4c6 0 9 3 9 9Z','#a1c88d','#396a48'],['M12 13c0-6 4-10 9-10 0 6-4 10-9 10Z','#72a66d','#396a48']],
 carrot:[['M18 6c-2-1-4 0-6 2L3 21l13-7c4-2 5-6 2-8Z','#e69b53','#9b6034'],['M17 6c-3-2-2-5-2-5 3 1 5 3 4 5 2-2 4-2 4-2-1 3-3 4-5 3Z','#86ab66','#46764f'],['M10 12l3 2m-6 2 2 2','none','#9b6034']]
};
// Goal illustrations match the colored food choices, without implying that one
// body type or goal is better than another.
const goalIllustrations={
 balanced:[['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z','#f5edda','#607854'],['M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z','#fffaf0','#91a07b'],['M12 5v7h7A7 7 0 0 0 12 5Z','#97b882','#638756'],['M12 12v7a7 7 0 0 0 7-7Z','#dfa976','#a97846'],['M12 12 6 8a7 7 0 0 0 6 11Z','#e7c67d','#b39653']],
 lose:[['M5 4h14l2 16H3L5 4Z','#e6c6a8','#946247'],['M7.5 7h9l.5 6H7l.5-6Z','#fff3dc','#946247'],['M12 8v3l1.8 1','none','#946247'],['M12 14v4m-2-2 2 2 2-2','none','#8b674b']],
 maintain:[['M12 3v16m-6 2h12M4 7h16','none','#58758a'],['M6 7 2 14h8L6 7Zm12 0-4 7h8l-4-7Z','#a8c3cf','#58758a'],['M2 14c.5 2 2 3 4 3s3.5-1 4-3m4 0c.5 2 2 3 4 3s3.5-1 4-3','none','#58758a']],
 gain:[['M5 4h14l2 16H3L5 4Z','#e9d29b','#927641'],['M7.5 7h9l.5 6H7l.5-6Z','#fff5db','#927641'],['M12 8v3l-1.8 1','none','#927641'],['M12 18v-4m-2 2 2-2 2 2','none','#927641']],
 bulk:[['M7 10h10v4H7Z','#a9a7bd','#665b7e'],['M3 7h4v10H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Zm14 0h4a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-4Z','#c9a7a2','#805e65'],['M7 5h3v14H7V5Zm7 0h3v14h-3Z','#d6c9dc','#665b7e']]
};
function obIcon(key,blocked=false,cls='ob-icon'){
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('fill','none');icon.setAttribute('stroke','currentColor');icon.setAttribute('stroke-width','1.7');icon.setAttribute('stroke-linecap','round');icon.setAttribute('stroke-linejoin','round');icon.setAttribute('aria-hidden','true');
 const illustration=cls.includes('ob-food-icon')?foodIllustrations[key]:cls.includes('ob-goal-icon')?goalIllustrations[key]:null;
 function path(d,fill,stroke,width=1.25){const p=document.createElementNS(icon.namespaceURI,'path');p.setAttribute('d',d);if(fill)p.setAttribute('fill',fill);if(stroke)p.setAttribute('stroke',stroke);p.setAttribute('stroke-width',String(width));icon.append(p);return p;}
 if(illustration){for(const [d,fill,stroke] of illustration)path(d,fill,stroke);}
 else path(iconPaths[key]||iconPaths.shield,'none','currentColor',1.7);
 if(blocked){
    if(illustration){path('M18.5 14.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z','#fff8ed','#a45138',1.5);path('m16 16 5 5','none','#a45138',1.8);}
    else path('M3 3l18 18','none','#a85339',2.2);
 }
 const box=node('span',null,cls);box.dataset.icon=key;box.setAttribute('aria-hidden','true');box.append(icon);return box;
}
const goalIcon=key=>obIcon(key,false,'ob-goal-icon');
function staticIcons(){document.querySelectorAll('[data-ob-icon]').forEach(e=>{if(!e.firstElementChild)e.append(obIcon(e.dataset.obIcon));});}
const returnTo=()=>{const raw=new URLSearchParams(location.search).get('return');return window.TabkhaRoutes?.safeReturn(raw,'planner','/')||'../index.html';};
$('obSkip').href=returnTo();$('obFree').href=returnTo();
function choiceGroup(host,name,options){
  const chosen=fields[name]?.value??'';
  $(host).replaceChildren(...options.map(([value,label,hint])=>{
    const item=node('label',null,'ob-option'),i=node('input');i.type='radio';i.name=name;i.value=value;i.checked=chosen===value;
    const content=node('span',null,'ob-option-copy');content.append(node('strong',t(label)));if(hint)content.append(node('small',t(hint)));
    item.append(i,obIcon(({sedentary:'none',extreme:'active'})[value]||value||'none'),content);return item;
  }));
}

function localize(){staticIcons();document.querySelectorAll('[data-ob]').forEach(n=>n.textContent=t(n.dataset.ob));document.querySelectorAll('[data-ob-placeholder]').forEach(n=>n.placeholder=t(n.dataset.obPlaceholder));$('obGoals').setAttribute('aria-label',t('goalHeading'));document.querySelectorAll('[data-minutes]').forEach(n=>n.textContent=n.dataset.minutes===''?t('noLimit'):new Intl.NumberFormat(ar()?'ar-JO':'en').format(Number(n.dataset.minutes))+' '+t('minutes'));document.querySelector('.ob-time-options').setAttribute('aria-label',t('time'));$('obLanguage').title=ar()?'English':'العربية';$('obLanguage').setAttribute('aria-label',$('obLanguage').title);document.title=t('title')+' | Tabkha';const choice=form.querySelector('[name=goal]:checked')?.value||'balanced';$('obGoals').replaceChildren(...['balanced','lose','maintain','gain','bulk'].map(key=>{const label=node('label',null,'ob-goal'),input=node('input');input.type='radio';input.name='goal';input.value=key;input.checked=choice===key;const text=node('span',null,'ob-goal-text');text.append(node('strong',t(key)),node('small',t(key+'Detail')));label.append(goalIcon(key),text,input);return label;}));choiceGroup('obGender','gender',[['female','female'],['male','male']]);choiceGroup('obActivity','activity_level',[['sedentary','sedentary','sedentaryHint'],['light','light','lightHint'],['moderate','moderate','moderateHint'],['active','active','activeHint'],['extreme','extreme','extremeHint'],['','none','noneHint']]);document.querySelectorAll('[data-ob-aria]').forEach(n=>n.setAttribute('aria-label',t(n.dataset.obAria)));paint(false);}
function status(text,error=false){$('obStatus').textContent=text;$('obStatus').dataset.error=String(error);}
function updateTime(){document.querySelectorAll('[data-minutes]').forEach(n=>n.setAttribute('aria-pressed',String(fields.max_minutes.value===n.dataset.minutes)));syncRanges();}
function syncRanges(){fields.date_of_birth.dataset.empty=String(!fields.date_of_birth.value);document.querySelectorAll('[data-measure]').forEach(range=>{const input=fields[range.dataset.measure];range.dataset.empty=String(input.value==='');if(input.value!=='')range.value=input.value;const progress=input.value===''?0:Math.max(0,Math.min(100,(Number(range.value)-Number(range.min))/(Number(range.max)-Number(range.min))*100));range.style.setProperty('--ob-range-progress',progress+'%');});}
function updateVisual(){
 const done=!$('obResult').hidden||!$('obAssessment').hidden, format=new Intl.NumberFormat(ar()?'ar-JO':'en',{maximumFractionDigits:1}), info=$('obVisualData');
 $('obVisualStep').textContent=done?'✓':format.format(step+1)+' / '+format.format(4);
 $('obVisualLabel').textContent=t(done?'completedSummary':['selectedGoal','lifestyleSummary','foodSummary','routineSummary'][step]);
 $('obVisualNote').textContent=t(done?'editLater':['selectedDetails','estimateLater','selectedDetails','selectedDetails'][step]);
 function detail(label,value){const item=node('span',null,'ob-visual-pill');item.append(node('small',label),node('strong',value));return item;}
 const goal=fields.goal?.value||'balanced', summary=[];
 if(done){summary.push(detail(t('visualSaved'),t(goal)));if(saved?.estimate?.tdee!=null)summary.push(detail(t('tdee'),format.format(saved.estimate.tdee)+' '+t('kcal')));}
 else if(step===0){const goalVisual=node('div',null,'ob-visual-goal');goalVisual.append(goalIcon(goal),node('strong',t(goal)));summary.push(goalVisual);}
 else if(step===1){summary.push(detail(t('height'),fields.height_cm.value?format.format(Number(fields.height_cm.value)):t('noneSelected')),detail(t('weight'),fields.current_weight.value?format.format(Number(fields.current_weight.value)):t('noneSelected')));}
 else if(step===2){summary.push(detail(t('dietCount'),checked('obDiets').length?format.format(checked('obDiets').length):t('noDiet')),detail(t('allergyCount'),checked('obAllergies').length?format.format(checked('obAllergies').length):t('noAllergy')));if(checked('obAllergies').length)$('obVisualNote').textContent=t('allergyHint');}
 else{summary.push(detail(t('time'),fields.max_minutes.value?format.format(Number(fields.max_minutes.value))+' '+t('minutes'):t('noLimit')),detail(t('tdee'),t('estimateLater')));}
 info.replaceChildren(...summary);
}
function enteredAge(){
 const raw=fields.date_of_birth.value;if(!raw)return null;
 const birth=new Date(raw+'T12:00:00'),now=new Date();if(!Number.isFinite(birth.getTime()))return null;
 let age=now.getFullYear()-birth.getFullYear();if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))age--;return age;
}
function syncAge(){
 const age=enteredAge(),young=age!==null&&age<20;
 fields.adult_confirmed.checked=age!==null&&age>=20;fields.adult_confirmed.disabled=young;
 if(young){fields.adult_confirmed.checked=false;fields.use_estimated_target.checked=false;}
 fields.use_estimated_target.disabled=young||!fields.adult_confirmed.checked;
 if(fields.use_estimated_target.disabled)fields.use_estimated_target.checked=false;
 const incompatible=fields.goal.value!=='balanced'||Boolean(fields.daily_target.value);
 $('obAgeNotice').hidden=!young&&!(!fields.adult_confirmed.checked&&incompatible);
 $('obAgeNotice').textContent=t(young?'ageBalanced':'ageUnknown');
 $('obBalancedContinue').hidden=fields.adult_confirmed.checked||!incompatible;
}
function paint(focus=false){
  const active=form.querySelector('[data-step="'+step+'"]');
  form.querySelectorAll('[data-step]').forEach(n=>n.hidden=n!==active);
  $('obBar').value=step+1;
  const count=new Intl.NumberFormat(ar()?'ar-JO':'en');
  $('obStepText').textContent=t('step')+' '+count.format(step+1)+' '+t('of')+' '+count.format(4);
  $('obBack').hidden=step===0;
  $('obNextLabel').textContent=t(['continueLifestyle','continueFood','continueRoutine','save'][step]);
  document.querySelectorAll('[data-ob-stage]').forEach(item=>{
    const index=Number(item.dataset.obStage);item.dataset.state=index<step?'done':index===step?'current':'upcoming';
    item.querySelector('.ob-step-dot').textContent=index<step?'✓':count.format(index+1);item.querySelector('button').disabled=index>=step||busy;
    if(index===step)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
  });
  const done=!$('obResult').hidden||!$('obPreparing').hidden||!$('obAssessment').hidden;
  const title=done?'sideDone':['sideTitle','sideLifestyle','sideFood','sideRoutine'][step];
  const description=done?'sideDoneText':['sideDescription','sideLifestyleText','sideFoodText','sideRoutineText'][step];
  document.querySelector('[data-ob="sideTitle"]').textContent=t('sideTitle');
  document.querySelector('[data-ob="sideDescription"]').textContent=t('sideDescription');
  document.querySelector('.ob-layout').dataset.obPhase=done?'done':String(step);const photo=step===1&&!done?'kitchen-prep.webp':'levantine-table.webp';if(!$('obPhoto').getAttribute('src').endsWith(photo))$('obPhoto').src='../assets/editorial/'+photo;
  $('obNext').disabled=!ready||busy;$('obBack').disabled=busy;$('obSkip').hidden=done;updateTime();syncAge();updateVisual();
  if(focus){const heading=active.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});heading.scrollIntoView({block:'nearest'});}
}

function updateClear(){
 document.querySelectorAll('[data-clear]').forEach(btn=>btn.hidden=!$(btn.dataset.clear).querySelector('input:checked'));
 for(const host of ['obDiets','obAllergies']){const none=$(host).querySelector('[data-none]');if(none)none.setAttribute('aria-pressed',String(!checked(host).length));}
}
function checks(host,rows,selected){const none=node('button',null,'ob-none-choice');none.append(obIcon(host==='obDiets'?'balanced':'shield',false,'ob-icon ob-food-icon'),node('span',t(host==='obDiets'?'noDiet':'noAllergy')));none.type='button';none.dataset.none='';none.addEventListener('click',()=>{$(host).querySelectorAll('input:checked').forEach(i=>i.checked=false);updateClear();updateVisual();});$(host).replaceChildren(none,...rows.map(item=>{const label=node('label',null,'weekly-choice'),i=node('input');i.type='checkbox';i.value=String(item.id);i.checked=selected.map(String).includes(i.value);const mark=node('span','✓','ob-choice-mark');mark.setAttribute('aria-hidden','true');label.append(i,obIcon(foodIcons[item.slug]||'shield',host==='obDiets'&&item.slug?.endsWith('-free'),'ob-icon ob-food-icon'),node('span',item.name,'ob-food-name'),mark);return label;}));updateClear();}
const checked=id=>[...$(id).querySelectorAll('input:checked')].map(i=>Number(i.value));
function setFields(data){const p=data.preferences,a=data.about||{};fields.arabic_style.value=a.arabic_style||'formal';form.querySelector('[name=goal][value="'+p.goal+'"]').checked=true;fields.adult_confirmed.checked=!!p.adult_confirmed;fields.use_estimated_target.checked=p.target_mode==='estimated';for(const key of ['daily_target','max_minutes'])fields[key].value=p[key]??'';for(const key of ['date_of_birth','height_cm','current_weight','gender','activity_level'])fields[key].value=a[key]==='prefer not to say'?'':a[key]??'';checks('obDiets',lookups.dietary_preferences||[],p.diet_ids||[]);checks('obAllergies',lookups.allergies||[],p.allergy_ids||[]);}
async function init(){ready=false;paint();status(t('loading'));$('obRetry').hidden=true;try{const [data,items]=await Promise.all([api.request('/user/weekly-planner',{cache:'no-store'}),api.request('/lookups?groups=dietary_preferences,allergies&locale='+(ar()?'ar':'en'))]);lookups=items;setFields(data);ready=true;status('');paint();}catch(e){status(t('failed'),true);$('obRetry').hidden=false;}}
function valid(){
  const section=form.querySelector('[data-step="'+step+'"]');
  for(const i of section.querySelectorAll('input,select')){
    i.removeAttribute('aria-invalid');
    if(!i.checkValidity()){i.setAttribute('aria-invalid','true');i.focus();status(t('invalid'),true);return false;}
  }
  const goal=fields.goal.value;
  syncAge();
  if(step>=1&&(goal!=='balanced'||fields.daily_target.value)&&!fields.adult_confirmed.checked){
    const target=step===3;step=1;paint(true);status(t(target?'adultTargetError':'adultError'),true);fields.date_of_birth.focus();return false;
  }
  if(step>=1&&fields.date_of_birth.value&&fields.adult_confirmed.checked){
    const birth=new Date(fields.date_of_birth.value+'T12:00:00'),now=new Date();
    let age=now.getFullYear()-birth.getFullYear();
    if(now.getMonth()<birth.getMonth()||(now.getMonth()===birth.getMonth()&&now.getDate()<birth.getDate()))age--;
    if(age<20&&(goal!=='balanced'||fields.daily_target.value)){step=1;paint(true);status(t('ageConflict'),true);return false;}
    if(age<20)fields.adult_confirmed.checked=false;
  }
  return true;
}

const num=f=>f.value===''?null:f.valueAsNumber;
function assessment(data){
 const e=data.estimate||{},p=data.preferences||{},fmt=new Intl.NumberFormat(ar()?'ar-JO':'en',{maximumFractionDigits:1});
 const target=$('obTargetHero'),macro=$('obMacroSummary');
 target.hidden=e.suggested_target==null;target.replaceChildren();
 if(e.suggested_target!=null){
   const header=node('div',null,'ob-target-header');header.append(goalIcon(p.goal||'balanced'),node('strong',t(p.goal||'balanced')));
   target.append(header,node('small',t('suggestedDaily')),node('strong',fmt.format(e.suggested_target)+' '+t('caloriesDay'),'ob-target-number'),node('p',t('tdee')+': '+fmt.format(e.tdee)+' '+t('kcal')),node('small',t('referenceRange')+': '+fmt.format(e.target_range.min)+'–'+fmt.format(e.target_range.max)+' '+t('kcal')),node('small',t('targetGoalHint')));
 }
 $('obAssessmentStats').replaceChildren(...[e.bmi!=null?stat(t('bmi'),fmt.format(e.bmi)):null,e.bmi_category?stat(t('category'),t(e.bmi_class||e.bmi_category)):null,e.bmr!=null?stat(t('bmr'),fmt.format(e.bmr)+' '+t('kcal')):null,e.tdee!=null?stat(t('tdee'),fmt.format(e.tdee)+' '+t('kcal')):null].filter(Boolean));
 macro.hidden=!e.macros;macro.replaceChildren();
 if(e.macros){const m=e.macros,total=m.energy,ring=node('div',null,'ob-macro-ring'),inner=node('span',fmt.format(total)+' '+t('kcal'));
   ring.style.background='conic-gradient(#245442 0 '+(m.protein*4/total*100)+'%,#d8a354 '+(m.protein*4/total*100)+'% '+((m.protein*4+m.carbs*4)/total*100)+'%,#bd7354 0)';ring.append(inner);
   const list=node('div',null,'ob-macro-legend');for(const [key,label,color] of [['protein','proteinLabel','#245442'],['carbs','carbs','#d8a354'],['fat','fat','#bd7354']]){const line=node('div',null,'ob-macro-row'),dot=node('i');dot.style.background=color;line.append(dot,node('span',t(label)),node('strong',fmt.format(m[key])+' '+t('grams')+' · '+fmt.format(m.percentages[key])+'%'));list.append(line);}
   macro.append(node('h3',t('macroTitle')),ring,list);
 }
 const prefs=$('obPreferenceSummary');prefs.replaceChildren(node('h3',t('preferencesSummary')));
 const chips=node('div',null,'ob-assessment-chips');
 const labels=[t(p.goal||'balanced'),data.about?.activity_level?t(data.about.activity_level):null,p.max_minutes?fmt.format(p.max_minutes)+' '+t('minutes'):null,data.about?.arabic_style?t(data.about.arabic_style==='formal'?'formalTone':'levantineTone'):null,...(lookups?.dietary_preferences||[]).filter(x=>(p.diet_ids||[]).includes(x.id)).map(x=>x.name),...(lookups?.allergies||[]).filter(x=>(p.allergy_ids||[]).includes(x.id)).map(x=>t('allergies')+': '+x.name)];
 labels.filter(Boolean).forEach(x=>chips.append(node('span',x)));prefs.append(chips);
 $('obAssessment').classList.toggle('ob-no-target',e.suggested_target==null);
 $('obAssessmentNote').textContent=e.tdee==null?t(!data.preferences?.adult_confirmed?'ageAssessment':'noEstimate'):e.suggested_target!=null?t('targetGoalHint'):e.bmi_category==='underweight'?t('lowBmiNote'):t('estimateNoTarget');
 const nextHint=$('obNextStep').querySelector('p');nextHint.textContent=data.preferences?.allergy_ids?.length?t('allergyPreviewNote'):t('nextStepHint');
}
function stat(label,value){const n=node('div',null,'ob-stat');n.append(node('small',label),node('strong',value));return n;}
async function renderResult(data){$('obPlanOffer').hidden=true;const hasPlus=data.access?.tier==='plus';const offerTitle=$('obPlanOffer').querySelector('[data-ob=plus]'),offerHint=$('obPlanOffer').querySelector('[data-ob=plusHint]');offerTitle.textContent=t(hasPlus?'plusReady':'plus');offerHint.textContent=t(hasPlus?'plusReadyHint':'plusHint');const e=data.estimate||{},fmt=new Intl.NumberFormat(ar()?'ar-JO':'en',{maximumFractionDigits:1});$('obEstimate').replaceChildren(...[e.bmi!=null?stat(t('bmi'),fmt.format(e.bmi)):null,e.tdee!=null?stat(t('tdee'),fmt.format(e.tdee)+' '+t('kcal')):null].filter(Boolean));$('obUpgrade').hidden=data.access?.tier==='plus';$('obPlanner').hidden=data.access?.tier!=='plus';$('obSample').textContent=t('sampleLoading');try{const sample=await api.request('/user/weekly-planner/sample?locale='+(ar()?'ar':'en'),{cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(45000):undefined});$('obPreparingHint').textContent=t('preparingFinal');const meals=sample.meals||[];$('obSample').replaceChildren(...meals.map((meal,index)=>{let a=node('a');a.href='recipe-detail.html?id='+encodeURIComponent(meal.recipe_id);const order=node('span',fmt.format(index+1),'ob-meal-number');const info=node('span',null,'ob-meal-info');info.append(node('strong',meal.title),node('small',fmt.format(meal.calories)+' '+t('kcal')+' · '+fmt.format(meal.protein)+' '+t('protein')));a.append(order,info);return a;}));$('obPlanOffer').hidden=!meals.length;if(!meals.length)$('obSample').textContent=t(sample.reason==='allergies'?'allergyHint':'noSample');return meals.length>0;}catch(_){$('obSample').textContent=t('noSample');return false;}}
form.addEventListener('submit',async event=>{event.preventDefault();if(!ready||busy||!valid())return;status('');if(step<3){step++;paint(true);return;}busy=true;form.hidden=true;$('obProgress').hidden=true;$('obPreparing').hidden=false;paint();$('obPreparing').scrollIntoView({block:'nearest'});status(t('saving'));try{saved=await api.request('/user/weekly-planner/preferences',{method:'PUT',body:{goal:fields.goal.value,adult_confirmed:fields.adult_confirmed.checked,daily_target:fields.daily_target.value ? Number(fields.daily_target.value):null,use_estimated_target:fields.use_estimated_target.checked,max_minutes:num(fields.max_minutes),diet_ids:checked('obDiets'),allergy_ids:checked('obAllergies'),about:{date_of_birth:fields.date_of_birth.value||null,gender:fields.gender.value||null,arabic_style:fields.arabic_style.value,height_cm:num(fields.height_cm),current_weight:num(fields.current_weight),activity_level:fields.activity_level.value||null}}});$('obPreparing').hidden=true;$('obAssessment').hidden=false;window.SahteinLang?.rememberArabicStyle?.(saved.about?.arabic_style||fields.arabic_style.value,saved.about?.gender||fields.gender.value);localize();assessment(saved);$('obAssessment').scrollIntoView({block:'nearest'});}catch(e){$('obPreparing').hidden=true;form.hidden=false;$('obProgress').hidden=false;status(e.status===422&&!ar()?e.message:t('failed'),true);}finally{busy=false;paint();}});
$('obPrepareNow').addEventListener('click',()=>{
 if(!saved||busy)return;busy=true;
 location.assign(window.TabkhaRoutes?.href('subscribe.html?personalized=1&prepare=1')||'subscribe.html?personalized=1&prepare=1');
});
$('obBack').addEventListener('click',()=>{step--;status('');paint(true);});$('obRetry').addEventListener('click',init);$('obEdit').addEventListener('click',()=>{form.hidden=false;$('obProgress').hidden=false;$('obResult').hidden=true;step=0;status('');paint(true);});
document.addEventListener('click',event=>{if(event.target.closest('#tabkhaLanguageToggle')){event.stopImmediatePropagation();$('obLanguage').click();}},true);
 $('obLanguage').addEventListener('click',async()=>{const selected={diet:checked('obDiets'),allergy:checked('obAllergies')};const l=ar()?'en':'ar';localStorage.setItem('tabkha_language',l);localStorage.setItem('sahtein_language',l);window.SahteinLang?.setLanguage(l);document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';localize();try{lookups=await api.request('/lookups?groups=dietary_preferences,allergies&locale='+(ar()?'ar':'en'));checks('obDiets',lookups.dietary_preferences||[],selected.diet);checks('obAllergies',lookups.allergies||[],selected.allergy);}catch(_){}if(saved&&!$('obResult').hidden)renderResult(saved);if(saved&&!$('obAssessment').hidden)assessment(saved);});
$('obBalancedContinue').addEventListener('click',()=>{form.querySelector('[name=goal][value=balanced]').checked=true;fields.daily_target.value='';fields.use_estimated_target.checked=false;syncAge();status('');form.requestSubmit();});
fields.date_of_birth.addEventListener('change',()=>{const age=enteredAge();if(age!==null)fields.adult_confirmed.checked=age>=20;syncAge();});
fields.adult_confirmed.addEventListener('change',syncAge);
document.querySelectorAll('[data-minutes]').forEach(btn=>btn.addEventListener('click',()=>{fields.max_minutes.value=btn.dataset.minutes;updateTime();updateVisual();}));fields.max_minutes.addEventListener('input',updateTime);document.querySelectorAll('[data-clear]').forEach(btn=>btn.addEventListener('click',()=>{$(btn.dataset.clear).querySelectorAll('input:checked').forEach(i=>i.checked=false);updateClear();updateVisual();}));form.addEventListener('input',event=>{updateClear();syncRanges();syncAge();updateVisual();event.target.removeAttribute('aria-invalid');if($('obStatus').dataset.error==='true')status('');});
document.querySelectorAll('[data-step-jump]').forEach(btn=>btn.addEventListener('click',()=>{if(!busy&&Number(btn.dataset.stepJump)<step){step=Number(btn.dataset.stepJump);status('');paint(true);}}));
document.querySelectorAll('[data-measure]').forEach(range=>{function apply(){const input=fields[range.dataset.measure];input.value=range.value;range.dataset.empty='false';updateTime();updateVisual();}range.addEventListener('input',apply);range.addEventListener('change',apply);});
const reduced=matchMedia('(prefers-reduced-motion: reduce)');let motionPaused=reduced.matches;
function renderMotion(){document.body.dataset.obMotion=motionPaused?'paused':'running';$('obMotion').setAttribute('aria-pressed',String(motionPaused));$('obMotionText').textContent=t(motionPaused?'resumeMotion':'pauseMotion');$('obMotion').firstElementChild.textContent=motionPaused?'▶':'Ⅱ';}
$('obMotion').addEventListener('click',()=>{motionPaused=!motionPaused;renderMotion();});reduced.addEventListener('change',e=>{motionPaused=e.matches;renderMotion();});$('obLanguage').addEventListener('click',()=>setTimeout(renderMotion,0));
fields.date_of_birth.max=new Date().toISOString().slice(0,10);localize();renderMotion();init();
})();
