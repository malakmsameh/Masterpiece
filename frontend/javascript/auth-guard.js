/* =========================================================================
   Sahtein — auth-guard.js
   Loaded on every page (right before </body>).

   What it does:
   1. Any element with data-requires-login="true" → if not logged in,
      redirect to login.html?return=<current page>.
   2. Handles sign-out, exit-admin, and NAVIGATION actions.
   3. Works whether pages are at the site root OR inside /pages/.
   ========================================================================= */

(function () {
    'use strict';

    /* ---------- Where is the site root relative to this page? ---------- */
    /* If we're inside /pages/, links to index.html need "../index.html".  */
    /* If we're at the root, they need "index.html".                      */
    function isInPagesFolder() {
        return /\/pages\//.test((window.TabkhaRoutes?.legacyPath || window.location.pathname));
    }

    function rootPrefix() {
        return isInPagesFolder() ? '../' : '';
    }

    function pagesPrefix() {
        return isInPagesFolder() ? '' : 'pages/';
    }

    /* ---------- Login flag ---------- */
    function isLoggedIn() {
        try {
            return Boolean(localStorage.getItem('sahtein_user_token'));
        } catch (err) {
            return false;
        }
    }

    /* ---------- Current page (for ?return=) ---------- */
    /* Returns just the filename, e.g. "profile.html" or "index.html". */
    function currentPage() {
        const parts = (window.TabkhaRoutes?.legacyPath || window.location.pathname).split('/');
        return parts[parts.length - 1] || 'index.html';
    }

    const pageName = currentPage();
    const href = value => window.TabkhaRoutes?.href(value) ?? value;
    const signIn = (area, target) => href(area === 'admin' ? 'admin-login.html' : pagesPrefix() + 'login.html')
        + '?return=' + encodeURIComponent(href(target));
    const USER_PAGES = new Set(['profile.html', 'favorites.html', 'meal-planner.html', 'planner-setup.html', 'personalizing.html', 'checkout.html', 'healthy-day.html', 'fasting.html', 'community.html', 'ai-recipe.html', 'water.html']);
    if (USER_PAGES.has(pageName) && !isLoggedIn()) {
        window.location.replace(signIn('user', pageName + location.search + location.hash));
        return;
    }
    if (pageName.startsWith('admin-') && pageName !== 'admin-login.html') {
        if (!sessionStorage.getItem('sahtein_admin_token')) {
            window.location.replace(signIn('admin', pageName + location.search + location.hash));
            return;
        }
    }

    /* ---------- Where each navigation action should go ---------- */
    /* User pages are under /pages/, including when navigation starts at /index.html. */
    const pages = pagesPrefix();
    const NAVIGATION = {
        'favorites':    pages + 'favorites.html',
        'profile':      pages + 'profile.html',
        'meal-planner': pages + 'meal-planner.html',
        'healthy-day':  pages + 'healthy-day.html',
        'community':    pages + 'community.html',
        'ai-recipe':    pages + 'ai-recipe.html',
        'admin':        pages + 'admin-dashboard.html'
    };

    /* ---------- Global click handler ---------- */
    document.addEventListener('click', function (event) {
        const el = event.target.closest('[data-action]');
        if (!el) return;

        const action   = el.dataset.action;
        const requires = el.dataset.requiresLogin === 'true';

        /* --- Not logged in + login required → go to login --- */
        if (requires && !isLoggedIn()) {
            event.preventDefault();
            const destination = NAVIGATION[action] || currentPage();
            const returnTo = destination.replace(/^pages\//, '');
            window.location.href = signIn('user', returnTo);
            return;
        }

        /* --- Sign out --- */
        if (action === 'sign-out') {
            event.preventDefault();
            const finish = function () {
                try { window.SahteinApi?.clearSession(); } catch (err) {}
                window.location.href = href(rootPrefix() + 'index.html');
            };
            if (window.SahteinApi?.token()) window.SahteinApi.request('/logout', { method: 'POST' }).finally(finish);
            else finish();
            return;
        }

        /* --- Exit admin (leaves admin workspace, back to home) --- */
        if (action === 'exit-admin') {
            event.preventDefault();
            if (window.AdminApi) {
                window.AdminApi.logout().finally(function () { window.location.href = href('admin-login.html'); });
                return;
            }
            window.location.href = href(rootPrefix() + 'index.html');
            return;
        }

        /* --- Navigation actions --- */
        if (NAVIGATION[action]) {
            event.preventDefault();
            window.location.href = href(NAVIGATION[action]);
        }
    });
})();
