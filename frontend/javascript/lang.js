/* English-only site helpers. Kept as SahteinLang because page scripts use its
   small text/value API. Theme switching remains available independently. */
(function () {
    'use strict';
    const THEME_KEY = 'sahtein_theme';
    try { localStorage.removeItem('sahtein_language'); } catch (_) {}
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';

    function applyTheme() {
        let dark = false;
        try { dark = localStorage.getItem(THEME_KEY) === 'dark'; } catch (_) {}
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        const button = document.getElementById('sahteinThemeToggle');
        if (button) {
            button.innerHTML = dark
                ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>'
                : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
            const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
            button.setAttribute('aria-label', label);
            button.title = label;
        }
    }

    document.documentElement.dataset.theme = 'light';
    window.SahteinLang = {
        t: value => value,
        value: (row, field = 'name') => row?.[field] || '',
        isArabic: () => false,
        localize: () => {},
        applyTheme
    };

    function addThemeToggle() {
        let button = document.getElementById('sahteinThemeToggle');
        if (!button) {
            button = document.createElement('button');
            button.type = 'button';
            button.id = 'sahteinThemeToggle';
            button.className = 'sahtein-theme-toggle';
            button.addEventListener('click', function () {
                const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
                try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
                applyTheme();
            });
        }
        const headerActions = document.querySelector('.header-actions');
        const adminActions = document.querySelector('.admin-header-actions');
        const adminHeader = document.querySelector('.admin-header');
        const adminBrand = document.querySelector('.sidebar-logo');
        if (headerActions) headerActions.append(button);
        else if (adminActions) adminActions.append(button);
        else if (adminHeader) adminHeader.append(button);
        else if (adminBrand) adminBrand.append(button);
        else {
            button.classList.add('sahtein-control-floating');
            document.body.append(button);
        }
        applyTheme();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addThemeToggle, { once: true });
    else addThemeToggle();
})();
