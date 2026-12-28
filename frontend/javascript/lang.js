/* Single site-wide locale and theme controller. Keeps existing SahteinLang callers compatible. */
(function () {
    'use strict';

    const LANGUAGE_KEY = 'tabkha_language';
    const LEGACY_LANGUAGE_KEY = 'sahtein_language';
    const THEME_KEY = 'sahtein_theme';
    const DICTIONARY_KEY = 'tabkha_ui_dictionary_ar_v5';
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
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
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

    function textFor(value) {
        const source = String(value || '');
        const trimmed = source.trim();
        if (!trimmed) return source;
        const normalized = trimmed.replace(/\s+/g, ' ');
        const translated = dictionary[normalized] ?? dictionary[trimmed];
        return translated === undefined ? source : source.replace(trimmed, translated);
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
            try { localStorage.setItem(DICTIONARY_KEY, JSON.stringify(received)); } catch (_) {}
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
