(() => {
    'use strict';
    const config = JSON.parse(document.getElementById('tabkha-routes').textContent);
    if (config.sameOriginApi) window.SAHTEIN_API_URL = location.origin + '/api';
    const files = new Map(Object.entries(config.routes));
    const aliases = new Map();
    for (const [route, file] of files) {
        const filename = file.split('/').pop();
        aliases.set('/' + file, route);
        aliases.set('/' + filename, route);
        if (route.startsWith('/admin/')) aliases.set('/admin/' + filename, route);
    }
    aliases.set('/admin', '/admin/dashboard');
    const legacyBase = new URL(config.file, location.origin);
    function match(value) {
        if (typeof value !== 'string' || !value || /^(?:#|\?)/.test(value)) return null;
        try {
            const url = new URL(value, legacyBase);
            if (url.origin !== location.origin || url.username || url.password) return null;
            const path = url.pathname.replace(/\/+$/, '') || '/';
            const route = files.has(path) ? path : aliases.get(path);
            return route ? { route, url: route + url.search + url.hash } : null;
        } catch (_) { return null; }
    }
    function safeReturn(value, area, fallback) {
        const entry = match(value);
        if (!entry) return fallback;
        const { route } = entry;
        if (area === 'admin') return route.startsWith('/admin/') && route !== '/admin/login' ? entry.url : fallback;
        return !route.startsWith('/admin/') && route !== '/login' &&
            (area !== 'planner' || route !== '/planner-setup') ? entry.url : fallback;
    }
    window.TabkhaRoutes = Object.freeze({
        legacyPath: config.file,
        href: value => match(value)?.url ?? value,
        safeReturn,
    });

    // Upgrade existing page links and dynamic cards without changing asset or API URLs.
    const selector = 'a[href], form[action]';
    function update(el) {
        const attr = el.tagName === 'FORM' ? 'action' : 'href';
        const old = el.getAttribute(attr);
        const next = match(old)?.url;
        if (next && next !== old) el.setAttribute(attr, next);
    }
    function scan(root) {
        if (!(root instanceof Element || root instanceof Document)) return;
        if (root.matches?.(selector)) update(root);
        root.querySelectorAll(selector).forEach(update);
    }
    new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'attributes' && record.target.matches(selector)) update(record.target);
            else record.addedNodes.forEach(scan);
        }
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['href', 'action'] });

    document.addEventListener('DOMContentLoaded', () => scan(document), { once: true });
})();
