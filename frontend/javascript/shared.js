/* =========================================================================
   Sahtein — shared.js
   Loaded on every page (right before </body>).
   - Highlights the current nav link.
   - Wires up the mobile hamburger menu.
   - Provides a global showToast() to replace alert().
   - Provides a catch-all toast for unhandled data-action buttons.
   - Syncs the header avatar from localStorage.
   - Handles toggle-favorite globally (heart icon toggle on any card).
   ========================================================================= */
(function () {
    'use strict';

    // Shared, accessible feedback for actual pending work; no fake progress or delayed requests.
    const feedbackCopy = (en, formal, dialect = formal) => {
        if ((window.SahteinLang?.getLanguage?.() || document.documentElement.lang) !== 'ar') return en;
        let style = 'formal';
        try { if(localStorage.getItem('sahtein_user_token')&&!location.pathname.startsWith('/admin'))style=JSON.parse(localStorage.getItem('sahtein_user')||'null')?.arabic_style || 'formal'; } catch (_) {}
        return window.SahteinLang?.uiCopy?.(en,style==='levantine'?dialect:formal) || (style==='levantine'?dialect:formal);
    };
    const feedbackText = {
        limited:['Too many requests. Wait a moment and try again.','\u0639\u062f\u062f \u0627\u0644\u0637\u0644\u0628\u0627\u062a \u0643\u0628\u064a\u0631. \u0627\u0646\u062a\u0638\u0631 \u0644\u062d\u0638\u0629 \u062b\u0645 \u0623\u0639\u062f \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629.'],
        loading:['Preparing your content…','جارٍ تجهيز المحتوى…','عم نجهّز المحتوى…'],
        retry:['Try again','إعادة المحاولة','جرّب مرة ثانية'],
        empty:['Nothing here yet','لا يوجد محتوى بعد','لسّه ما في شي هون'],
        network:['The connection was interrupted','انقطع الاتصال بالمطبخ','انقطع الاتصال بالمطبخ'],
        timeout:['This is taking longer than expected','استغرقت العملية وقتاً أطول من المتوقع','أخذت العملية وقت أطول من المتوقع'],
        server:['Something went wrong in the kitchen','حدث خلل في المطبخ','صار خلل بسيط بالمطبخ'],
        forbidden:['This area is reserved','لا تملك صلاحية الوصول','ما عندك صلاحية لهالصفحة'],
        missing:['We could not find that page','الصفحة غير موجودة','ما لقينا هالصفحة'],
        other:['We could not load this content','تعذر تحميل المحتوى','ما قدرنا نحمّل المحتوى']
    };
    const feedbackLabel = key => feedbackCopy(...(feedbackText[key]||feedbackText.other));
    const classifyFeedback = error => error?.name==='TimeoutError'||error?.status===408||error?.status===504||error?.failureCode==='timeout'?'timeout':
        error?.status===429?'limited':error?.status===403?'forbidden':error?.status===404?'missing':error?.status>=500?'server':
        error?.name==='TypeError'||error?.code==='NETWORK'||navigator.onLine===false?'network':'other';
    let feedbackPending=0, feedbackTimer, feedbackBar;
    function beginFeedback(){
        feedbackPending++;
        if(feedbackPending===1)feedbackTimer=setTimeout(()=>{
            if(!feedbackPending)return;
            if(!feedbackBar){feedbackBar=document.createElement('div');feedbackBar.className='tabkha-request-bar';feedbackBar.setAttribute('role','progressbar');feedbackBar.setAttribute('aria-label',feedbackLabel('loading'));feedbackBar.append(document.createElement('span'));document.body.append(feedbackBar);}
            feedbackBar.hidden=false;
        },120);
        let done=false;
        return ()=>{if(done)return;done=true;if(--feedbackPending===0){clearTimeout(feedbackTimer);if(feedbackBar)feedbackBar.hidden=true;}};
    }
    function skeleton(host, count=3, variant='card'){
        if(!host)return;
        host.setAttribute('aria-busy','true');
        host.replaceChildren(...Array.from({length:count},()=>{const card=document.createElement('div');card.className='tabkha-skeleton tabkha-skeleton-'+variant;card.setAttribute('aria-hidden','true');for(let i=0;i<3;i++)card.append(document.createElement('i'));return card;}));
        const status=document.createElement('span');status.className='tabkha-sr-only';status.setAttribute('role','status');status.textContent=feedbackLabel('loading');host.append(status);
    }
    function feedbackState(host,{error,kind,title,description,retry,action,label}={}){
        if(!host)return;
        host.removeAttribute('aria-busy');
        const type=kind||(error?classifyFeedback(error):'empty'), box=document.createElement('div');box.className='tabkha-feedback-state';box.dataset.kind=type;box.dataset.noTranslate='';box.setAttribute('role',error?'alert':'status');
        const mark=document.createElement('div');mark.className='tabkha-feedback-mark';mark.setAttribute('aria-hidden','true');mark.textContent=type==='empty'?'♡':type==='network'?'⌁':type==='timeout'?'◷':type==='missing'?'?':'!';
        const heading=document.createElement('strong');heading.textContent=title||feedbackLabel(type);box.append(mark,heading);
        if(description){const p=document.createElement('p');p.textContent=description;box.append(p);}
        if(retry){const btn=document.createElement('button');btn.type='button';btn.className='btn btn-outline';btn.textContent=label||feedbackLabel('retry');btn.onclick=retry;box.append(btn);}
        else if(action){const a=document.createElement('a');a.className='btn btn-outline';a.href=action;a.textContent=label||feedbackCopy('Browse recipes','تصفح الوصفات','تصفّح الوصفات');box.append(a);}
        host.replaceChildren(box);
    }
    window.TabkhaFeedback=Object.freeze({copy:feedbackCopy,label:feedbackLabel,classify:classifyFeedback,begin:beginFeedback,skeleton,state:feedbackState,ready:host=>host?.removeAttribute('aria-busy')});
    const apiBase = (window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
    // Only published, non-personal reference/catalog responses belong in this cache.
    // Never cache account, nutrition records, AI, auth, reviews, payment or admin data.
    const CACHE_KEY='tabkha_public_cache_v1';
    const publicPending=new Map();
    let publicGeneration=0;
    function loadPublicCache(){
        try {const rows=JSON.parse(localStorage.getItem(CACHE_KEY)||'{}');return rows&&typeof rows==='object'&&!Array.isArray(rows)?rows:{};}catch(_){return {};}
    }
    let publicCache=loadPublicCache();
    function publicTTL(path,config){
        if((config.method||'GET').toUpperCase()!=='GET'||config.body||config.cache==='no-store'||config.signal)return 0;
        const url=new URL(path,'http://local.invalid');
        const keys=[...url.searchParams.keys()];
        if(url.pathname==='/lookups'&&keys.every(k=>['locale','groups'].includes(k)))return 5*60*1000;
        if(url.pathname==='/categories'&&keys.every(k=>['locale','page'].includes(k)))return 60*1000;
        // Never persist arbitrary search phrases, specific recipe details or user identifiers.
        if(url.pathname==='/recipes'&&keys.every(k=>['locale','page','per_page'].includes(k)))return 30*1000;
        return 0;
    }
    function publicKey(base,path){
        const url=new URL(path,'http://local.invalid');url.searchParams.sort();
        return base+url.pathname+url.search;
    }
    function persistPublicCache(key,payload,ttl){
        try{
            const now=Date.now(), encoded=JSON.stringify(payload);
            if(encoded.length>180000)return;
            for(const [k,row] of Object.entries(publicCache))if(!row||row.expires<=now)delete publicCache[k];
            publicCache[key]={expires:now+ttl,data:payload};
            const keys=Object.keys(publicCache).sort((a,b)=>publicCache[b].expires-publicCache[a].expires);
            for(const k of keys.slice(12))delete publicCache[k];
            localStorage.setItem(CACHE_KEY,JSON.stringify(publicCache));
        }catch(_){ /* Unavailable or full storage must never block a live response. */ }
    }
    function invalidatePublicCache(){
        publicGeneration++;publicCache={};publicPending.clear();
        try{localStorage.removeItem(CACHE_KEY);}catch(_){}
    }
    window.addEventListener('storage',event=>{if(event.key===CACHE_KEY){publicGeneration++;publicCache=loadPublicCache();publicPending.clear();}});
    window.SahteinApi = window.SahteinApi || {
        base: apiBase,
        token: function () { try { return localStorage.getItem('sahtein_user_token') || ''; } catch (_) { return ''; } },
        user: function () { try { return JSON.parse(localStorage.getItem('sahtein_user') || 'null'); } catch (_) { return null; } },
        saveSession: function (payload) {
            localStorage.setItem('sahtein_user_token', payload.token);
            localStorage.setItem('sahtein_user', JSON.stringify(payload.user));
            localStorage.setItem('sahtein_logged_in', 'true');
        },
        clearSession: function () {
            localStorage.removeItem('sahtein_user_token');
            localStorage.removeItem('sahtein_user');
            localStorage.removeItem('sahtein_logged_in');
        },
        request: async function (path, options) {
            const config = {...(options||{})};
            const locale = window.SahteinLang?.getLanguage?.() || window.SahteinLang?.locale || 'ar';
            if (/^\/(?:recipes(?:\/|\?|$)|categories(?:\?|$)|lookups(?:\?|$)|recipe-assistant(?:\/|\?|$)|user\/(?:favorites|meal-plans|food-logs|disliked-ingredients|preferences|recipe-assistant\/conversations)(?:\/|\?|$))/.test(path) && !/[?&]locale=/.test(path)) {
                path += `${path.includes('?') ? '&' : '?'}locale=${encodeURIComponent(locale)}`;
            }
            const ttl=publicTTL(path,config),key=ttl?publicKey(this.base,path):null;
            if(key&&config.cache!=='reload'){
                const cached=publicCache[key];
                if(cached?.expires>Date.now())return structuredClone(cached.data);
                if(publicPending.has(key))return structuredClone(await publicPending.get(key));
            }
            const generation=publicGeneration;
            const headers = Object.assign({ Accept: 'application/json' }, config.headers || {});
            const token = this.token();
            if (token) headers.Authorization = `Bearer ${token}`;
            if (config.body && typeof config.body !== 'string') {
                headers['Content-Type'] = 'application/json';
                config.body = JSON.stringify(config.body);
            }
            const load=async()=>{
            let response;
            const finish=beginFeedback();
            try {
                if(!config.signal&&(config.method||'GET').toUpperCase()==='GET'&&typeof AbortSignal.timeout==='function')config.signal=AbortSignal.timeout(30000);
                const includeGuestCookie = /^\/ai-recipes(?:\/|\?|$)/.test(path);
                response = await fetch(`${this.base}${path}`, Object.assign({}, config, { headers, credentials: includeGuestCookie ? 'include' : (config.credentials || 'same-origin') }));
            } catch (error) {
                if (error instanceof TypeError) {
                    const network=new Error(feedbackLabel('network'));network.code='NETWORK';throw network;
                }
                throw error;
            } finally { finish(); }
            const payload = await response.json().catch(() => ({}));
            if (!response.ok) {
                const validation = payload.errors ? Object.values(payload.errors).flat().join(' ') : '';
                const error = new Error(validation || payload.message || 'The request could not be completed.');
                error.status = response.status;
                error.errors = payload.errors || {};
            error.failureCode = typeof payload.failure_code === 'string' ? payload.failure_code : null;
                throw error;
            }
            if(key&&generation===publicGeneration)persistPublicCache(key,payload,ttl);
            if(/^\/admin\//.test(path)&&(config.method||'GET').toUpperCase()!=='GET')invalidatePublicCache();
            return payload;
            };
            if(!key)return load();
            const pending=load();publicPending.set(key,pending);
            try{return structuredClone(await pending);}
            finally{if(publicPending.get(key)===pending)publicPending.delete(key);}
        }
    };

    // Signed-in users get the recipe helper as a floating site-wide widget.
    // Admin workspace and authentication screens keep their own focused UI.
    const currentFile = ((window.TabkhaRoutes?.legacyPath || location.pathname).split('/').pop() || 'index.html').toLowerCase();
    const isAdminScreen = currentFile.startsWith('admin-');
    const isAuthScreen = currentFile === 'login.html' || currentFile === 'admin-login.html';
    if (!isAdminScreen && !isAuthScreen && !['planner-setup.html','personalizing.html','feedback-error.html','subscribe.html','checkout.html','cook.html'].includes(currentFile) && isLoggedIn()) {
        const css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = (/\/pages\//.test((window.TabkhaRoutes?.legacyPath || location.pathname)) ? '../css/recipe-assistant-widget.css' : 'css/recipe-assistant-widget.css') + '?v=20261227-mini-chef';
        document.head.appendChild(css);
        const widgetScript = document.createElement('script');
        widgetScript.src = (/\/pages\//.test((window.TabkhaRoutes?.legacyPath || location.pathname)) ? '../javascript/recipe-assistant-widget.js' : 'javascript/recipe-assistant-widget.js') + '?v=20261227-mini-chef-avatar';
        widgetScript.defer = true;
        document.body.appendChild(widgetScript);
    }

    /* ---------- Login flag (shared) ---------- */
    function isLoggedIn() {
        try {
            return Boolean(localStorage.getItem('sahtein_user_token'));
        } catch (err) {
            return false;
        }
    }

    /* ---------- Shared public navigation ---------- */
    const header = document.querySelector('.site-header');
    const inPages = /\/pages\//.test((window.TabkhaRoutes?.legacyPath || location.pathname));
    const pages = inPages ? '' : 'pages/';
    if (header?.hasAttribute('data-public-header')) {
        mountPublicHeader();
    }

    function mountPublicHeader() {
        const home = inPages ? '../index.html' : 'index.html';
        header.innerHTML = `
            <div class="container header-inner">
                <a href="${home}" class="logo"><span class="brand-lockup" data-no-translate>
                    <span class="brand-symbol" data-header-brand-motion aria-hidden="true"></span>
                    <span class="brand-en" lang="en" dir="ltr">tabkha</span>
                    <span class="brand-ar" lang="ar" dir="rtl">طبخة</span>
                </span></a>
                <nav class="nav-links" aria-label="Main navigation"></nav>
                <div class="header-actions">
                    <button type="button" class="icon-btn" data-requires-login="true" data-action="favorites"><i class="fa-regular fa-heart" aria-hidden="true"></i></button>
                    <button type="button" class="icon-btn" data-requires-login="true" data-action="profile"><i class="fa-regular fa-user" aria-hidden="true"></i></button>
                </div>
            </div>`;
        mountHeaderBrandMotion(home);
        // Keep the assistant page available without a main-menu link.
        const showAssistantInNavigation = false;
        const links = [
            [home, 'Home'],
            [`${pages}recipes.html`, 'Recipes', ['recipe-detail.html','cook.html']],
            [`${pages}healthy-day.html`, 'Healthy Day', ['water.html', 'fasting.html']],
            [`${pages}meal-planner.html`, 'Meal Planner', ['planner-setup.html']],
            [`${pages}community.html`, 'Community'],
            [`${pages}nutrition.html`, 'Nutrition'],
            ...(showAssistantInNavigation ? [[`${pages}ai-recipe.html`, 'AI Chef']] : []),
            [`${pages}ai-generator.html`, 'Recipe Generator'],
        ];
        const nav = header.querySelector('.nav-links');
        for (const [href, label, related = []] of links) {
            const link = document.createElement('a');
            link.href = window.TabkhaRoutes?.href(href) ?? href;
            link.textContent = label;
            const isCurrent = href.split('/').pop() === currentFile;
            if (isCurrent || related.includes(currentFile)) {
                link.classList.add('active');
                link.setAttribute('aria-current', isCurrent ? 'page' : 'location');
            }
            nav.append(link);
        }
    }

    function mountHeaderBrandMotion(home) {
        const mark = header.querySelector('[data-header-brand-motion]');
        const link = mark?.closest('a');
        if (!link || !window.matchMedia) return;
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const assetPath = home.replace(/index\.html$/, 'assets/brand/');
        let image = null;
        let replay = 0;
        let timeout;

        function settle() {
            clearTimeout(timeout);
            image?.remove();
            image = null;
            mark.classList.remove('brand-symbol-playing');
        }

        function play() {
            if (preference.matches || image) return;
            const clip = new Image();
            clip.alt = '';
            clip.className = 'header-brand-clip';
            image = clip;
            clip.addEventListener('load', () => {
                if (image !== clip) return;
                mark.classList.add('brand-symbol-playing');
                clearTimeout(timeout);
                timeout = setTimeout(settle, 2400);
            }, { once: true });
            clip.addEventListener('error', () => { if (image === clip) settle(); }, { once: true });
            mark.append(clip);
            const dark = document.documentElement.dataset.theme === 'dark';
            timeout = setTimeout(settle, 5000);
            clip.src = assetPath + (dark ? 'pot-motion-dark.svg' : 'pot-motion.svg') + '?play=' + Date.now() + '-' + (++replay);
        }

        link.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') play(); });
        link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(); });
        preference.addEventListener('change', settle);
        if (currentFile === 'index.html') {
            let seen = false;
            try {
                seen = sessionStorage.getItem('tabkha-header-brand-played') === '1';
                if (!seen && !preference.matches) sessionStorage.setItem('tabkha-header-brand-played', '1');
            } catch (_) {}
            if (!seen) requestAnimationFrame(play);
        }
    }

    /* ---------- Styled header icon tooltips ---------- */
    function translated(value) {
        return window.SahteinLang?.t?.(value) || value;
    }

    function refreshHeaderLabels() {
        document.querySelectorAll('.header-actions .icon-btn').forEach(function (button) {
            const action = button.dataset.action;
            let label = button.getAttribute('title');
            if (action === 'profile') label = isLoggedIn() ? 'Your profile' : 'Sign in to view profile';
            else if (action === 'favorites') label = isLoggedIn() ? 'Saved recipes' : 'Sign in to save favorites';
            else if (action === 'sign-out') {
                label = 'Sign out';
                const icon = button.querySelector('svg');
                if (icon) icon.style.transform = document.documentElement.dir === 'rtl' ? 'scaleX(-1)' : '';
            }
            if (!label) return;
            label = translated(label);
            button.setAttribute('data-tooltip', label);
            button.setAttribute('aria-label', label);
            if (action && `${action}.html` === currentFile) button.setAttribute('aria-current', 'page');
            button.removeAttribute('title');
        });
    }
    refreshHeaderLabels();

    /* ---------- Mobile hamburger menu ---------- */
    if (header) {
        let toggle = header.querySelector('.nav-toggle');
        if (!toggle) {
            toggle = document.createElement('button');
            toggle.type = 'button';
            toggle.className = 'nav-toggle';
            toggle.setAttribute('aria-label', translated('Toggle menu'));
            toggle.setAttribute('aria-expanded', 'false');
            toggle.innerHTML = '<i class="fa-solid fa-bars"></i>';

            const actions = header.querySelector('.header-actions');
            if (actions && actions.parentNode) {
                actions.parentNode.insertBefore(toggle, actions.nextSibling);
            } else {
                const inner = header.querySelector('.header-inner');
                if (inner) inner.appendChild(toggle);
            }
        }

        const navLinks = header.querySelector('.nav-links');
        const collapsedMenu = window.matchMedia('(max-width: 1199px)');
        if (navLinks) {
            navLinks.id ||= 'siteNavigation';
            navLinks.setAttribute('aria-label', translated('Main navigation'));
            toggle.setAttribute('aria-controls', navLinks.id);
        }

        function addMenuLink(action, label, href, requiresLogin) {
            if (!navLinks || navLinks.querySelector(`[data-menu-account-link="${action}"]`)) return;
            const link = document.createElement('a');
            link.href = href;
            if (action !== 'sign-in') link.dataset.action = action;
            link.dataset.menuAccountLink = action;
            if (requiresLogin) link.dataset.requiresLogin = 'true';
            if (href.split('/').pop() === currentFile) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
            link.textContent = translated(label);
            navLinks.appendChild(link);
        }

        function refreshAccountLinks() {
            const signedIn = isLoggedIn();
            const actions = header.matches('[data-public-header]') ? header.querySelector('.header-actions') : null;
            const oldIcon = actions?.querySelector('[data-action="sign-out"]');
            if (signedIn && actions && !oldIcon) {
                const logout = document.createElement('button');
                logout.type = 'button';
                logout.className = 'icon-btn';
                logout.dataset.action = 'sign-out';
                logout.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 4H5v16h5m-1-8h12m-5-5 5 5-5 5"/></svg>';
                const profile = actions.querySelector('[data-action="profile"]');
                if (profile) profile.after(logout);
                else actions.append(logout);
            }
            if (!signedIn) oldIcon?.remove();
            if(actions){
                let start=actions.querySelector('.home-start-free');
                if(signedIn)start?.remove();
                else{
                    if(!start){start=document.createElement('a');start.className='home-start-free';start.href=window.TabkhaRoutes?.href(pages+'login.html?mode=register')??pages+'login.html?mode=register';start.dataset.noTranslate='';actions.append(start);}
                    start.textContent=window.SahteinLang?.uiCopy?.('Start free','ابدأ مجاناً')||translated('Start free');
                }
            }
            if (navLinks) {
                addMenuLink('profile', 'Your profile', pages+'profile.html', true);
                addMenuLink('favorites', 'Saved recipes', pages+'favorites.html', true);
                if (!signedIn) addMenuLink('sign-in', 'Sign in', pages+'login.html', false);
                else if (!actions) addMenuLink('sign-out', 'Sign out', '#', false);
                navLinks.querySelectorAll('[data-menu-account-link]').forEach(link => {
                    const key = link.dataset.menuAccountLink;
                    if ((key === 'sign-in' && signedIn) || (key === 'sign-out' && (!signedIn || actions))) {
                        link.remove();
                        return;
                    }
                    const label = key === 'profile' ? 'Your profile' : key === 'favorites' ? 'Saved recipes' : key === 'sign-out' ? 'Sign out' : 'Sign in';
                    link.textContent = translated(label);
                });
            }
            refreshHeaderLabels();
        }

        refreshAccountLinks();

        function setOpen(isOpen, restoreFocus) {
            const collapsible = collapsedMenu.matches;
            const menuOpen = collapsible && isOpen;
            header.classList.toggle('nav-open', menuOpen);
            toggle.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
            document.body.classList.toggle('nav-menu-open', menuOpen);
            if (navLinks) {
                navLinks.setAttribute('aria-hidden', collapsible && !menuOpen ? 'true' : 'false');
                navLinks.inert = collapsible && !menuOpen;
            }
            const icon = toggle.querySelector('i');
            if (icon) {
                icon.className = menuOpen
                    ? 'fa-solid fa-xmark'
                    : 'fa-solid fa-bars';
            }
            if (!isOpen && restoreFocus) toggle.focus();
        }

        function refreshToggleLabel() {
            toggle.setAttribute('aria-label', translated('Toggle menu'));
            navLinks?.setAttribute('aria-label', translated('Main navigation'));
        }
        refreshToggleLabel();

        setOpen(false);

        toggle.addEventListener('click', function (e) {
            e.stopPropagation();
            const opening = !header.classList.contains('nav-open');
            setOpen(opening);
            if (opening) navLinks?.querySelector('a[href]')?.focus({ preventScroll: true });
        });

        navLinks?.addEventListener('click', function (event) {
            if (event.target.closest('a[href]')) setOpen(false, header.classList.contains('nav-open'));
        });

        header.addEventListener('focusout', function (event) {
            if (event.relatedTarget && !header.contains(event.relatedTarget) && header.classList.contains('nav-open')) {
                setOpen(false);
            }
        });

        document.addEventListener('click', function (e) {
            if (header.classList.contains('nav-open') && !header.contains(e.target)) {
                setOpen(false);
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && header.classList.contains('nav-open')) setOpen(false, true);
        });

        collapsedMenu.addEventListener('change', () => setOpen(false));

        window.addEventListener('tabkha:language-ready', refreshAccountLinks);
        window.addEventListener('tabkha:language-ready', refreshToggleLabel);
        window.addEventListener('tabkha:language-ready', refreshHeaderLabels);
        window.addEventListener('tabkha:language-changed', refreshAccountLinks);
        window.addEventListener('tabkha:language-changed', refreshToggleLabel);
        window.addEventListener('tabkha:language-changed', refreshHeaderLabels);
    }

    /* ---------- Global toast helper ---------- */
    function ensureToastElement() {
        let toast = document.getElementById('sahteinToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'sahteinToast';
            toast.className = 'sahtein-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.setAttribute('aria-atomic', 'true');
            const icon = document.createElement('i');
            icon.setAttribute('aria-hidden', 'true');
            const message = document.createElement('span');
            const close = document.createElement('button');
            close.type = 'button';
            close.className = 'sahtein-toast-dismiss';
            close.setAttribute('aria-label', window.SahteinLang?.t('Dismiss notification') || 'Dismiss notification');
            close.textContent = '×';
            close.addEventListener('click', function () {
                clearTimeout(window.__sahteinToastTimer);
                toast.classList.remove('show');
            });
            toast.append(icon, message, close);
            document.body.appendChild(toast);
        }
        return toast;
    }

    window.showToast = function (message, isError) {
        const toast = ensureToastElement();
        const msg = toast.querySelector('span');
        const icon = toast.querySelector('i');
        msg.textContent = window.SahteinLang?.t(message) || message;
        toast.classList.toggle('error', !!isError);
        toast.setAttribute('role', isError ? 'alert' : 'status');
        toast.setAttribute('aria-live', isError ? 'assertive' : 'polite');
        icon.className = isError
            ? 'fa-solid fa-circle-exclamation'
            : 'fa-solid fa-circle-check';
        toast.querySelector('.sahtein-toast-dismiss')?.setAttribute('aria-label', window.SahteinLang?.t('Dismiss notification') || 'Dismiss notification');
        toast.classList.add('show');

        clearTimeout(window.__sahteinToastTimer);
        window.__sahteinToastTimer = setTimeout(function () {
            toast.classList.remove('show');
        }, isError ? 6500 : 4500);
    };

    function openTabkhaDialog(options) {
        const settings = options || {};
        const t = value => window.SahteinLang?.t(value) || value;
        const previousFocus = document.activeElement;
        const backdrop = document.createElement('div');
        backdrop.className = 'tabkha-dialog-backdrop';
        const form = document.createElement('form');
        form.className = 'tabkha-dialog';
        if (settings.notice) form.classList.add('tabkha-notice');
        form.setAttribute('role', 'dialog');
        form.setAttribute('aria-modal', 'true');
        const titleId = `tabkhaDialogTitle-${Date.now()}`;
        form.setAttribute('aria-labelledby', titleId);
        const title = document.createElement('h2');
        title.id = titleId;
        title.textContent = t(settings.title || (settings.input ? 'Update details' : 'Please confirm'));
        const message = document.createElement('p');
        message.textContent = t(settings.message || '');
        form.append(title, message);

        let field = null;
        if (settings.input) {
            const label = document.createElement('label');
            label.textContent = t(settings.inputLabel || 'Value');
            field = document.createElement('input');
            field.type = settings.inputType || 'text';
            field.value = settings.defaultValue ?? '';
            if (settings.inputType === 'number') {
                field.min = settings.min ?? '0.01';
                field.step = settings.step ?? 'any';
                field.inputMode = 'decimal';
            }
            label.appendChild(field);
            form.appendChild(label);
        }

        const actions = document.createElement('div');
        actions.className = 'tabkha-dialog-actions';
        const cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.textContent = t(settings.cancelLabel || 'Cancel');
        const submit = document.createElement('button');
        submit.type = 'submit';
        submit.dataset.dialogSubmit = '';
        submit.textContent = t(settings.confirmLabel || (settings.input ? 'Save' : 'Continue'));
        if (!settings.notice) actions.append(cancel);
        actions.append(submit);
        if (document.body.classList.contains('admin-workspace')) {
            const body = document.createElement('div');
            body.className = 'admin-dialog-body';
            body.append(...form.children);
            form.classList.add('admin-dialog-pinned');
            form.appendChild(body);
        }
        form.appendChild(actions);
        backdrop.appendChild(form);

        return new Promise(resolve => {
            let finished = false;
            const finish = value => {
                if (finished) return;
                finished = true;
                document.removeEventListener('keydown', onKeyDown, true);
                backdrop.remove();
                document.body.classList.toggle('modal-open', Boolean(document.querySelector('.modal-overlay.active,.tax-modal.open')));
                if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
                resolve(value);
            };
            const focusable = () => [...form.querySelectorAll('button:not([disabled]),input:not([disabled])')];
            const onKeyDown = event => {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    finish(settings.input ? null : false);
                } else if (event.key === 'Tab') {
                    const items = focusable();
                    const first = items[0], last = items[items.length - 1];
                    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
                }
            };
            cancel.addEventListener('click', () => finish(settings.input ? null : false));
            backdrop.addEventListener('click', event => {
                if (event.target === backdrop) finish(settings.input ? null : false);
            });
            form.addEventListener('submit', event => {
                event.preventDefault();
                if (field && !field.reportValidity()) return;
                finish(field ? field.value : true);
            });
            document.addEventListener('keydown', onKeyDown, true);
            document.body.appendChild(backdrop);
            document.body.classList.add('modal-open');
            (field || (settings.notice ? submit : cancel)).focus();
        });
    }

    window.confirmDialog = (message, options) => openTabkhaDialog({ ...options, message });
    window.alertDialog = (message, options) => openTabkhaDialog({ ...options, message, notice:true });
    window.promptDialog = (message, defaultValue, options) => openTabkhaDialog({ ...(options || {}), message, defaultValue, input: true });

    /* ---------- Global avatar sync ---------- */
    function getStoredProfile(key) {
        try {
            return JSON.parse(localStorage.getItem(key)) || {};
        } catch (err) {
            return {};
        }
    }

    function renderHeaderAvatars() {
        const user = getStoredProfile('sahtein_user');
        const admin = getStoredProfile('sahtein_admin');
        const src = isLoggedIn() ? (user.avatar || admin.avatar || '') : '';

        document.querySelectorAll('.header-actions .icon-btn[data-action="profile"]').forEach(function (btn) {
            if (src) {
                const image = document.createElement('img');
                image.src = src;
                image.alt = 'Profile';
                image.style.cssText = 'width:26px;height:26px;border-radius:50%;object-fit:cover;display:block;';
                btn.replaceChildren(image);
            } else {
                btn.innerHTML = '<i class="fa-regular fa-user"></i>';
            }
        });
    }

    window.renderHeaderAvatars = renderHeaderAvatars;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', renderHeaderAvatars);
    } else {
        renderHeaderAvatars();
    }

    /* ---------- Gate the "Admin workspace" quick-link (profile page) ---------- */
    /* The admin link is shown on profile.html. Hide it for non-admin users.  */
    document.querySelectorAll('[data-action="admin"]').forEach(function (el) {
        const admin = getStoredProfile('sahtein_admin');
        const hasAdmin = !!(admin && admin.username);
        if (!hasAdmin) {
            el.style.display = 'none';
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('tabindex', '-1');
        }
    });

    /* ---------- Global toggle-favorite handler ---------- */
    /* On any page with a recipe card heart, toggle the heart icon and      */
    /* show a toast. Pages with their own toggle-favorite handler (e.g.     */
    /* favorites.html, which removes the card) mark the event as handled    */
    /* by calling stopImmediatePropagation, so this won't run there.        */
    document.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-action="toggle-favorite"]');
        if (!btn) return;
        if (e.defaultPrevented) return;

        // favorites.html handles its own removal — skip here
        if (window.__sahteinFavoriteHandledByPage) return;

        // If not logged in, let auth-guard handle the redirect
        if (!isLoggedIn()) return;

        e.preventDefault();
        e.stopPropagation();

        const icon = btn.querySelector('i');
        if (!icon) return;

        const isSaved = icon.classList.contains('fa-solid');
        if (isSaved) {
            icon.classList.remove('fa-solid');
            icon.classList.add('fa-regular');
            if (window.showToast) window.showToast('Removed from favorites.');
        } else {
            icon.classList.remove('fa-regular');
            icon.classList.add('fa-solid');
            if (window.showToast) window.showToast('Saved to favorites.');
        }
    });

    /* ---------- Catch-all toast for unhandled demo actions ---------- */
    /* Any button with data-action that isn't picked up by another handler  */
    /* (auth-guard.js or page-specific JS) gets a friendly toast instead    */
    /* of doing nothing. If another handler called preventDefault() or      */
    /* stopImmediatePropagation() first, we skip.                          */
    const HANDLED_ELSEWHERE = [
        // ---------- auth-guard.js ----------
        'sign-out', 'exit-admin',
        'favorites', 'profile', 'meal-planner', 'healthy-day',
        'community', 'ai-recipe', 'admin',

        // ---------- admin-dashboard.html ----------
        'approve-recipe', 'reject-recipe', 'view-recipe',
        'approve-publish', 'reject-with-reason',
        'filter-pending', 'open-guidelines',
        'view-post', 'view-thread', 'remove-post',
        'warn-user', 'dismiss-report',

        // ---------- admin-recipes.html ----------
        'open-add-recipe', 'edit-recipe', 'close-recipe-modal', 'save-recipe',
        'delete-recipe', 'close-delete-modal', 'confirm-delete-recipe',
        'filter-recipes', 'export-recipes', 'bulk-recipes',

        // ---------- admin-categories.html ----------
        'switch-category-tab', 'open-add-category', 'edit-category',
        'delete-category', 'close-category-modal', 'save-category',
        'close-delete-modal', 'confirm-delete-category',

        // ---------- admin-ai-recipes.html ----------
        'publish-ai', 'unpublish-ai', 'reject-ai', 'delete-ai',
        'review-ai', 'view-ai', 'view-ai-reason',
        'filter-ai-status', 'bulk-ai-actions', 'export-ai-report',

        // ---------- admin-users.html ----------
        'view-user', 'message-user', 'suspend-user', 'restore-user',
        'delete-user', 'search-users', 'export-users', 'bulk-users',

        // ---------- admin-ingredients.html ----------
        'add-ingredient', 'edit-ingredient', 'delete-ingredient',
        'filter-ingredients', 'export-ingredients', 'bulk-ingredients',

        // ---------- ai-recipe.html (inline) ----------
        'generate-recipe',

        // ---------- favorites.html (inline) ----------
        'toggle-favorite',

        // ---------- profile.html (inline) ----------
        'edit-preferences',

        // ---------- recipe-detail.html (inline) ----------
        'save-favorite', 'add-to-plan', 'write-review', 'submit-review',

        // ---------- pages with only a page-level handler on some actions ----------
        // These get a toast on pages that lack a handler, which is the
        // intended behavior. Add them here so they don't ALSO try to
        // trigger a second toast via this catch-all on top of the page's
        // own toast (defensive only — no real double-fire happens today).
        'add-recipe', 'create-post', 'edit-goals', 'edit-meal',
        'export-shopping-list', 'focus-post', 'join-community',
        'like-post', 'log-meal', 'personalised-plan', 'remove-meal',
        'reply-post', 'save-draft', 'save-nutrition-tips', 'share-post'
    ];

    document.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        if (e.defaultPrevented) return;

        const action = btn.dataset.action;
        if (!action) return;
        if (HANDLED_ELSEWHERE.indexOf(action) !== -1) return;

        // Only show a toast for genuinely unimplemented demo actions
        if (window.showToast) {
            window.showToast('This action is not available in the demo.');
        }
        e.preventDefault();
    });
})();

