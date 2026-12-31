/* Single site-wide locale and theme controller. Keeps existing SahteinLang callers compatible. */
(function () {
    'use strict';

    const LANGUAGE_KEY = 'tabkha_language';
    const LEGACY_LANGUAGE_KEY = 'sahtein_language';
    const THEME_KEY = 'sahtein_theme';
    const DICTIONARY_KEY = 'tabkha_ui_dictionary_ar_v6';
    const DICTIONARY_TTL = 60 * 60 * 1000;
    let dictionarySavedAt=0;
    const API_BASE = String(window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
    const originalText = new WeakMap();
    const originalAttributes = new WeakMap();
    let dictionary = readCachedDictionary();
    let activeLanguage = readLanguage();
    let applying = false;
    let requestGeneration = 0;
    let observer = null;

    function safeStorageGet(key) {
        try { return localStorage.getItem(key); } catch (_) { return null; }
    }

    function safeStorageSet(key, value) {
        try { localStorage.setItem(key, value); } catch (_) {}
    }

    function readLanguage() {
        const current = safeStorageGet(LANGUAGE_KEY);
        if (current === 'ar' || current === 'en') return current;
        const legacy = safeStorageGet(LEGACY_LANGUAGE_KEY);
        const locale = legacy === 'ar' || legacy === 'en' ? legacy : 'ar';
        safeStorageSet(LANGUAGE_KEY, locale);
        return locale;
    }

    function readCachedDictionary() {
        try {
            const raw = localStorage.getItem(DICTIONARY_KEY);
            const parsed = raw ? JSON.parse(raw) : {};
            dictionarySavedAt=Number(parsed.savedAt)||0;
            return parsed.data && typeof parsed.data==='object' && !Array.isArray(parsed.data)?parsed.data:{};
        } catch (_) { return {}; }
    }

    function setDocumentDirection() {
        document.documentElement.lang = activeLanguage;
        document.documentElement.dir = activeLanguage === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.dataset.language = activeLanguage;
    }

    function finishLocaleLoad(locale, status) {
        if (locale !== activeLanguage) return;
        updateLanguageButton();
        applyTheme();
        document.documentElement.dataset.localePending = 'false';
        window.dispatchEvent(new CustomEvent('tabkha:language-ready', { detail: { language: locale, status } }));
    }

    // These variants are applied only to authored interface copy, never recipe names,
    // ingredient records, community posts, profile names or other user-entered content.
    const formalCopy = {
      'Tell us what works for you, and we’ll suggest meals that fit your day.':'شاركنا ما يناسبك لنقترح وجبات ملائمة ليومك.',
      'Little details, better suggestions':'تفاصيل بسيطة لاقتراحات أفضل','Share only what you feel comfortable sharing.':'شارك فقط المعلومات التي ترغب في مشاركتها.','Made for your taste':'اقتراحات تناسب ذوقك','Choose what suits you.':'اختر ما يناسبك.','A plan that fits your day':'خطة تلائم يومك','Your time and preferences come first.':'وقتك وتفضيلاتك أولويتنا.','A little inspiration for today':'بعض الإلهام لليوم','Your preferences are saved.':'تم حفظ تفضيلاتك.','All set!':'اكتمل الإعداد!','Not specified yet':'لم يتم التحديد','You can edit your choices anytime.':'يمكنك تعديل خياراتك في أي وقت.','Your estimate is calculated after saving.':'يتم حساب التقدير بعد الحفظ.','Think about a typical day, not just workouts.':'ضع في اعتبارك نشاطك اليومي، وليس التمارين فقط.','Support your weight goal':'دعم هدف الوزن','Keep a steady routine':'الحفاظ على روتين متوازن','Focus on protein in your meals':'التركيز على البروتين في الوجبات','Eat more balanced meals':'تناول وجبات أكثر توازناً','Lose weight':'إنقاص الوزن','Gain weight':'زيادة الوزن','Maintain weight':'المحافظة على الوزن','Build muscle':'بناء العضلات','I am 20 or older':'عمري ٢٠ عاماً أو أكثر','Needed for weight goals, calorie targets and adult estimates.':'مطلوب لحساب تقديرات البالغين وأهداف الوزن والسعرات.','Sex for energy estimate':'الجنس لتقدير احتياجات الطاقة','With a recorded allergy, automatic suggestions are disabled. The manual planner stays available; our catalog cannot verify allergy safety.':'تُعطّل الاقتراحات الآلية عند تسجيل حساسية غذائية. يظل التخطيط اليدوي متاحاً لأن سلامة الوصفات من مسببات الحساسية غير مؤكدة.','Maximum cooking time (minutes)':'الحد الأقصى لوقت الطهي (بالدقائق)','Could not save. Your choices are still here; try again.':'تعذر الحفظ. ما زالت اختياراتك محفوظة في النموذج، حاول مرة أخرى.','Choose balanced meals or confirm that you are 20 or older.':'اختر الوجبات المتوازنة أو أكّد أن عمرك ٢٠ عاماً أو أكثر.','These are suggestions, not a dietitian-reviewed diet. You can edit preferences any time.':'هذه اقتراحات لا تمثل حمية معتمدة من اختصاصي تغذية. يمكنك تعديل التفضيلات في أي وقت.','No matching suggestions yet. Browse recipes or adjust your preferences.':'لا توجد اقتراحات مطابقة حالياً. تصفح الوصفات أو عدّل تفضيلاتك.','Loading meal ideas.':'جارٍ تحميل اقتراحات الوجبات.','Provide age, height, weight, sex and activity to estimate daily energy. You can still create meal ideas without a calorie target.':'أدخل العمر والطول والوزن والجنس والنشاط لتقدير احتياجات الطاقة اليومية. يمكنك متابعة التخطيط دون تحديد هدف للسعرات.',

      'Authentic Jordan & the Levant':'من الأردن وبلاد الشام',
      'The taste of home,':'نكهة المنزل،','made':'على','for your day.':'طريقتك كل يوم.',
      'Discover the recipes you love, plan your meals and track your day, without giving up the flavors of home.':'وصفات من مطبخنا، وتخطيط للوجبات، وتتبع للسعرات والماء. كل ما تحتاجه ليومك في مكان واحد.',
      'What are you craving today?':'ما الوصفة التي ترغب في إعدادها اليوم؟','Try:':'جرّب:','Explore recipes':'استكشاف الوصفات','Plan my meals':'تخطيط وجباتي','From our table':'من مائدتنا','A dish worth trying':'وصفة تستحق التجربة','View recipe':'عرض الوصفة','Discover what Tabkha can do':'استكشف خدمات طبخة','Open Healthy Day':'عرض يوم صحي','Understand your plate':'تعرّف على مكونات وجبتك','Change the portions to see estimated calories and macros.':'غيّر عدد الحصص لعرض تقديرات السعرات والعناصر الغذائية.','Log what I ate':'تسجيل وجباتي','Explore a few ideas before building your own weekly plan.':'استكشف بعض الأفكار قبل إعداد خطتك الأسبوعية.','Open the planner':'فتح مخطط الوجبات','Cook with what you have':'الطبخ بالمكونات المتوفرة','Find recipes with a favorite ingredient, or invent a new recipe.':'ابحث عن وصفات بمكونات متوفرة أو أنشئ وصفة جديدة.','What\'s in your kitchen?':'ما المكونات المتوفرة في مطبخك؟','Choose an ingredient':'اختيار مكوّن','Create a recipe':'إنشاء وصفة','What\'s on the table today?':'ماذا نُعدّ اليوم؟','Explore familiar flavors. Calories are estimated per serving.':'استكشف النكهات المألوفة. السعرات تقديرية لكل حصة.','Explore by cuisine':'استكشاف المطابخ','Your day, at your pace':'يومك وفق وتيرتك','Keep up with your water logs':'متابعة سجل شرب الماء','Start and follow your fasting timer':'بدء مؤقت الصيام ومتابعته','Reflect without pressure':'تدوين الملاحظات اليومية دون ضغط','Could not load. Try again later.':'تعذر التحميل. حاول مجدداً لاحقاً.','Start free':'البدء مجاناً',
      'Make Tabkha yours':'خصص تجربتك في طبخة','What would you like to achieve?':'ما الهدف الذي ترغب في تحقيقه؟','Pick one goal. You can always change it later.':'اختر هدفاً واحداً. يمكنك تعديله لاحقاً.','A little about your lifestyle':'نبذة عن نمط حياتك','Optional. Leave anything blank that you prefer not to share.':'جميع المعلومات اختيارية. يمكنك ترك ما لا ترغب في مشاركته فارغاً.','What do you like to eat?':'ما الأطعمة التي تفضلها؟','Choose any that apply.':'اختر كل ما ينطبق عليك.','Make it fit your day':'خطة تناسب يومك','Skip for now':'التخطي الآن','Continue to lifestyle':'متابعة إلى نمط الحياة','Continue to preferences':'متابعة إلى التفضيلات','Continue to routine':'متابعة إلى الروتين','Save and see a sample':'حفظ وعرض المعاينة','No dietary restrictions':'لا توجد قيود غذائية','No known allergies':'لا توجد حساسية غذائية معروفة','Preparing your meal ideas':'إعداد اقتراحات الوجبات','Matching recipes to your preferences and cooking time.':'اختيار الوصفات المناسبة لتفضيلاتك ووقت الطهي المتاح.','Your personal overview':'ملخصك الشخصي','Here is your starting point':'نقطة البداية','Based on the information you shared. BMI is a screening measure, not a diagnosis, and energy needs are estimates.':'استناداً إلى المعلومات المقدمة. مؤشر كتلة الجسم مؤشر استرشادي وليس تشخيصاً، واحتياجات الطاقة تقديرية.','Prepare my meal ideas':'إعداد اقتراحات وجباتي','Your preferences are ready':'تم حفظ تفضيلاتك','A few ideas for your day':'اقتراحات ليومك','Unlock your full week with Plus':'احصل على خطة الأسبوع مع طبخة بلس','Plan your week, swap dishes and review the portions before saving.':'خطط لأسبوعك وبدّل الوجبات وراجع الحصص قبل الحفظ.','Explore Plus':'عرض باقات الاشتراك','Continue for free':'المتابعة مجاناً','Plan my own meals':'التخطيط اليدوي للوجبات','Edit preferences':'تعديل التفضيلات','Your preferences can always be changed.':'يمكن تعديل التفضيلات في أي وقت.','Good food, your way.':'طعام تحبه، بطريقتك.','Discover recipes and track your day for free.':'استكشف الوصفات وتابع يومك مجاناً.','Use my estimated maintenance calories for planning':'استخدام تقدير سعرات المحافظة على الوزن للتخطيط','Your estimated maintenance energy will guide meal portions, not prescribe a weight-loss diet.':'يُستخدم تقدير طاقة المحافظة على الوزن لتوجيه الحصص، وليس لوصف حمية لإنقاص الوزن.','This is your approximate maintenance energy, not a prescribed target or limit.':'هذا تقدير لطاقة المحافظة على الوزن، وليس هدفاً طبياً أو حداً إلزامياً.',
      'At least 8 characters':'ثمانية أحرف على الأقل','At least one number':'رقم واحد على الأقل','At least one special character':'رمز خاص واحد على الأقل','Passwords match':'تطابق كلمتي المرور','Arabic writing style':'أسلوب اللغة العربية','Modern Standard Arabic':'العربية الفصحى','Jordanian / Levantine Arabic':'اللهجة الأردنية والشامية','Your writing style was saved.':'تم حفظ أسلوب اللغة.',
      'Browse and save recipes':'تصفح الوصفات وحفظها','Manual planning and a one-day preview':'التخطيط اليدوي ومعاينة ليوم واحد','Choose monthly':'اختيار الاشتراك الشهري','Choose yearly':'اختيار الاشتراك السنوي','Review your subscription':'مراجعة الاشتراك','Continue to Stripe':'المتابعة إلى Stripe','Swap dishes and review your shopping list':'تبديل الوجبات ومراجعة قائمة المشتريات',
      'Move in a way you enjoy':'مارس النشاط الذي تستمتع به','Write a check-in':'تدوين ملخص اليوم','Generate a plan':'إنشاء خطة','Save check-in':'حفظ الملخص','Build a plan manually':'التخطيط اليدوي','Choose a date':'اختيار التاريخ'
    };
    const formalTerms = {'شو':'ما','رح':'سوف','هسا':'الآن','هلأ':'الآن','هلا':'الآن','لسا':'لا يزال','لسه':'لا يزال','بدك':'ترغب في','بتقدري':'يمكنك','بتقدر':'يمكنك','فيك':'يمكنك','إلك':'لك','عشان':'لأن','كتير':'كثيراً','مش':'ليس','مو':'ليس','إحنا':'نحن'};
    const addressPairs = [['اطبخ','اطبخي'],['استكشف','استكشفي'],['اكتشف','اكتشفي'],['اختر','اختاري','اختار'],['خطط','خططي'],['جرّب','جرّبي','جرب','جربي'],['احفظ','احفظي'],['راجع','راجعي'],['بدّل','بدّلي','بدل','بدلي'],['سجّل','سجّلي','سجل','سجلي'],['كمّل','كمّلي','كمل','كملي'],['ابدأ','ابدئي'],['شوف','شوفي'],['افتح','افتحي','افتحي'],['حدّد','حدّدي'],['اضغط','اضغطي'],['أدخل','أدخلي'],['عدّل','عدّلي'],['أكّد','أكّدي'],['غيّر','غيّري'],['اترك','اتركي'],['تحرّك','تحرّكي'],['تستطيع','تستطيعين'],['تريد','تريدين'],['تحب','تحبين'],['ترغب','ترغبين'],['بتقدر','بتقدري'],['بتحب','بتحبي'],['حاب','حابة'],['مستعد','مستعدة'],['جهّز','جهّزي']];
    let addressContext = null;
    const wordingCache=new Map(), wordPatterns=new Map();
    function getAddressContext(){
        if(addressContext)return addressContext;
        let user=null;
        try{if(!/\/admin(?:[/-]|$)/.test(location.pathname)&&safeStorageGet('sahtein_user_token'))user=JSON.parse(safeStorageGet('sahtein_user')||'null');}catch(_){}
        if(/\/login(?:\.html)?$/.test(location.pathname))user=null;
        return addressContext={style:user?.arabic_style==='levantine'?'levantine':'formal',gender:user?.arabic_style?user.gender:null};
    }
    const wordReplace=(value,from,to)=>{if(!wordPatterns.has(from))wordPatterns.set(from,new RegExp('(^|[^\\p{L}\\p{M}])'+from+'(?=$|[^\\p{L}\\p{M}])','gu'));return value.replace(wordPatterns.get(from),(_,prefix)=>prefix+to);};
    function uiCopy(en,arabic){
        if(activeLanguage==='en')return en;
        const {style,gender}=getAddressContext();
        const key=JSON.stringify([style,gender,en,arabic]);if(wordingCache.has(key))return wordingCache.get(key);
        let value=style==='formal'?(formalCopy[en]||arabic):arabic;
        if(typeof value!=='string')return en;
        if(style==='formal'&&!formalCopy[en])for(const [from,to] of Object.entries(formalTerms))value=wordReplace(value,from,to);
        for(const pair of addressPairs){
            const chosen=gender==='female'?pair[1]:(style==='levantine'&&pair[2]?pair[2]:pair[0]);
            for(const form of new Set(pair))if(form!==chosen)value=wordReplace(value,form,chosen);
        }
        if(wordingCache.size>2048)wordingCache.clear();wordingCache.set(key,value);
        return value;
    }
    function rememberArabicStyle(style,gender){
        let user=null;
        try{if(!/\/admin(?:[/-]|$)/.test(location.pathname)&&safeStorageGet('sahtein_user_token'))user=JSON.parse(safeStorageGet('sahtein_user')||'null');}catch(_){}
        if(user?.id){safeStorageSet('sahtein_user',JSON.stringify({...user,arabic_style:style,gender}));}
        addressContext={style:style==='levantine'?'levantine':'formal',gender};
        if(activeLanguage==='ar')localize(document.body);
    }

    function textFor(value) {
        const source = String(value || '');
        const trimmed = source.trim();
        if (!trimmed) return source;
        const normalized = trimmed.replace(/\s+/g, ' ');
        const translated = dictionary[normalized] ?? dictionary[trimmed] ?? formalCopy[normalized];
        return translated === undefined ? source : source.replace(trimmed, uiCopy(normalized,translated));
    }

    function localize(root) {
        if (!root || applying) return;
        applying = true;
        try {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const parent = node.parentElement;
                    if (!parent || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(parent.tagName)) return NodeFilter.FILTER_REJECT;
                    if (parent.closest('[data-no-translate], .notranslate')) return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                }
            });
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            nodes.forEach(node => {
                if (!originalText.has(node)) originalText.set(node, node.nodeValue);
                const source = originalText.get(node);
                const next = activeLanguage === 'en' ? source : textFor(source);
                if (node.nodeValue !== next) node.nodeValue = next;
            });

            const attrs = ['placeholder', 'title', 'aria-label', 'alt'];
            const elements = [root, ...(root.querySelectorAll ? Array.from(root.querySelectorAll('*')) : [])];
            elements.forEach(el => attrs.forEach(attr => {
                if (!el.hasAttribute(attr)) return;
                if (el.closest('[data-no-translate], .notranslate')) return;
                let values = originalAttributes.get(el);
                if (!values) { values = {}; originalAttributes.set(el, values); }
                if (!(attr in values)) values[attr] = el.getAttribute(attr);
                const source = values[attr];
                const next = activeLanguage === 'en' ? source : textFor(source);
                if (el.getAttribute(attr) !== next) el.setAttribute(attr, next);
            }));
        } finally { applying = false; }
    }

    function applyTextDirection(root) {
        if (!root) return;
        const selectors = 'p,h1,h2,h3,h4,h5,h6,li,label,button,a,th,td,dt,dd,blockquote,figcaption,summary,option,textarea,input[type="text"],input[type="search"],input[type="email"],input[type="url"]';
        if (root.matches?.(selectors) && !root.hasAttribute('dir')) root.setAttribute('dir', 'auto');
        root.querySelectorAll?.(selectors).forEach(element => {
            if (!element.hasAttribute('dir')) element.setAttribute('dir', 'auto');
        });
    }

    function applyTheme() {
        const dark = safeStorageGet(THEME_KEY) === 'dark';
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        const button = document.getElementById('sahteinThemeToggle');
        if (!button) return;
        button.replaceChildren();
        const icon = document.createElement('i');
        icon.className = dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon);
        const labelKey = dark ? 'Switch to light theme' : 'Switch to dark theme';
        const label = activeLanguage === 'ar' ? textFor(labelKey) : labelKey;
        button.setAttribute('aria-label', label);
        button.title = label;
    }

    function updateLanguageButton() {
        const button = document.getElementById('tabkhaLanguageToggle');
        if (!button) return;
        const label = activeLanguage === 'ar' ? 'بدّلي اللغة إلى الإنجليزية' : 'Switch language to Arabic';
        button.setAttribute('aria-label', label);
        button.title = label;
    }

    function mountControls() {
        const host = document.querySelector('.header-actions, .account-controls, .admin-header-actions, .admin-header, .sidebar') || document.body;
        let languageButton = document.getElementById('tabkhaLanguageToggle');
        if (!languageButton) {
            languageButton = document.createElement('button');
            languageButton.id = 'tabkhaLanguageToggle';
            languageButton.type = 'button';
            languageButton.className = 'tabkha-language-toggle icon-btn';
            languageButton.innerHTML = '<svg aria-hidden="true" focusable="false" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.3 2.5 3.5 5.5 3.5 9s-1.2 6.5-3.5 9c-2.3-2.5-3.5-5.5-3.5-9s1.2-6.5 3.5-9Z"/></svg>';
            languageButton.addEventListener('click', () => setLanguage(activeLanguage === 'ar' ? 'en' : 'ar'));
        }
        languageButton.dataset.noTranslate = 'true';
        let themeButton = document.getElementById('sahteinThemeToggle');
        if (!themeButton) {
            themeButton = document.createElement('button');
            themeButton.type = 'button';
            themeButton.id = 'sahteinThemeToggle';
            themeButton.className = 'sahtein-theme-toggle';
            themeButton.addEventListener('click', () => {
                safeStorageSet(THEME_KEY, document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
                applyTheme();
            });
        }
        themeButton.dataset.noTranslate = 'true';
        if (host === document.body) {
            languageButton.classList.add('sahtein-control-floating');
            themeButton.classList.add('sahtein-control-floating');
            themeButton.style.bottom = '64px';
        }
        if (host.matches('.header-actions, .admin-header-actions')) host.append(languageButton, themeButton);
        else if (host.matches('.sidebar')) {
            const logo = host.querySelector('.sidebar-logo') || host;
            let controls = host.querySelector('.sidebar-controls');
            if (!controls) {
                controls = document.createElement('div');
                controls.className = 'sidebar-controls';
                logo.append(controls);
            }
            controls.append(languageButton, themeButton);
        }
        else host.append(languageButton, themeButton);
        updateLanguageButton();
        applyTheme();
    }

    async function loadDictionary(locale, generation) {
        if (locale !== 'ar') {
            dictionary = {};
            localize(document.body);
            applyTextDirection(document.body);
            finishLocaleLoad(locale, 'ready');
            return;
        }

        if (Object.keys(dictionary).length) {
            localize(document.body);
            applyTextDirection(document.body);
            finishLocaleLoad(locale, 'cached');
            if(Date.now()-dictionarySavedAt<DICTIONARY_TTL)return;
        } else {
            document.documentElement.dataset.localePending = 'true';
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1800);
        try {
            const response = await fetch(`${API_BASE}/translations/${locale}`, { headers: { Accept: 'application/json' }, signal: controller.signal });
            if (!response.ok) throw new Error('Translation service unavailable');
            const payload = await response.json();
            const received = payload.translations && typeof payload.translations === 'object' ? payload.translations : null;
            if (!received) throw new Error('Translation data is invalid');
            dictionarySavedAt=Date.now();
            try {localStorage.setItem(DICTIONARY_KEY,JSON.stringify({savedAt:dictionarySavedAt,data:received}));}catch(_){}
            if (generation !== requestGeneration || locale !== activeLanguage) return;
            dictionary = received;
            localize(document.body);
            applyTextDirection(document.body);
            finishLocaleLoad(locale, 'ready');
        } catch (_) {
            if (generation !== requestGeneration || locale !== activeLanguage) return;
            localize(document.body);
            applyTextDirection(document.body);
            finishLocaleLoad(locale, Object.keys(dictionary).length ? 'cached' : 'fallback');
        } finally { clearTimeout(timer); }
    }

    function setLanguage(language) {
        if (language !== 'ar' && language !== 'en' || language === activeLanguage) return;
        activeLanguage = language;
        requestGeneration++;
        safeStorageSet(LANGUAGE_KEY, language);
        try { localStorage.removeItem(LEGACY_LANGUAGE_KEY); } catch (_) {}
        setDocumentDirection();
        updateLanguageButton();
        applyTheme();
        if (language === 'en') {
            dictionary = {};
            document.documentElement.dataset.localePending = 'false';
            localize(document.body);
            applyTextDirection(document.body);
            window.dispatchEvent(new CustomEvent('tabkha:language-ready', { detail: { language, status: 'ready' } }));
        } else {
            dictionary = readCachedDictionary();
            const generation = requestGeneration;
            loadDictionary(language, generation);
        }
        window.dispatchEvent(new CustomEvent('tabkha:language-changed', { detail: { language } }));
        // Reload page data through locale-scoped API queries. This prevents already
        // rendered cards, forms, and dynamic messages from retaining the old locale.
        if (!document.body.hasAttribute('data-live-locale')) window.location.reload();
    }

    setDocumentDirection();
    document.documentElement.dataset.localePending = activeLanguage === 'ar' ? 'true' : 'false';
    window.SahteinLang = {
        t: value => activeLanguage === 'ar' ? textFor(value) : value,
        value: (row, field = 'name') => {
            if (!row || typeof row !== 'object') return '';
            const otherLocale = activeLanguage === 'ar' ? 'en' : 'ar';
            const localizedKey = activeLanguage === 'ar' ? `${field}_ar` : field;
            const otherKey = activeLanguage === 'ar' ? field : `${field}_ar`;
            if (row.locale && row.locale !== activeLanguage) return '';
            if (row.locale === activeLanguage) return row[field] ?? '';
            if (Object.prototype.hasOwnProperty.call(row, localizedKey)) return row[localizedKey] ?? '';
            // Locale-scoped API payloads use a canonical field such as `name`.
            // If the row carries a sibling locale field, it is bilingual legacy data,
            // so a missing selected locale must stay missing instead of falling back.
            if (Object.prototype.hasOwnProperty.call(row, otherKey)) return '';
            return row[field] ?? '';
        },
        isArabic: () => activeLanguage === 'ar',
        localize,
        uiCopy,
        rememberArabicStyle,
        applyTheme,
        setLanguage,
        getLanguage: () => activeLanguage
    };

    const start = () => {
        mountControls();
        applyTheme();
        const generation = ++requestGeneration;
        loadDictionary(activeLanguage, generation);
        if (observer) observer.disconnect();
        observer = new MutationObserver(records => {
            if (applying || activeLanguage !== 'ar') return;
            records.forEach(record => record.addedNodes.forEach(node => {
                if (node.nodeType === Node.TEXT_NODE) {
                    applyTextDirection(node.parentElement);
                    localize(node.parentElement);
                } else if (node.nodeType === Node.ELEMENT_NODE) {
                    applyTextDirection(node);
                    localize(node);
                }
            }));
        });
        observer.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
})();
