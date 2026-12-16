/* One site-wide locale and theme controller. Existing SahteinLang callers are kept compatible. */
(function () {
    'use strict';

    const LANGUAGE_KEY = 'tabkha_language';
    const LEGACY_LANGUAGE_KEY = 'sahtein_language';
    const THEME_KEY = 'sahtein_theme';
    const API_BASE = String(window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
    const originalText = new WeakMap();
    const originalAttributes = new WeakMap();
    let dictionary = {};
    let activeLanguage = readLanguage();
    let applying = false;

    function readLanguage() {
        try {
            const selected = localStorage.getItem(LANGUAGE_KEY);
            if (selected === 'ar' || selected === 'en') return selected;
            const legacy = localStorage.getItem(LEGACY_LANGUAGE_KEY);
            return legacy === 'ar' || legacy === 'en' ? legacy : 'ar';
        } catch (_) { return 'ar'; }
    }

    function setDocumentDirection() {
        document.documentElement.lang = activeLanguage;
        document.documentElement.dir = activeLanguage === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.dataset.language = activeLanguage;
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
            const attrs = ['placeholder', 'title', 'aria-label'];
            const elements = [root, ...(root.querySelectorAll ? Array.from(root.querySelectorAll('*')) : [])];
            elements.forEach(el => attrs.forEach(attr => {
                if (!el.hasAttribute(attr)) return;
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
        let dark = false;
        try { dark = localStorage.getItem(THEME_KEY) === 'dark'; } catch (_) {}
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        const button = document.getElementById('sahteinThemeToggle');
        if (button) {
            button.innerHTML = dark ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>' : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
            const labelKey = dark ? 'Switch to light theme' : 'Switch to dark theme';
            const label = activeLanguage === 'ar' ? textFor(labelKey) : labelKey;
            button.setAttribute('aria-label', label);
            button.title = label;
        }
    }

    function updateLanguageButton() {
        const button = document.getElementById('tabkhaLanguageToggle');
        if (!button) return;
        button.textContent = activeLanguage === 'ar' ? 'English' : 'العربية';
        const labelKey = activeLanguage === 'ar' ? 'Switch language to English' : 'Switch language to Arabic';
        button.setAttribute('aria-label', activeLanguage === 'ar' ? textFor(labelKey) : labelKey);
        button.title = button.getAttribute('aria-label');
    }

    function mountControls() {
        const headerActions = document.querySelector('.header-actions');
        const adminActions = document.querySelector('.admin-header-actions');
        const adminHeader = document.querySelector('.admin-header');
        const sidebar = document.querySelector('.sidebar');
        const host = headerActions || adminActions || adminHeader || sidebar || document.body;
        let languageButton = document.getElementById('tabkhaLanguageToggle');
        if (!languageButton) {
            languageButton = document.createElement('button');
            languageButton.id = 'tabkhaLanguageToggle';
            languageButton.type = 'button';
            languageButton.className = 'tabkha-language-toggle';
            languageButton.addEventListener('click', () => setLanguage(activeLanguage === 'ar' ? 'en' : 'ar'));
        }
        let themeButton = document.getElementById('sahteinThemeToggle');
        if (!themeButton) {
            themeButton = document.createElement('button');
            themeButton.type = 'button';
            themeButton.id = 'sahteinThemeToggle';
            themeButton.className = 'sahtein-theme-toggle';
            themeButton.addEventListener('click', () => {
                const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
                try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
                applyTheme();
            });
        }
        if (host === document.body) {
            languageButton.classList.add('sahtein-control-floating');
            themeButton.classList.add('sahtein-control-floating');
            themeButton.style.bottom = '64px';
        }
        if (headerActions || adminActions) host.append(languageButton, themeButton);
        else if (sidebar) {
            const logo = sidebar.querySelector('.sidebar-logo');
            (logo || sidebar).append(languageButton, themeButton);
        } else if (adminHeader) host.append(languageButton, themeButton);
        else host.append(languageButton, themeButton);
        updateLanguageButton();
        applyTheme();
    }

    async function loadDictionary() {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        try {
            const response = await fetch(`${API_BASE}/translations/${activeLanguage}`, { headers: { Accept: 'application/json' }, signal: controller.signal });
            if (response.ok) {
                const payload = await response.json();
                dictionary = payload.translations && typeof payload.translations === 'object' ? payload.translations : {};
            }
        } catch (_) {
            // Arabic direction remains active if the API is offline; text falls back to source strings.
        } finally {
            clearTimeout(timer);
            applyTextDirection(document.body);
            localize(document.body);
            updateLanguageButton();
            applyTheme();
            window.dispatchEvent(new CustomEvent('tabkha:language-ready', { detail: { language: activeLanguage } }));
        }
    }

    function setLanguage(language) {
        if (language !== 'ar' && language !== 'en') return;
        activeLanguage = language;
        try { localStorage.setItem(LANGUAGE_KEY, language); } catch (_) {}
        setDocumentDirection();
        dictionary = {};
        updateLanguageButton();
        applyTheme();
        loadDictionary();
        applyTextDirection(document.body);
        localize(document.body);
        window.dispatchEvent(new CustomEvent('tabkha:language-changed', { detail: { language } }));
    }

    setDocumentDirection();
    window.SahteinLang = {
        t: value => activeLanguage === 'ar' ? textFor(value) : value,
        value: (row, field = 'name') => {
            if (!row) return '';
            if (activeLanguage === 'ar') return row[`${field}_ar`] || row[field] || '';
            return row[field] || '';
        },
        isArabic: () => activeLanguage === 'ar',
        localize,
        applyTheme,
        setLanguage,
        getLanguage: () => activeLanguage
    };

    const start = () => {
        mountControls();
        applyTextDirection(document.body);
        localize(document.body);
        loadDictionary();
        const observer = new MutationObserver(records => {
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
