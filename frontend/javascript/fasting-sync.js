/* The signed-in Laravel session is the source of truth on both pages. */
(function () {
    'use strict';
    const signalKey = 'tabkha:fasting-changed';
    let sequence = 0;

    window.TabkhaFasting = Object.freeze({
        status() {
            return window.SahteinApi.request('/user/fasting/schedule', { cache: 'no-store' });
        },
        timestamp(value) {
            const ms = typeof value === 'string' ? Date.parse(value) : NaN;
            return Number.isFinite(ms) ? ms : null;
        },
        changed() {
            // Invalidate other tabs without writing any session or user data to storage.
            try { localStorage.setItem(signalKey, Date.now() + ':' + (++sequence)); } catch (_) {}
        },
        watch(onRefresh, { checkWhenVisible = true } = {}) {
            window.addEventListener('storage', event => {
                if (event.key === signalKey || event.key === 'sahtein_user_token' || event.key === null) onRefresh();
            });
            window.addEventListener('pageshow', event => { if (event.persisted) onRefresh(); });
            if (checkWhenVisible) {
                document.addEventListener('visibilitychange', () => { if (!document.hidden) onRefresh(); });
            }
        }
    });
})();
