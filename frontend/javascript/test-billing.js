(() => {
    'use strict';
    const words = {"brand":["Tabkha","\u0637\u0628\u062e\u0629"],"planner":["Meal planner","\u0645\u062e\u0637\u0651\u0637 \u0627\u0644\u0648\u062c\u0628\u0627\u062a"],"kicker":["Tabkha memberships","\u0627\u0634\u062a\u0631\u0627\u0643\u0627\u062a \u0637\u0628\u062e\u0629"],"title":["Home cooking, made easier to plan","\u0637\u0628\u062e \u0627\u0644\u0628\u064a\u062a\u060c \u0628\u062a\u0631\u062a\u064a\u0628 \u0623\u0633\u0647\u0644"],"intro":["Compare Free and Plus. Pick monthly or yearly for more room to plan.","\u0642\u0627\u0631\u0646\u064a \u0628\u064a\u0646 \u0627\u0644\u0645\u062c\u0627\u0646\u064a \u0648\u0637\u0628\u062e\u0629 \u0628\u0644\u0633\u060c \u0648\u0625\u0630\u0627 \u0628\u062f\u0643 \u062e\u064a\u0627\u0631\u0627\u062a \u0623\u0643\u062b\u0631 \u0627\u062e\u062a\u0627\u0631\u064a \u0634\u0647\u0631\u064a \u0623\u0648 \u0633\u0646\u0648\u064a."],"test":["Demo prices only. No real charge.","\u0627\u0644\u0623\u0633\u0639\u0627\u0631 \u0644\u0644\u062f\u064a\u0645\u0648 \u0628\u0633\u060c \u0648\u0645\u0627 \u0641\u064a \u062e\u0635\u0645 \u062d\u0642\u064a\u0642\u064a."],"free":["Tabkha Free","\u0637\u0628\u062e\u0629 \u0627\u0644\u0645\u062c\u0627\u0646\u064a"],"zero":["Free","\u0645\u062c\u0627\u0646\u064b\u0627"],"manual":["Browse and save recipes","\u062a\u0635\u0641\u0651\u062d \u0627\u0644\u0648\u0635\u0641\u0627\u062a \u0648\u062d\u0641\u0638 \u0627\u0644\u0645\u0641\u0636\u0644\u0629"],"basic":["Manual planning and one preview per week","\u0645\u062e\u0637\u0651\u0637 \u064a\u062f\u0648\u064a \u0648\u0645\u0639\u0627\u064a\u0646\u0629 \u0648\u0627\u062d\u062f\u0629 \u0628\u0627\u0644\u0623\u0633\u0628\u0648\u0639"],"one":["One suggestion per day","\u0627\u0642\u062a\u0631\u0627\u062d \u0648\u0627\u062d\u062f \u0628\u0627\u0644\u064a\u0648\u0645"],"freeCta":["Start free","\u0627\u0628\u062f\u0626\u064a \u0645\u062c\u0627\u0646\u064b\u0627"],"monthly":["Tabkha Plus Monthly","\u0637\u0628\u062e\u0629 \u0628\u0644\u0633 \u0627\u0644\u0634\u0647\u0631\u064a"],"yearly":["Tabkha Plus Yearly","\u0637\u0628\u062e\u0629 \u0628\u0644\u0633 \u0627\u0644\u0633\u0646\u0648\u064a"],"five":["Up to 5 previews per week","\u062d\u062a\u0649 \u0665 \u0645\u0639\u0627\u064a\u0646\u0627\u062a \u0628\u0627\u0644\u0623\u0633\u0628\u0648\u0639"],"three":["Up to 3 suggestions per day","\u062d\u062a\u0649 \u0663 \u0627\u0642\u062a\u0631\u0627\u062d\u0627\u062a \u0628\u0627\u0644\u064a\u0648\u0645"],"swaps":["Swap dishes and review your shopping list","\u0628\u062f\u0651\u0644\u064a \u0627\u0644\u0648\u062c\u0628\u0627\u062a \u0648\u0631\u0627\u062c\u0639\u064a \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0634\u062a\u0631\u064a\u0627\u062a"],"monthlyCta":["Choose monthly","\u0627\u062e\u062a\u0627\u0631\u064a \u0627\u0644\u0634\u0647\u0631\u064a"],"yearlyCta":["Choose yearly","\u0627\u062e\u062a\u0627\u0631\u064a \u0627\u0644\u0633\u0646\u0648\u064a"],"same":["Same features as Plus Monthly","\u0646\u0641\u0633 \u0645\u0645\u064a\u0632\u0627\u062a \u0628\u0644\u0633 \u0627\u0644\u0634\u0647\u0631\u064a"],"annualBilling":["Yearly billing cycle","\u062f\u0648\u0631\u0629 \u0627\u0634\u062a\u0631\u0627\u0643 \u0633\u0646\u0648\u064a\u0629"],"manageNote":["Manage the subscription in Stripe","\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643 \u0645\u0646 Stripe"],"already":["This account has a Stripe test subscription.","\u0639\u0646\u062f\u0643 \u0627\u0634\u062a\u0631\u0627\u0643 Stripe \u062a\u062c\u0631\u064a\u0628\u064a \u0644\u0647\u0627\u0644\u062d\u0633\u0627\u0628."],"manage":["Manage subscription","\u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643"],"checkout":["Test checkout","\u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a"],"review":["Review your subscription","\u0631\u0627\u062c\u0639\u064a \u0627\u0634\u062a\u0631\u0627\u0643\u0643"],"back":["Back to plans","\u0631\u062c\u0648\u0639 \u0644\u0644\u0628\u0627\u0642\u0627\u062a"],"hosted":["Enter card details on Stripe, never on Tabkha.","\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0628\u062a\u0646\u062f\u062e\u0644 \u0639\u0644\u0649 \u0635\u0641\u062d\u0629 Stripe\u060c \u0645\u0634 \u0639\u0644\u0649 \u0637\u0628\u062e\u0629."],"card":["Use 4242 4242 4242 4242, a future expiry date, and any 3-digit CVC. Do not enter a real card.","\u062c\u0631\u0651\u0628\u064a 4242 4242 4242 4242\u060c \u0645\u0639 \u062a\u0627\u0631\u064a\u062e \u0645\u0633\u062a\u0642\u0628\u0644\u064a \u0648\u0623\u064a \u0663 \u0623\u0631\u0642\u0627\u0645 \u0644\u0644\u0640CVC. \u0644\u0627 \u062a\u0633\u062a\u062e\u062f\u0645\u064a \u0628\u0637\u0627\u0642\u0629 \u062d\u0642\u064a\u0642\u064a\u0629."],"pay":["Continue to Stripe","\u0643\u0645\u0651\u0644\u064a \u0639\u0644\u0649 Stripe"],"refresh":["Check payment","\u062a\u062d\u0642\u0651\u0642\u064a \u0645\u0646 \u0627\u0644\u062f\u0641\u0639"],"month":["per month","\u0628\u0627\u0644\u0634\u0647\u0631"],"year":["per year","\u0628\u0627\u0644\u0633\u0646\u0629"],"disabled":["Payment is unavailable until Stripe test mode is connected.","\u0627\u0644\u062f\u0641\u0639 \u0645\u0634 \u0645\u062a\u0627\u062d \u0644\u062d\u062f \u0645\u0627 \u064a\u0646\u0631\u0628\u0637 Stripe \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a."],"failed":["Could not connect. Try again in a moment.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u0643\u0645\u0651\u0644 \u0627\u0644\u0627\u062a\u0635\u0627\u0644. \u062c\u0631\u0651\u0628\u064a \u0628\u0639\u062f \u0634\u0648\u064a."],"checking":["Checking with Stripe\u2026","\u062c\u0627\u0631\u064a \u0627\u0644\u062a\u0623\u0643\u0651\u062f \u0645\u0646 Stripe\u2026"],"pending":["Stripe has not confirmed payment yet. Check again in a moment.","Stripe \u0644\u0633\u0647 \u0645\u0627 \u0623\u0643\u0651\u062f \u0627\u0644\u062f\u0641\u0639. \u062c\u0631\u0651\u0628\u064a \u0627\u0644\u062a\u062d\u0642\u0651\u0642 \u0628\u0639\u062f \u0634\u0648\u064a."],"paid":["Your test subscription is active","\u0627\u0634\u062a\u0631\u0627\u0643\u0643 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a \u0635\u0627\u0631 \u0646\u0634\u0637"],"paidDetail":["Tabkha Plus is ready. No real money was charged.","\u0628\u062a\u0642\u062f\u0631\u064a \u062a\u0633\u062a\u062e\u062f\u0645\u064a \u0637\u0628\u062e\u0629 \u0628\u0644\u0633. \u0645\u0627 \u0627\u0646\u062e\u0635\u0645 \u0623\u064a \u0645\u0628\u0644\u063a \u062d\u0642\u064a\u0642\u064a."],"cancel":["You left Stripe Checkout. You can reopen this session or return to the plans.","\u0637\u0644\u0639\u062a\u064a \u0645\u0646 \u0635\u0641\u062d\u0629 Stripe. \u0628\u062a\u0642\u062f\u0631\u064a \u062a\u0631\u062c\u0639\u064a \u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u062f\u0641\u0639 \u0623\u0648 \u0644\u0644\u0628\u0627\u0642\u0627\u062a."],"expired":["This test checkout expired. Return to the plans to start again.","\u0627\u0646\u062a\u0647\u062a \u062c\u0644\u0633\u0629 \u0627\u0644\u062f\u0641\u0639. \u0627\u0631\u062c\u0639\u064a \u0644\u0644\u0628\u0627\u0642\u0627\u062a \u0639\u0634\u0627\u0646 \u062a\u0628\u062f\u0626\u064a \u0645\u0646 \u062c\u062f\u064a\u062f."],"due":["Stripe did not confirm an active paid period. Check your test subscription.","Stripe \u0645\u0627 \u0623\u0643\u0651\u062f \u0641\u062a\u0631\u0629 \u0627\u0634\u062a\u0631\u0627\u0643 \u0645\u062f\u0641\u0648\u0639\u0629. \u0631\u0627\u062c\u0639\u064a \u0627\u0634\u062a\u0631\u0627\u0643\u0643 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a \u0645\u0646 \u0635\u0641\u062d\u0629 \u0627\u0644\u0628\u0627\u0642\u0627\u062a."],"invalid":["Choose a plan first.","\u0627\u062e\u062a\u0627\u0631\u064a \u0628\u0627\u0642\u0629 \u0628\u0627\u0644\u0623\u0648\u0644."],"conflict":["This account has an open checkout or an existing subscription. Return to plans to manage it, or reopen the matching checkout.","\u0641\u064a \u062c\u0644\u0633\u0629 \u062f\u0641\u0639 \u0645\u0641\u062a\u0648\u062d\u0629 \u0623\u0648 \u0627\u0634\u062a\u0631\u0627\u0643 \u0645\u0648\u062c\u0648\u062f. \u0627\u0631\u062c\u0639\u064a \u0644\u0644\u0628\u0627\u0642\u0627\u062a \u0644\u0625\u062f\u0627\u0631\u062a\u0647 \u0623\u0648 \u0627\u0641\u062a\u062d\u064a \u062c\u0644\u0633\u0629 \u0646\u0641\u0633 \u0627\u0644\u0628\u0627\u0642\u0629."],"portalError":["Could not open the Stripe portal. Check that it is enabled in the test dashboard.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u0641\u062a\u062d \u0625\u062f\u0627\u0631\u0629 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643. \u062a\u0623\u0643\u0651\u062f\u064a \u0625\u0646 \u0628\u0648\u0627\u0628\u0629 \u0627\u0644\u0639\u0645\u0644\u0627\u0621 \u0645\u0641\u0639\u0651\u0644\u0629 \u0641\u064a \u0648\u0636\u0639 \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631."],"freeDesc":["For recipes and planning your way","\u0644\u0644\u0648\u0635\u0641\u0627\u062a \u0648\u0627\u0644\u062a\u062e\u0637\u064a\u0637 \u0628\u0637\u0631\u064a\u0642\u062a\u0643"],"plus":["Tabkha Plus","\u0637\u0628\u062e\u0629 \u0628\u0644\u0633"],"plusDesc":["More options for your week","\u062e\u064a\u0627\u0631\u0627\u062a \u0623\u0643\u062b\u0631 \u0644\u0623\u0633\u0628\u0648\u0639\u0643"],"cycle":["Billing period","\u0645\u062f\u0629 \u0627\u0644\u0627\u0634\u062a\u0631\u0627\u0643"],"monthToggle":["Monthly","\u0634\u0647\u0631\u064a"],"yearToggle":["Yearly","\u0633\u0646\u0648\u064a"],"choosePlus":["Review Plus plan","\u0631\u0627\u062c\u0639\u064a \u0628\u0627\u0642\u0629 \u0628\u0644\u0633"],"sandbox":["Test mode","\u0648\u0636\u0639 \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631"],"saving":["less than monthly","\u062a\u0648\u0641\u064a\u0631 \u0645\u0642\u0627\u0631\u0646\u0629 \u0628\u0627\u0644\u0634\u0647\u0631\u064a"],"reviewNote":["Check the plan and price before continuing to Stripe.","\u062a\u0623\u0643\u0651\u062f\u064a \u0645\u0646 \u0627\u0644\u0628\u0627\u0642\u0629 \u0648\u0627\u0644\u0633\u0639\u0631 \u0642\u0628\u0644 \u0627\u0644\u0627\u0646\u062a\u0642\u0627\u0644 \u0644\u0640Stripe."],"summary":["Subscription summary","\u0645\u0644\u062e\u0651\u0635 \u0627\u0634\u062a\u0631\u0627\u0643\u0643"],"secure":["Payment via Stripe","\u0627\u0644\u062f\u0641\u0639 \u0639\u0628\u0631 Stripe"],"testCard":["Test card","\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0627\u062e\u062a\u0628\u0627\u0631"],"expiryNote":["Use a future expiry and any 3-digit CVC. Never enter a real card.","\u062a\u0627\u0631\u064a\u062e \u0645\u0633\u062a\u0642\u0628\u0644\u064a \u0648\u0623\u064a \u0663 \u0623\u0631\u0642\u0627\u0645 \u0644\u0644\u0640CVC. \u0644\u0627 \u062a\u0633\u062a\u062e\u062f\u0645\u064a \u0628\u0637\u0627\u0642\u0629 \u062d\u0642\u064a\u0642\u064a\u0629."],"loading":["Loading plans\u2026","\u0639\u0645 \u0646\u062d\u0645\u0651\u0644 \u0627\u0644\u0628\u0627\u0642\u0627\u062a\u2026"],"notReady":["Test payment unavailable","\u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a \u0645\u0634 \u0645\u062a\u0627\u062d \u0647\u0644\u0627"],"paymentReturn":["Test payment status","\u062d\u0627\u0644\u0629 \u0627\u0644\u062f\u0641\u0639 \u0627\u0644\u062a\u062c\u0631\u064a\u0628\u064a"],"returnNote":["Confirmation comes directly from Stripe.","\u0627\u0644\u062a\u0623\u0643\u064a\u062f \u0628\u064a\u0648\u0635\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0645\u0646 Stripe."]};
    const $ = id => document.getElementById(id);
    const api = window.SahteinApi;
    const query = new URLSearchParams(location.search);
    const choice = ['monthly','yearly'].includes(query.get('plan')) ? query.get('plan') : null;
    const returned = query.get('return'), attempt = query.get('attempt') || '';
    const checkout = Boolean($('billingCheckout'));
    const lang = window.SahteinLang;
    const ar = () => lang?.isArabic() ?? true;
    const t = key => words[key]?.[ar() ? 1 : 0] ?? '';
    let selectedCycle = choice || 'monthly';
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
        $('billingLang').textContent=ar()?'English':'العربية';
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
            paintPrice($('plusPrice'),plans?.[selectedCycle]);
            const ratio=plans?.yearly?.amount/(12*plans?.monthly?.amount);
            const savings=$('billingSavings');
            savings.hidden=selectedCycle!=='yearly'|| !(ratio>0 && ratio<1);
            if (!savings.hidden) savings.textContent=new Intl.NumberFormat(ar()?'ar-JO':'en',{style:'percent',maximumFractionDigits:0}).format(1-ratio)+' '+t('saving');
            const option=document.querySelector('input[name="billingCycle"][value="'+selectedCycle+'"]');
            if (option) option.checked=true;
            const dest='checkout.html?plan='+selectedCycle;
            $('billingChoose').href=api.token() ? dest : 'login.html?return='+encodeURIComponent(dest);
            $('billingChoose').hidden=canManage;
            $('billingManage').hidden=!canManage;
        }
        show(state);
    }
    $('billingLang').addEventListener('click',()=>{
        if (lang?.setLanguage) lang.setLanguage(ar()?'en':'ar');
        labels();
    });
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
        document.querySelectorAll('input[name="billingCycle"]').forEach(radio=>radio.addEventListener('change',()=>{
            if (!radio.checked) return;
            selectedCycle=radio.value;
            const link=new URL(location.href);
            link.searchParams.set('plan',selectedCycle);
            history.replaceState(null,'',link);
            labels();
        }));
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
