(() => {
    'use strict';
    const words = {"fullWeek":["Meal suggestions for 7 days","اقتراحات وجبات لمدة ٧ أيام"],"brand":["Tabkha","طبخة"],"planner":["Meal planner","مخطّط الوجبات"],"kicker":["Tabkha memberships","اشتراكات طبخة"],"title":["Make every week easier","اجعل كل أسبوع أسهل"],"intro":["Choose a billing period. Both Plus plans include the same features.","اختر مدة الاشتراك. تشمل باقتا بلس المزايا نفسها."],"test":["Demo prices only. No real charge.","الأسعار للديمو بس، وما في خصم حقيقي."],"free":["Tabkha Free","طبخة المجاني"],"zero":["Free","مجانًا"],"manual":["Browse and save recipes","تصفّح الوصفات وحفظ المفضلة"],"basic":["Build your meals manually; preview one day","خطّط يدوياً وعاين اقتراحات يوم واحد"],"one":["One meal suggestion per day in a preview","اقتراح وجبة واحد لكل يوم في المعاينة"],"freeCta":["Start free","ابدئي مجانًا"],"monthly":["Tabkha Plus Monthly","طبخة بلس الشهري"],"yearly":["Tabkha Plus Yearly","طبخة بلس السنوي"],"five":["Prepare up to 5 weekly previews","إعداد حتى ٥ معاينات أسبوعياً"],"three":["Up to 3 meal ideas per day","حتى ٣ أفكار وجبات يومياً"],"tracking":["Daily calorie tracking and journal","تسجيل السعرات والمذكرات اليومية"],"photo":["Log meals using a photo","تسجيل الوجبات بالصور"],"swaps":["Swap dishes and organize ingredients","تبديل الأطباق وتنظيم المكونات"],"monthlyCta":["Choose monthly","اختاري الشهري"],"yearlyCta":["Choose yearly","اختاري السنوي"],"same":["Same features as Plus Monthly","نفس مميزات بلس الشهري"],"annualBilling":["Yearly billing cycle","دورة اشتراك سنوية"],"manageNote":["Manage the subscription in Stripe","إدارة الاشتراك من Stripe"],"already":["This account has a Stripe test subscription.","عندك اشتراك Stripe تجريبي لهالحساب."],"manage":["Manage subscription","إدارة الاشتراك"],"checkout":["Test checkout","الدفع التجريبي"],"review":["Review your subscription","راجعي اشتراكك"],"back":["Back to plans","رجوع للباقات"],"hosted":["Enter card details on Stripe, never on Tabkha.","بيانات البطاقة بتندخل على صفحة Stripe، مش على طبخة."],"card":["Use 4242 4242 4242 4242, a future expiry date, and any 3-digit CVC. Do not enter a real card.","جرّبي 4242 4242 4242 4242، مع تاريخ مستقبلي وأي ٣ أرقام للـCVC. لا تستخدمي بطاقة حقيقية."],"pay":["Continue to Stripe","كمّلي على Stripe"],"refresh":["Check payment","تحقّقي من الدفع"],"month":["per month","بالشهر"],"year":["per year","بالسنة"],"disabled":["Payment is unavailable until Stripe test mode is connected.","الدفع مش متاح لحد ما ينربط Stripe التجريبي."],"failed":["Could not connect. Try again in a moment.","ما قدرنا نكمّل الاتصال. جرّبي بعد شوي."],"checking":["Checking with Stripe…","جاري التأكّد من Stripe…"],"pending":["Stripe has not confirmed payment yet. Check again in a moment.","Stripe لسه ما أكّد الدفع. جرّبي التحقّق بعد شوي."],"paid":["Your test subscription is active","اشتراكك التجريبي صار نشط"],"paidDetail":["Tabkha Plus is ready. No real money was charged.","بتقدري تستخدمي طبخة بلس. ما انخصم أي مبلغ حقيقي."],"cancel":["You left Stripe Checkout. You can reopen this session or return to the plans.","طلعتي من صفحة Stripe. بتقدري ترجعي لصفحة الدفع أو للباقات."],"expired":["This test checkout expired. Return to the plans to start again.","انتهت جلسة الدفع. ارجعي للباقات عشان تبدئي من جديد."],"due":["Stripe did not confirm an active paid period. Check your test subscription.","Stripe ما أكّد فترة اشتراك مدفوعة. راجعي اشتراكك التجريبي من صفحة الباقات."],"invalid":["Choose a plan first.","اختاري باقة بالأول."],"conflict":["This account has an open checkout or an existing subscription. Return to plans to manage it, or reopen the matching checkout.","في جلسة دفع مفتوحة أو اشتراك موجود. ارجعي للباقات لإدارته أو افتحي جلسة نفس الباقة."],"portalError":["Could not open the Stripe portal. Check that it is enabled in the test dashboard.","ما قدرنا نفتح إدارة الاشتراك. تأكّدي إن بوابة العملاء مفعّلة في وضع الاختبار."],"freeDesc":["Keep the essentials at no cost","استخدم المزايا الأساسية مجاناً"],"plus":["Tabkha Plus","طبخة بلس"],"plusDesc":["More options for your week","خيارات أكثر لأسبوعك"],"cycle":["Billing period","مدة الاشتراك"],"monthToggle":["Monthly","شهري"],"yearToggle":["Yearly","سنوي"],"choosePlus":["Review Plus plan","راجعي باقة بلس"],"sandbox":["Test mode","وضع الاختبار"],"saving":["less than monthly","توفير مقارنة بالشهري"],"reviewNote":["Check the plan and price before continuing to Stripe.","تأكّدي من الباقة والسعر قبل الانتقال لـStripe."],"summary":["Subscription summary","ملخّص اشتراكك"],"secure":["Payment via Stripe","الدفع عبر Stripe"],"testCard":["Test card","بطاقة الاختبار"],"expiryNote":["Use a future expiry and any 3-digit CVC. Never enter a real card.","تاريخ مستقبلي وأي ٣ أرقام للـCVC. لا تستخدمي بطاقة حقيقية."],"loading":["Loading plans…","عم نحمّل الباقات…"],"notReady":["Test payment unavailable","الدفع التجريبي مش متاح هلا"],"paymentReturn":["Test payment status","حالة الدفع التجريبي"],"returnNote":["Confirmation comes directly from Stripe.","التأكيد بيوصل مباشرة من Stripe."],"bestValue":["Best annual value","أفضل قيمة سنوية"],"monthlyNote":["Billed every month","يُدفع شهرياً"],"continueFree":["Continue with Free","المتابعة مجاناً"],"benefitsTitle":["What you get with Tabkha Plus","ماذا تحصل عليه مع طبخة بلس؟"],"benefitWeek":["Plan your whole week","خطّط لأسبوعك كاملاً"],"benefitWeekDesc":["See up to three suggested meals each day for seven days, when suitable recipes are available.","اعرض حتى ثلاثة اقتراحات للوجبات يومياً لمدة سبعة أيام عند توفر وصفات مناسبة."],"benefitRefresh":["More room to change your mind","مرونة أكبر لتغيير اختياراتك"],"benefitRefreshDesc":["Generate up to five weekly previews and swap dishes before saving your plan.","أنشئ حتى خمس معاينات أسبوعية وبدّل الأطباق قبل حفظ خطتك."],"benefitShop":["Know what to buy","اعرف ما تحتاج إلى شرائه"],"benefitShopDesc":["Review a combined ingredient checklist based on your selected meals.","راجع قائمة مجمّعة بالمكونات المطلوبة للوجبات التي اخترتها."],"benefitPhoto":["Log food with a photo","سجّل طعامك بصورة"],"benefitPhotoDesc":["Get editable food and portion estimates before adding a meal to your diary.","احصل على تقديرات قابلة للتعديل للطعام والحصص قبل تسجيل الوجبة."]};
    const $ = id => document.getElementById(id);
    const api = window.SahteinApi;
    const query = new URLSearchParams(location.search);
    const choice = ['monthly','yearly'].includes(query.get('plan')) ? query.get('plan') : null;
    const returned = query.get('return'), attempt = query.get('attempt') || '';
    const checkout = Boolean($('billingCheckout'));
    const lang = window.SahteinLang;
    const ar = () => lang?.isArabic() ?? true;
    const t = key => words[key]?(window.SahteinLang?.uiCopy?.(...words[key])??words[key][ar()?1:0]):'';
    let plans, configured = false, busy = false, state = '', completed = false, canManage = false;
    const show = key => { state = key; $('billingStatus').textContent = t(state); };
    function paintPrice(node,plan) {
        node.replaceChildren();
        if (!plan || !Number.isInteger(plan.amount)) return;
        const amount = document.createElement('bdi');
        amount.dir='ltr';
        amount.textContent=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',currencyDisplay:'code'}).format(plan.amount/100);
        const cycle = document.createElement('small');
        cycle.textContent=t(plan.interval);
        node.append(amount,' ',cycle);
    }
    function labels() {
        document.documentElement.lang = ar() ? 'ar' : 'en';
        document.documentElement.dir = ar() ? 'rtl' : 'ltr';
        document.querySelectorAll('[data-copy]').forEach(node=>node.textContent=t(node.dataset.copy));
        if (checkout) {
            if (choice) {
                $('planLabel').textContent=t(choice);
                paintPrice($('planPrice'),plans?.[choice]);
                $('billingBack').href='subscribe.html?plan='+choice;
            }
            $('billingPay').disabled = !configured || busy || !plans?.[choice];
            if (plans && !configured) $('billingPay').textContent=t('notReady');
            if (returned==='success') {
                $('checkoutTitle').textContent=t('paymentReturn');
                document.querySelector('[data-copy="reviewNote"]').textContent=t('returnNote');
            }
            $('billingSuccessLink').hidden = !completed;
            if (completed) $('checkoutTitle').textContent=t('paid');
        } else {
            paintPrice($('monthlyPrice'),plans?.monthly);
            paintPrice($('yearlyPrice'),plans?.yearly);
            const ratio=plans?.yearly?.amount/(12*plans?.monthly?.amount);
            const savings=$('billingSavings');
            savings.hidden=!(ratio>0 && ratio<1);
            const ribbon=document.querySelector('.billing-ribbon');if(ribbon)ribbon.hidden=savings.hidden;
            if (!savings.hidden) savings.textContent=new Intl.NumberFormat(ar()?'ar-JO':'en',{style:'percent',maximumFractionDigits:0}).format(1-ratio)+' '+t('saving');
            const equiv=$('billingAnnualEquivalent'),comparison=$('billingAnnualComparison');
            if(equiv&&comparison){
                const valid=Number.isInteger(plans?.yearly?.amount)&&Number.isInteger(plans?.monthly?.amount);
                equiv.hidden=!valid;comparison.hidden=savings.hidden;
                const price=value=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',currencyDisplay:'code'}).format(value/100);
                if(valid)equiv.textContent=price(plans.yearly.amount/12)+(ar()?' \u0634\u0647\u0631\u064a\u0627\u064b \u0628\u0627\u0644\u0645\u062a\u0648\u0633\u0637':' / month equivalent');
                if(!savings.hidden)comparison.textContent=(ar()?'\u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u0634\u0647\u0631\u064a \u0644\u0645\u062f\u0629 \u0633\u0646\u0629: ':'12 monthly payments: ')+price(plans.monthly.amount*12)+(ar()?' \u2022 \u0627\u0644\u062a\u0648\u0641\u064a\u0631: ':' • You save ')+price(plans.monthly.amount*12-plans.yearly.amount);
            }
            for(const [period,id] of [['monthly','billingMonthly'],['yearly','billingYearly']]){
                const dest='checkout.html?plan='+period;
                const link=$(id);
                link.href=api.token() ? dest : 'login.html?return='+encodeURIComponent(dest);
                link.hidden=canManage;
            }
            $('billingManage').hidden=!canManage;
        }
        show(state);
    }
    window.addEventListener('tabkha:language-ready',labels);
    const get = path => api.request(path,{cache:'no-store'});
    const post = (path,body={})=>api.request('/user/test-billing'+path,{method:'POST',body});
    function hosted(url, host) {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' || parsed.hostname !== host || parsed.port || parsed.username || parsed.password) throw Error('URL');
        location.assign(parsed.href);
    }
    async function verify() {
        if (busy || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(attempt)) {show('invalid');return;}
        busy=true; $('billingRefresh').disabled=true;show('checking');
        try {
            const result=await post('/verify',{attempt});
            completed=result.status==='active';
            const ended=result.status==='expired';
            $('billingRefresh').hidden=completed || ended;
            show(completed?'paidDetail':ended?'expired':result.status==='payment_due'?'due':'pending');
            if(completed){setTimeout(()=>location.replace(window.TabkhaRoutes?.href('meal-planner.html?welcome=1')||'meal-planner.html?welcome=1'),600);}
        } catch(error) {
            show(error.status===503?'disabled':error.status===404?'invalid':'failed');
        } finally {busy=false;$('billingRefresh').disabled=false;labels();}
    }
    if (checkout) {
        $('billingPay').addEventListener('click',async ()=>{
            if(busy || !configured || !choice) return;
            busy=true;labels();show('checking');
            try {
                const result=await post('/checkout',{plan:choice});
                if (/^checkout\.html\?return=success&attempt=[0-9a-f-]{36}$/.test(result.return_url || '')) {
                    location.assign(result.return_url);
                } else hosted(result.url,'checkout.stripe.com');
            } catch(error) {
                show(error.status===409?'conflict':error.status===503?'disabled':'failed');
            } finally {busy=false;labels();}
        });
        $('billingRefresh').addEventListener('click',verify);
    } else {
        $('billingPortal').addEventListener('click',async ()=>{
            if(busy || !canManage) return;
            busy=true;$('billingPortal').disabled=true;show('checking');
            try {hosted((await post('/portal')).url,'billing.stripe.com');}
            catch {show('portalError');}
            finally {busy=false;$('billingPortal').disabled=false;}
        });
    }
    labels();
    if(checkout && returned==='success') {
        $('billingRefresh').hidden=false;
        verify();
        return;
    }
    if(checkout && !choice) {show('invalid');return;}
    if(checkout) $('billingReview').hidden=false;
    show('loading');
    get('/test-billing/plans').then(result=>{
        plans=result.plans; configured=result.configured;labels();
        if(!configured) show('disabled');
        else if (checkout && returned==='cancel') show('cancel');
        else show('');
    }).catch(()=>show('failed'));
    if(!checkout && api.token()) get('/user/test-billing').then(result=>{
        canManage=result.can_manage;labels();
    }).catch(()=>{});
})();
