(function () {
    'use strict';
    if (!window.SahteinLang && !document.querySelector('script[data-sahtein-lang]')) {
        const languageScript = document.createElement('script');
        languageScript.src = '../javascript/lang.js';
        languageScript.dataset.sahteinLang = 'true';
        document.head.appendChild(languageScript);
    }
    const transport = window.SahteinApi;
    const tokenKey = 'sahtein_admin_token';
    function token() { return sessionStorage.getItem(tokenKey); }
    async function request(path, options = {}) {
        const locale = window.SahteinLang?.getLanguage?.() || 'ar';
        if (/^\/admin\/(?!login(?:\?|$))/.test(path) && !/[?&]locale=/.test(path)) path += `${path.includes('?') ? '&' : '?'}locale=${encodeURIComponent(locale)}`;
        try {
            return await transport.request.call({base:transport.base, token}, path, options);
        } catch (error) {
            if (error.status === 401) {
                sessionStorage.removeItem(tokenKey);
                sessionStorage.removeItem('sahtein_admin_user');
                if (!path.includes('/admin/login')) location.replace(window.TabkhaRoutes?.href('admin-login.html') ?? 'admin-login.html');
            }
            throw error;
        }
    }
    window.AdminApi = {
        token,
        request,
        get: path => request(path),
        post: (path, body) => request(path, { method: 'POST', body }),
        put: (path, body) => request(path, { method: 'PUT', body }),
        patch: (path, body) => request(path, { method: 'PATCH', body }),
        delete: path => request(path, { method: 'DELETE' }),
        async login(email, password, code) {
            const data = await request('/admin/login', { method: 'POST', body: { email, password, code } });
            if (data.requires_two_factor) return data;
            const accessToken = data.access_token || data.token;
            if (!accessToken) throw new Error('Login succeeded but the API did not return a token.');
            sessionStorage.setItem(tokenKey, accessToken);
            sessionStorage.setItem('sahtein_admin_user', JSON.stringify(data.admin || data.user || {}));
            return data;
        },
        async logout() {
            try { if (token()) await request('/admin/logout', { method: 'POST' }); }
            finally { sessionStorage.removeItem(tokenKey); sessionStorage.removeItem('sahtein_admin_user'); }
        },
        async requireAdmin() {
                if (!token()) {
                const login = window.TabkhaRoutes?.href('admin-login.html') ?? 'admin-login.html';
                const target = window.TabkhaRoutes ? location.pathname + location.search + location.hash : location.pathname.split('/').pop();
                location.replace(login + '?return=' + encodeURIComponent(target));
                return null;
            }
            try { return await request('/admin/me'); }
            catch (error) { if (error.status === 401) return null; throw error; }
        }
    };
})();
