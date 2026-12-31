(() => {
    'use strict';
    const words = {"title":["Plan your week with Tabkha","أسبوعك على سفرة طبخة"],"desc":["Jordanian and Levantine recipes for your goals and schedule. Swap dishes and save your week.","من قلاية البندورة للفريكة: وصفات أردنية وشامية بتناسب هدفك ووقتك. بدّلي اللي بدك إياه واحفظي أسبوعك."],"setupTitle":["Make Tabkha yours","خلّي طبخة تناسبك"],"setupDesc":["Choose what you want from meal planning. You can skip this and change it later.","اختاري شو بدّك من مخطّط الوجبات. بتقدري تتخطّي هالخطوة وتعدّليها بعدين."],"goal":["Your goal","هدفك"],"balanced":["Balanced meal ideas","أفكار وجبات متوازنة"],"lose":["Lose weight","نزول الوزن"],"gain":["Gain weight","زيادة الوزن"],"maintain":["Maintain weight","المحافظة على الوزن"],"bulk":["Build muscle","بناء العضلات"],"optional":["Optional details","تفاصيل اختيارية"],"adult":["I am 20 or older","عمري ٢٠ سنة أو أكثر"],"adultRule":["Weight goals and calorie targets are available for ages 20+.","أهداف الوزن والسعرات للأعمار ٢٠ سنة وفوق."],"target":["Daily calories you already aim for","هدف السعرات اليومي، إذا عندك هدف محدّد"],"time":["Maximum cooking time in minutes","أقصى وقت للتحضير والطبخ بالدقائق"],"diet":["Eating preferences","تفضيلات الأكل"],"allergies":["Food allergies","الحساسية الغذائية"],"allergyNote":["We filter reviewed ingredients for your selected allergies. Check package labels and cross-contact; suggestions are not a safety guarantee.","نستبعد مسببات الحساسية من المكونات المراجعة. تحقق من الملصقات والتلامس العرضي؛ الاقتراحات ليست ضماناً للسلامة."],"save":["Save preferences","احفظي تفضيلاتك"],"skip":["Skip for now","تخطّي هلا"],"back":["Back to Tabkha","ارجعي لطبخة"],"settings":["Planning preferences","تفضيلات التخطيط"],"startDate":["Starting date","تاريخ البداية"],"meals":["Ideas per day","اقتراحات باليوم"],"generate":["Build my week","جهّزي خطة أسبوعي"],"loading":["Getting your planner ready…","جارٍ تجهيز المخطّط…"],"waiting":["Choosing recipes for your week…","جارٍ اختيار وصفات أسبوعك…"],"saving":["Saving…","جارٍ الحفظ…"],"preview":["Your weekly preview","معاينة أسبوعك"],"apply":["Use this draft","استخدمي هالمسودّة"],"applyNote":["Nothing is saved until you review the draft and save it in the planner.","ما بينحفظ شي إلا لما تراجعي المسودّة وتكبسي حفظ بالمخطّط."],"estimate":["Totals cover these suggestions only, not a full day’s nutrition.","المجموع لهالوجبات بس، مش لكل أكل اليوم."],"aiSource":["Recipes from the Tabkha catalog.","وصفات من مطبخ طبخة."],"catalogSource":["These catalog suggestions did not use a weekly preview.","هاي اقتراحات من مطبخ طبخة، وما انحسبت من رصيدك الأسبوعي."],"serve":["servings","حصص"],"kcal":["kcal","سعرة"],"protein":["g protein","غ بروتين"],"free":["Tabkha Free","طبخة المجاني"],"plus":["Tabkha Plus","طبخة بلس"],"remaining":["Weekly previews left","معاينات متبقية هالأسبوع"],"trial":["Try Plus for 7 days","جرّبي بلس مجانًا ٧ أيام"],"trialInfo":["Free demo trial. No card, charge, or renewal.","تجربة مجانية للديمو، بدون بطاقة أو دفع أو تجديد تلقائي."],"trialOn":["Plus trial activated.","تفعّلت تجربة بلس."],"trialEnds":["Access ends","ينتهي الاشتراك"],"upgrade":["Plus unlocks the full week and up to three ideas per day.","بلس بيفتح الأسبوع كامل ولحد ٣ اقتراحات باليوم."],"error":["Couldn’t complete that. Try again.","ما قدرنا نكمّل. جرّبي مرة ثانية."],"retry":["Retry","حاولي مرة ثانية"],"blocked":["Choose balanced meals or complete the age confirmation in preferences.","اختاري وجبات متوازنة، أو أكّدي عمرك من التفضيلات."],"range":["Choose a date between today and 90 days from now.","اختاري تاريخ من اليوم لحدّ ٩٠ يوم."],"insufficient":["Not enough recipes match your choices. Try all cuisines, a longer cooking time, or the manual planner.","ما في وصفات كفاية بتناسب خياراتك. جرّبي كل المطابخ، أو وقت طبخ أطول، أو خطّطي يدويًا."],"quota":["You’ve used this week’s previews. You can still plan meals manually.","استخدمتي معاينات هالأسبوع. لسه بتقدري تخططي وجباتك يدويًا."],"draftName":["Suggested week","أسبوع مقترح"],"replace":["Replace the unsaved changes with this draft? Saved plans will not change.","تستبدلي التعديلات اللي لسه ما انحفظت بهاي المسودّة؟ الخطط المحفوظة ما رح تتغيّر."],"manual":["Build a plan manually","اعملي خطة يدويًا"],"done":["Draft added to the planner. Review it and save when ready.","المسودّة صارت بالمخطّط. راجعيها واحفظيها لما تكوني جاهزة."],"limited":["Free includes one suggested dish in the one-day preview.","المجاني بيشمل وجبة مقترحة واحدة بمعاينة يوم واحد."],"feature":["Weekly planner","المخطّط الأسبوعي"],"lookupError":["Couldn’t load food preferences. Retry before changing them.","ما قدرنا نحمّل تفضيلات الأكل. حاولي مرة ثانية قبل تعديلها."],"signIn":["Sign in again to keep planning.","سجّلي الدخول من جديد عشان تكمّلي."],"brand":["TABKHA · WEEKLY MEALS","طبخة · تخطيط أسبوعي"],"cuisine":["Cuisine","نوع المطبخ"],"levantine":["Jordanian & Levantine","أردني وشامي"],"allCuisines":["All cuisines","كل المطابخ"],"method":["How your plan is made","كيف بنجهّز خطتك؟"],"methodText":["Tabkha uses automated tools, including AI, to select and organize published recipes. These are meal ideas, not a personalized diet or a dietitian review.","طبخة بتستخدم أدوات آلية، منها الذكاء الاصطناعي، لترتيب وصفات منشورة حسب خياراتك. هاي أفكار وجبات، مش نظام غذائي شخصي أو مراجعة من أخصائي تغذية."],"dataText":["Nutrition estimates use ingredient values and portions recorded in Tabkha. The WHO link is general guidance, not an endorsement of these plans.","قيم التغذية تقريبية ومنحسبها من المكوّنات والحصص المسجّلة بطبخة. رابط منظمة الصحة العالمية للإرشاد العام، مش اعتماد للخطط."],"who":["WHO healthy eating guidance","إرشادات الأكل الصحي من منظمة الصحة العالمية"],"shopping":["Shopping checklist","قائمة المشتريات"],"shoppingNote":["Check off what you already have. Open the recipes for amounts and any ingredients not on this list.","علّمي على اللي موجود عندك. افتحي الوصفات للكميات ولأي مكوّن مش ظاهر بالقائمة."],"dayTotals":["Suggested meals total","مجموع الوجبات المقترحة"],"swap":["Swap meal","بدّلي الوجبة"],"shoppingEmpty":["Open the recipes for ingredients.","افتحي الوصفات عشان تشوفي المكوّنات."],"compare":["What does Plus add?","شو بزيد طبخة بلس؟"],"tiers":["Free: a one-day sample and manual planning. Plus: up to three dishes a day for the full week.","المجاني: عينة ليوم واحد والتخطيط اليدوي. بلس: خطة أسبوع كامل لحد ٣ اقتراحات باليوم."],"memberships":["Tabkha plans","شوفي باقات طبخة"],"allergyNoMatch":["Not enough reviewed recipes match your allergy and other preferences. Try a longer cooking time or plan manually.","لا توجد وصفات مراجعة كافية تطابق حساسياتك وتفضيلاتك. جرّب زيادة مدة الطبخ أو التخطيط يدوياً."]};
    const ar = () => document.documentElement.lang === 'ar';
    const t = key => words[key]?(window.SahteinLang?.uiCopy?.(...words[key])??words[key][ar()?1:0]):key;
    const goals = ['balanced','lose','gain','maintain','bulk'];
    const $ = id => document.getElementById(id);
    const api = window.SahteinApi;
    const preferencesForm = $('weeklyPreferencesForm');
    const plannerForm = $('weeklyAiForm');
    if (!preferencesForm && !plannerForm) return;

    function labelPage() {
        document.querySelectorAll('[data-weekly-copy]').forEach(el => { el.textContent = t(el.dataset.weeklyCopy); });
        if ($('weeklyTestBilling')) $('weeklyTestBilling').textContent = ar() ? 'دفع تجريبي · بدون خصم حقيقي' : 'Test billing · No real charge';
        document.querySelectorAll('[data-weekly-goal]').forEach(select => {
            if (select.options.length === 0) select.replaceChildren(...goals.map(key => new Option(t(key),key)));
            else for (const option of select.options) option.text = t(option.value);
        });
    }
    labelPage();
    window.addEventListener('tabkha:language-ready',labelPage);

    const setupPath = 'planner-setup.html?return=' + encodeURIComponent('meal-planner.html');
    function returnUrl() {
        if (window.TabkhaRoutes) {
            return window.TabkhaRoutes.safeReturn(new URLSearchParams(location.search).get('return'), 'planner', '/');
        }
        const fallback = new URL('../index.html',location.href);
        try {
            const requested = new URL(new URLSearchParams(location.search).get('return') || fallback,location.href);
            const root = new URL('../',location.href);
            const file = requested.pathname.slice(root.pathname.length);
            if (requested.origin !== location.origin || !requested.pathname.startsWith(root.pathname) ||
                !/^(?:index\.html|pages\/[a-z-]+\.html)$/.test(file) ||
                /(?:^|\/)(?:planner-setup|login|admin[\w-]*)\.html$/.test(file)) return fallback.href;
            return requested.href;
        } catch (_) { return fallback.href; }
    }
    function localDate(d) {
        return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    }
    function formatDate(date) {
        return new Intl.DateTimeFormat(ar()?'ar-JO':'en',{weekday:'long',day:'numeric',month:'short'})
            .format(new Date(date + 'T12:00:00'));
    }
    const el = (tag, text, cls) => {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        if (cls) node.className = cls;
        return node;
    };
    function message(node, text, error = false) {
        node.textContent = text;
        node.dataset.error = String(error);
    }
    function errorText(error, section) {
        if (error.status === 401) return t('signIn');
        if (error.status === 429) return t('quota');
        if (error.status === 403) return t('limited');
        if (error.status === 422 && /allerg/i.test(error.message)) return t('allergyNoMatch');
        if (error.status === 422 && /20 or|age 20/i.test(error.message)) return t('blocked');
        if (error.status === 422 && /published recipes/i.test(error.message)) return t('insufficient');
        if (error.status === 422 && /90 days/i.test(error.message)) return t('range');
        return error.status === 422 && !ar() ? error.message : t('error');
    }
    const request = (path, options) => api.request('/user/weekly-planner' + path, options);

    if (preferencesForm) {
        $('weeklySetupSkip').href = returnUrl();
        const banner = $('weeklySetupStatus'), button = $('weeklySetupSave'), retry = $('weeklySetupRetry');
        const fields = preferencesForm.elements;
        let lookupsReady = false;
        function populateChoices(host, rows, selected) {
            host.replaceChildren(...rows.map(item => {
                const label = el('label',null,'weekly-choice');
                const choice = el('input');
                choice.type='checkbox';
                choice.value=String(item.id);
                choice.checked=selected.map(String).includes(choice.value);
                label.append(choice,el('span',item.name));
                return label;
            }));
        }
        async function setup() {
            retry.hidden = true;
            button.disabled = true;
            message(banner,t('loading'));
            try {
                const data = await request('',{cache:'no-store'});
                const pref = data.preferences;
                fields.goal.value = pref.goal || 'balanced';
                fields.daily_target.value = pref.daily_target ?? '';
                fields.max_minutes.value = pref.max_minutes ?? '';
                fields.adult_confirmed.checked = Boolean(pref.adult_confirmed);
                const catalog = await api.request('/lookups?groups=dietary_preferences,allergies');
                populateChoices($('weeklyDiets'),catalog.dietary_preferences??[],pref.diet_ids??[]);
                populateChoices($('weeklyAllergies'),catalog.allergies??[],pref.allergy_ids??[]);
                lookupsReady = true;
                button.disabled = false;
                message(banner,'');
            } catch (_) {
                message(banner,t('lookupError'),true);
                retry.hidden = false;
            }
        }
        retry.addEventListener('click',setup);
        preferencesForm.addEventListener('submit',async event => {
            event.preventDefault();
            if (!lookupsReady || button.disabled || !preferencesForm.reportValidity()) return;
            const target = fields.daily_target.value === '' ? null : fields.daily_target.valueAsNumber;
            const max = fields.max_minutes.value === '' ? null : fields.max_minutes.valueAsNumber;
            const goal = fields.goal.value, adult = fields.adult_confirmed.checked;
            if (!goals.includes(goal)) return;
            if ((goal !== 'balanced' || target !== null) && !adult) {
                message(banner,t('blocked'),true);
                fields.adult_confirmed.focus();
                return;
            }
            const selected = id => [...$(id).querySelectorAll('input:checked')].map(input=>Number(input.value));
            const diets = selected('weeklyDiets'), allergies = selected('weeklyAllergies');
            button.disabled=true;
            message(banner,t('saving'));
            try {
                await request('/preferences',{method:'PUT',body:{
                    goal,adult_confirmed:adult,daily_target:target,max_minutes:max,diet_ids:diets,allergy_ids:allergies
                }});
                location.assign(returnUrl());
            } catch(error) {
                message(banner,errorText(error,'setup'),true);
                button.disabled=false;
            }
        });
        setup();
    }

    if (plannerForm) {
        const fields = plannerForm.elements, banner = $('weeklyAiStatus'), button = $('weeklyAiGenerate');
        const panel = $('weeklyAiPreview'), daysHost = $('weeklyAiDays'), trial = $('weeklyAiTrial'), retry = $('weeklyAiRetry');
        const pref = $('weeklyAiSettings');
        const tomorrowCap = new Date();
        tomorrowCap.setDate(tomorrowCap.getDate()+90);
        fields.start_date.min = localDate(new Date());
        fields.start_date.max = localDate(tomorrowCap);
        fields.start_date.value = fields.start_date.min;
        pref.href = setupPath;
        let access, settings, current, busy=false;
        let welcome = new URLSearchParams(location.search).get('welcome') === '1';
        const portionRequests = new Set();
        const shoppingChecked = new Set();
        function paintAccess() {
            $('weeklyAiTier').textContent = t(access.tier === 'plus' ? 'plus':'free');
            button.textContent = access.tier === 'plus' ? t('generate') : (ar() ? 'شوفي عيّنة ليوم واحد' : 'See a one-day sample');
            const numbers = new Intl.NumberFormat(ar()?'ar-JO':'en');
            $('weeklyAiQuota').textContent = t('remaining') + ': ' + numbers.format(access.remaining) + ' / ' + numbers.format(access.limit);
            $('weeklyAiEnds').textContent = access.ends_at ? t('trialEnds') + ': ' + formatDate(String(access.ends_at).slice(0,10)) : '';
            trial.hidden = !access.trial_available;
            $('weeklyAiTrialInfo').hidden = !access.trial_available;
            for (const option of fields.meals_per_day.options) option.disabled = Number(option.value)>access.meals_per_day_max;
            if (Number(fields.meals_per_day.value)>access.meals_per_day_max) fields.meals_per_day.value='1';
            button.disabled = busy || access.remaining<1;
        }
        async function load() {
            retry.hidden = true;
            button.disabled = true;
            message(banner,t('loading'));
            try {
                const state = await request('',{cache:'no-store'});
                access=state.access;settings=state.preferences;
                fields.goal.value=settings.goal ?? 'balanced';
                paintAccess();
                message(banner,settings.allergy_ids?.length?t('allergyNote'):access.remaining<1?t('quota'):'');
                if (welcome && access.tier==='plus' && !button.disabled) {
                    welcome=false;
                    const url=new URL(location.href);
                    url.searchParams.delete('welcome');
                    history.replaceState(null,'',url);
                    fields.meals_per_day.value=String(access.meals_per_day_max);
                    fields.cuisine.value='all';
                    plannerForm.scrollIntoView({block:'center'});
                    plannerForm.requestSubmit();
                }
            } catch(error) {message(banner,errorText(error),true);retry.hidden=false;}
        }
        retry.addEventListener('click',load);
        trial.addEventListener('click',async () => {
            if (!access?.trial_available || busy) return;
            if (!await window.confirmDialog(t('trialInfo'))) return;
            busy=true;trial.disabled=true;paintAccess();
            try {
                const result = await request('/trial',{method:'POST',body:{confirm_no_charge:true}});
                access=result.access;
                message(banner,t('trialOn'));
            } catch(error) {message(banner,errorText(error),true);}
            finally {busy=false;trial.disabled=false;paintAccess();}
        });
        function render(data, focusKey = '', focusField = 'key') {
            $('weeklyAiSource').textContent=t(data.source==='ai'?'aiSource':'catalogSource');
            const number=new Intl.NumberFormat(ar()?'ar-JO':'en',{maximumFractionDigits:1});
            daysHost.replaceChildren(...data.days.map((day, dayIndex)=>{
                const section=el('section',null,'weekly-day');
                section.append(el('h3',formatDate(day.date)));
                const list=el('ul');
                for(const [mealIndex,meal] of day.meals.entries()){
                    const row=el('li',null,'weekly-result');
                    const link=el('a',meal.title);
                    link.href='recipe-detail.html?id='+encodeURIComponent(meal.recipe_id);
                    row.append(link,el('small',[
                        number.format(meal.servings)+' '+t('serve'),
                        number.format(meal.calories)+' '+t('kcal'),
                        number.format(meal.protein)+' '+t('protein')
                    ].join(' · ')));
                    const portionLabel = el('label', null, 'weekly-field weekly-portion');
                    const portionInput = el('input');
                    portionInput.type = 'number';
                    portionInput.min = '0.25';
                    portionInput.max = '100';
                    portionInput.step = '0.25';
                    portionInput.required = true;
                    portionInput.value = meal.servings;
                    portionInput.dataset.portion = dayIndex + ':' + mealIndex;
                    portionInput.disabled = portionRequests.has(meal);
                    portionLabel.append(el('span', ar() ? 'عدد الحصص' : 'Servings'), portionInput);
                    row.append(portionLabel);
                    portionInput.addEventListener('change', async () => {
                        if (!portionInput.reportValidity()) {
                            portionInput.value = meal.servings;
                            message(banner, ar() ? 'اختاري من ربع حصّة إلى ١٠٠ حصّة، بزيادات ربع حصّة.' : 'Choose 0.25–100 servings in quarter-serving steps.', true);
                            return;
                        }
                        const quantity = portionInput.valueAsNumber;
                        if (quantity === meal.servings) return;
                        portionRequests.add(meal);
                        portionInput.disabled = true;
                        $('weeklyAiApply').disabled = true;
                        message(banner, ar() ? 'جارٍ حساب الحصّة…' : 'Calculating the portion…');
                        try {
                            const { portion } = await api.request(`/recipes/${meal.recipe_id}?portions=${quantity}`);
                            const values = portion.nutrition.portion;
                            if (!Number.isFinite(values.calories) || !Number.isFinite(values.protein)) throw new Error();
                            if (current === data && day.meals[mealIndex] === meal) {
                                Object.assign(meal, { servings: quantity, calories: values.calories, protein: values.protein });
                                message(banner, '');
                            }
                        } catch (_) {
                            if (current === data) message(banner, ar() ? 'تعذّر حساب الحصّة. ضلّت القيمة السابقة.' : 'Could not calculate this portion. The previous portion was kept.', true);
                        } finally {
                            portionRequests.delete(meal);
                            $('weeklyAiApply').disabled = portionRequests.size > 0;
                            if (current === data) render(data, portionInput.dataset.portion, 'portion');
                        }
                    });
                    const alternatives = (data.alternatives || []).filter(candidate =>
                        !day.meals.some(existing=>existing.recipe_id === candidate.recipe_id));
                    if (alternatives.length) {
                        const select = el('select',null,'weekly-swap');
                        select.dataset.key=dayIndex+':'+mealIndex;
                        select.disabled = portionRequests.has(meal);
                        select.setAttribute('aria-label', t('swap')+': '+meal.title);
                        select.add(new Option(t('swap'),''));
                        alternatives.forEach(candidate=>select.add(new Option(candidate.title,String(candidate.recipe_id))));
                        select.addEventListener('change',()=>{
                            const choice=alternatives.find(candidate=>String(candidate.recipe_id)===select.value);
                            if (!choice) return;
                            day.meals[mealIndex]={...choice,scheduled_date:day.date};
                            render(data,select.dataset.key);
                        });
                        row.append(select);
                    }
                    list.append(row);
                }
                const total=key=>day.meals.reduce((sum, meal)=>sum+Number(meal[key]),0);
                section.append(list,el('small',t('dayTotals')+': '+number.format(total('calories'))+' '+t('kcal')+' · '+number.format(total('protein'))+' '+t('protein'),'weekly-day-total'));
                if(day.balance_status==='suggestions_only'||data.nutrition_reference?.daily_target!=null&&Math.abs(total('calories')-data.nutrition_reference.daily_target)>data.nutrition_reference.daily_target*.15)section.append(el('small',window.SahteinLang?.uiCopy?.('Meal ideas only; this day has not been matched to a complete daily nutrition target.','هذه أفكار وجبات فقط؛ لم تتم مطابقتها بهدف غذائي يومي متكامل.')||'Meal ideas only; not a complete daily target.','weekly-secondary'));

                return section;
            }));
            const ingredients=new Map();
            data.days.forEach(day=>day.meals.forEach(meal=>(meal.ingredients || []).forEach(item=>ingredients.set(item.id,item.name))));
            const shopping=$('weeklyShoppingItems');
            shopping.replaceChildren(...[...ingredients].sort((a,b)=>a[1].localeCompare(b[1],ar()?'ar-JO':'en')).map(([id,name])=>{
                const label=el('label',null,'weekly-choice'), check=el('input');
                check.type='checkbox';check.checked=shoppingChecked.has(id);
                check.addEventListener('change',()=>check.checked ? shoppingChecked.add(id):shoppingChecked.delete(id));
                label.append(check,el('span',name));
                return label;
            }));
            if (!ingredients.size) shopping.append(el('p',t('shoppingEmpty'),'weekly-secondary'));
            panel.hidden=false;
            if (focusKey) {
                daysHost.querySelector('[data-'+focusField+'="'+focusKey+'"]')?.focus({preventScroll:true});
            } else {
                $('weeklyAiPreviewHeading').focus({preventScroll:true});
                panel.scrollIntoView({block:'nearest'});
            }
        }
        plannerForm.addEventListener('submit',async event=>{
            event.preventDefault();
            if (!access || busy || button.disabled || !plannerForm.reportValidity()) return;
            const date=fields.start_date.value, count=Number(fields.meals_per_day.value), goal=fields.goal.value, cuisine=fields.cuisine.value;
            if (!goals.includes(goal) || !['levantine','all'].includes(cuisine)) return;
            if (date<fields.start_date.min || date>fields.start_date.max) {message(banner,t('range'),true);return;}
            if (!Number.isInteger(count) || count<1 || count>access.meals_per_day_max) {message(banner,t('limited'),true);return;}
            if (goal!=='balanced' && !settings.adult_confirmed) {message(banner,t('blocked'),true);pref.focus();return;}
            busy=true;current=null;panel.hidden=true;paintAccess();message(banner,t('waiting'));banner.classList.add('brand-working');
            try {
                current=await request('/preview?locale='+(ar()?'ar':'en'),{method:'POST',body:{start_date:date,meals_per_day:count,goal,cuisine}});
                access=current.access;
                message(banner,current.allergen_screened?t('allergyNote'):'');
                shoppingChecked.clear();
                render(current);
            } catch(error) {
                message(banner,errorText(error),true);
                if (error.status===429) access.remaining=0;
            } finally {banner.classList.remove('brand-working');busy=false;paintAccess();}
        });
        $('weeklyAiApply').addEventListener('click',async ()=>{
            if(!current || portionRequests.size || !window.TabkhaApplyWeeklyDraft) return;
            const success=await window.TabkhaApplyWeeklyDraft({
                title:t('draftName'),confirmText:t('replace'),start:current.start_date,end:current.end_date,
                meals:current.days.flatMap(day=>day.meals)
            });
            if(success){message($('mealPlannerMessage'),t('done'));panel.hidden=true;current=null;}
        });
        window.addEventListener('tabkha:language-ready', () => {
            if (access) paintAccess();
            if (settings?.allergy_ids?.length) message(banner,t('allergyNote'));
            if (current) render(current, 'keep');
        });
        load();
    }
})();