/* One localized date picker for every native date input. */
(() => {
  'use strict';
  let dialog, active, month, year, lower, upper;
  const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const parse=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?new Date(s+'T12:00:00'):null;
  const date=(y,m,d=1)=>new Date(y,m,d,12);
  const ar=()=>document.documentElement.lang==='ar';
  const tr=(en,arabic)=>window.SahteinLang?.uiCopy?.(en,arabic)??(ar()?arabic:en);
  const isBirthday=()=>active?.name==='date_of_birth'||/birth/i.test(active?.id||'');
  const fmt=(d,options)=>new Intl.DateTimeFormat(ar()?'ar-JO':'en-US',{calendar:'gregory',...options}).format(d);
  const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
  function choose(value){
    if(!active)return;
    active.value=value;active.dispatchEvent(new Event('input',{bubbles:true}));active.dispatchEvent(new Event('change',{bubbles:true}));dialog.close();
  }
  function inRange(s){return (!active.min||s>=active.min)&&(!active.max||s<=active.max);}
  function move(n){const d=date(year,month+n);if(iso(date(d.getFullYear(),d.getMonth()+1,0))<lower||iso(d)>upper)return;month=d.getMonth();year=d.getFullYear();render();const target=dialog.querySelector('[data-nav="'+n+'"]');if(target&&!target.disabled)target.focus();}
  function render(){
    dialog.replaceChildren();
    const title=el('div','tk-cal-title'),titleCopy=el('div','tk-cal-title-copy');
    const heading=el('strong',null,isBirthday()?tr('Date of birth','تاريخ الميلاد'):tr('Choose a date','اختيار التاريخ'));heading.id='tk-calendar-title';
    const hint=el('small',null,active.value?fmt(parse(active.value),{dateStyle:'long'}):isBirthday()?tr('Select a year, month, then day','حدد السنة والشهر ثم اليوم'):tr('Choose a day to apply your date','حدد اليوم لتطبيق التاريخ'));titleCopy.append(heading,hint);
    const titleIcon=el('span','tk-cal-badge');titleIcon.setAttribute('aria-hidden','true');
    titleIcon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18m-13 4h2m4 0h2"/></svg>';
    title.append(titleIcon,titleCopy);
    const close=el('button','tk-cal-close','×');close.type='button';close.setAttribute('aria-label',tr('Close','إغلاق'));close.addEventListener('click',()=>dialog.close());title.append(close);dialog.append(title);
    const row=el('div','tk-cal-controls'),prev=el('button','tk-cal-nav','‹'),next=el('button','tk-cal-nav','›');
    for(const [button,n,label] of [[prev,-1,tr('Previous month','الشهر السابق')],[next,1,tr('Next month','الشهر التالي')]]){button.type='button';button.dataset.nav=String(n);button.setAttribute('aria-label',label);button.addEventListener('click',()=>move(n));}
    prev.disabled=iso(date(year,month,1))<=lower;next.disabled=iso(date(year,month+1,0))>=upper;
    const monthSel=el('select','tk-cal-select'),yearSel=el('select','tk-cal-select');
    monthSel.setAttribute('aria-label',tr('Month','الشهر'));yearSel.setAttribute('aria-label',tr('Year','السنة'));
    for(let m=0;m<12;m++){const option=el('option',null,fmt(date(year,m),{month:'long'}));option.value=String(m);option.selected=m===month;option.disabled=iso(date(year,m+1,0))<lower||iso(date(year,m))>upper;monthSel.append(option);}
    for(let y=Number(upper.slice(0,4));y>=Number(lower.slice(0,4));y--){const option=el('option',null,new Intl.NumberFormat(ar()?'ar-JO':'en',{useGrouping:false}).format(y));option.value=String(y);option.selected=y===year;yearSel.append(option);}
    monthSel.addEventListener('change',()=>{month=Number(monthSel.value);render();dialog.querySelectorAll('select')[0].focus();});
    yearSel.addEventListener('change',()=>{year=Number(yearSel.value);if(iso(date(year,month+1,0))<lower)month=parse(lower).getMonth();if(iso(date(year,month))>upper)month=parse(upper).getMonth();render();dialog.querySelectorAll('select')[1].focus();});
    const monthLabel=el('label','tk-cal-field'),yearLabel=el('label','tk-cal-field');
    monthLabel.append(el('span',null,tr('Month','الشهر')),monthSel);yearLabel.append(el('span',null,tr('Year','السنة')),yearSel);
    row.append(prev,monthLabel,yearLabel,next);dialog.append(row);
    const grid=el('div','tk-cal-grid'),first=date(year,month),start=ar()?6:0,offset=(first.getDay()-start+7)%7;
    for(let i=0;i<7;i++){const weekday=date(2026,0,4+(start+i)%7);const head=el('span','tk-cal-weekday',ar()?['أحد','اثن','ثلا','أربع','خميس','جمعة','سبت'][weekday.getDay()]:fmt(weekday,{weekday:'short'}));head.title=fmt(weekday,{weekday:'long'});grid.append(head);}
    const days=date(year,month+1,0).getDate(),today=iso(new Date());
    for(let i=0;i<offset;i++)grid.append(el('span','tk-cal-blank'));
    for(let d=1;d<=days;d++){
      const day=date(year,month,d),v=iso(day),button=el('button','tk-cal-day',fmt(day,{day:'numeric'}));
      button.type='button';button.disabled=!inRange(v);button.setAttribute('aria-label',fmt(day,{dateStyle:'full'}));button.setAttribute('aria-pressed',String(active.value===v));if(v===today)button.setAttribute('aria-current','date');
      button.addEventListener('click',()=>choose(v));grid.append(button);
    }
    dialog.append(grid);
    const footer=el('div','tk-cal-footer'),clear=el('button','tk-cal-secondary',tr('Clear','مسح')),todayBtn=el('button','tk-cal-primary',isBirthday()?tr('Cancel','إلغاء'):tr('Today','اليوم'));
    clear.type=todayBtn.type='button';clear.disabled=active.required;todayBtn.disabled=!isBirthday()&&!inRange(today);clear.addEventListener('click',()=>choose(''));todayBtn.addEventListener('click',()=>isBirthday()?dialog.close():choose(today));footer.append(clear,todayBtn);dialog.append(footer);
  }
  function open(input){
    if(input.disabled||input.readOnly)return;
    active=input;const now=new Date();
    lower=parse(input.min)?input.min:iso(date(Math.max(1900,now.getFullYear()-125),0));
    upper=parse(input.max)?input.max:iso(date(now.getFullYear()+100,11,31));
    const start=parse(input.value)||(isBirthday()?date(now.getFullYear()-25,now.getMonth()):now);const chosen=iso(start)<lower?parse(lower):iso(start)>upper?parse(upper):start;
    year=chosen.getFullYear();month=chosen.getMonth();
    if(!dialog){dialog=el('dialog','tk-calendar');dialog.id='tkCalendar';dialog.setAttribute('aria-labelledby','tk-calendar-title');dialog.setAttribute('data-no-translate','');document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});dialog.addEventListener('close',()=>{active?.focus({preventScroll:true});active=null;});}
    dialog.dir=ar()?'rtl':'ltr';render();dialog.showModal();(dialog.querySelector('[aria-pressed="true"]')||(isBirthday()?dialog.querySelectorAll('.tk-cal-select')[1]:dialog.querySelector('.tk-cal-select'))).focus();
  }
  document.addEventListener('click',e=>{if(e.target instanceof HTMLInputElement&&e.target.type==='date'&&!e.target.disabled&&!e.target.readOnly){e.preventDefault();open(e.target);}},true);
  document.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement&&e.target.type==='date'&&(e.key==='Enter'||(e.altKey&&e.key==='ArrowDown'))){e.preventDefault();open(e.target);}},true);
  document.addEventListener('keydown',e=>{if(!dialog?.open||!e.target.classList.contains('tk-cal-day'))return;const buttons=[...dialog.querySelectorAll('.tk-cal-day')],i=buttons.indexOf(e.target);const delta={ArrowLeft:ar()?1:-1,ArrowRight:ar()?-1:1,ArrowUp:-7,ArrowDown:7}[e.key];if(delta!=null){e.preventDefault();let next=i+delta;while(next>=0&&next<buttons.length&&buttons[next].disabled)next+=Math.sign(delta);buttons[next]?.focus();}});
})();
