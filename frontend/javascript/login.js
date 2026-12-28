/* =========================================================================
   Sahtein — login.js
   Only loaded on login.html.
   - Tab switching between Sign in / Sign up.
   - Preference chip toggle.
   - Live password validation (8+ chars, 1 number, 1 special, match).
   - On submit: authenticate against Laravel with a Sanctum bearer token.
   - Works whether pages live at the site root or inside /pages/.
   ========================================================================= */

(function () {
    'use strict';

    /* ---------- Helpers ---------- */
    const $ = function (id) { return document.getElementById(id); };

    function isInPagesFolder() {
        return /\/pages\//.test((window.TabkhaRoutes?.legacyPath || window.location.pathname));
    }

    function rootPrefix() {
        return isInPagesFolder() ? '../' : '';
    }

    function saveUserProfile(data) {
        try {
            localStorage.setItem('sahtein_user', JSON.stringify(data));
        } catch (err) {}
    }

    function loadUserProfile() {
        try {
            return JSON.parse(localStorage.getItem('sahtein_user')) || null;
        } catch (err) {
            return null;
        }
    }

    function toast(msg, isError) {
        if (window.showToast) window.showToast(msg, isError);
        else {
            const fallback = document.createElement('div');
            fallback.className = 'sahtein-toast show' + (isError ? ' error' : '');
            fallback.setAttribute('role', isError ? 'alert' : 'status');
            fallback.textContent = msg;
            document.body.appendChild(fallback);
            setTimeout(() => fallback.remove(), isError ? 6500 : 4500);
        }
    }

    /* ---------- Tab switching ---------- */
    const tabs       = document.querySelectorAll('.auth-tab');
    const signinForm = $('signinForm');
    const signupForm = $('signupForm');

    function showForm(name, focus = false) {
        tabs.forEach(function (tab) {
            const active = tab.dataset.tab === name;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-pressed', String(active));
        });
        [signinForm, signupForm].forEach(form => {
            if (!form) return;
            const active = form.id === `${name}Form`;
            form.hidden = !active;
            form.classList.toggle('active', active);
            if (active && focus) form.querySelector('input')?.focus();
        });
    }

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            showForm(tab.dataset.tab);
        });
    });

    document.querySelectorAll('[data-switch]').forEach(function (link) {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            showForm(link.dataset.switch, true);
        });
    });
    if (new URLSearchParams(window.location.search).get('mode') === 'register') showForm('signup');

    /* ---------- Preference chips ---------- */
    document.querySelectorAll('.pref-chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
            chip.classList.toggle('selected');
            if (chip.style.background) {
                chip.style.background  = '';
                chip.style.color       = '';
                chip.style.borderColor = '';
            } else {
                chip.style.background  = 'var(--accent-green)';
                chip.style.color       = '#fff';
                chip.style.borderColor = 'var(--accent-green)';
            }
        });
    });

    /* ---------- Read ?return= safely ---------- */
    /* Accepts: "profile.html", "recipe-detail.html?id=5",
       "../index.html", "pages/profile.html". Rejects protocols,
       absolute URLs, and anything with "://" to prevent open redirects. */
    function getReturnTarget() {
        const params = new URLSearchParams(window.location.search);
        const target = (params.get('return') || '').trim();
        if (window.TabkhaRoutes) return window.TabkhaRoutes.safeReturn(target, 'user', '/');

        if (!target) return rootPrefix() + 'index.html';
        if (/:\/\//.test(target)) return rootPrefix() + 'index.html';
        if (/^javascript:/i.test(target)) return rootPrefix() + 'index.html';
        if (/^\/\//.test(target)) return rootPrefix() + 'index.html';

        // must end in .html (optionally followed by query/hash)
        if (!/\.html([?#].*)?$/i.test(target)) {
            return rootPrefix() + 'index.html';
        }
        return target;
    }

    /* ---------- Live password validation ---------- */
    const pwInput   = $('signup-password');
    const pwConfirm = $('signup-confirm');
    const checklist = $('pwChecklist');
    const matchEl   = $('pwMatch');

    const RULES = {
        length:  function (v) { return v.length >= 8; },
        number:  function (v) { return /\d/.test(v); },
        special: function (v) { return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(v); }
    };

    function validatePassword() {
        if (!pwInput) return { allOk: false, matches: false };
        const v = pwInput.value;

        let allOk = true;
        if (checklist) {
            checklist.querySelectorAll('li').forEach(function (li) {
                const rule = li.dataset.rule;
                const ok = RULES[rule] ? RULES[rule](v) : false;
                li.classList.toggle('ok', ok);
                if (!ok) allOk = false;
            });
        }

        let matches = false;
        if (pwConfirm) {
            matches = v.length > 0 && v === pwConfirm.value;
        }
        if (matchEl) {
            matchEl.classList.toggle('ok', matches);
        }

        // Highlight inputs
        if (pwInput) {
            pwInput.classList.toggle('pw-valid', allOk && v.length > 0);
            pwInput.classList.toggle('pw-invalid', v.length > 0 && !allOk);
        }
        if (pwConfirm) {
            pwConfirm.classList.toggle('pw-valid', matches);
            pwConfirm.classList.toggle('pw-invalid', pwConfirm.value.length > 0 && !matches);
        }

        return { allOk: allOk && v.length > 0, matches: matches };
    }

    if (pwInput)   pwInput.addEventListener('input', validatePassword);
    if (pwConfirm) pwConfirm.addEventListener('input', validatePassword);

    function setError(form, message) {
        const output = form.querySelector('.auth-form-message');
        if (output) output.textContent = window.SahteinLang?.t(message) || message;
        else if (message) toast(message, true);
    }

    function setPending(form, pending) {
        const button = form.querySelector('[type="submit"]');
        if (button) {
            button.disabled = pending;
            button.classList.toggle('form-busy', pending);
        }
        form.setAttribute('aria-busy', String(pending));
    }

    /* ---------- Sign in submit ---------- */
    if (signinForm) {
        signinForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            setError(signinForm, '');
            setPending(signinForm, true);
            try {
                const result = await window.SahteinApi.request('/login', { method: 'POST', body: {
                    email: $('signin-email').value.trim(), password: $('signin-password').value
                }});
                window.SahteinApi.saveSession(result);
                window.location.href = getReturnTarget();
            } catch (error) {
                setPending(signinForm, false);
                setError(signinForm, error.message);
            }
        });
    }

    /* ---------- Sign up submit ---------- */
    if (signupForm) {
        signupForm.addEventListener('submit', async function (e) {
            e.preventDefault();
            setError(signupForm, '');

            const firstName = ($('signup-firstname') && $('signup-firstname').value.trim()) || '';
            const lastName  = ($('signup-lastname')  && $('signup-lastname').value.trim())  || '';
            const email     = ($('signup-email')     && $('signup-email').value.trim())     || '';

            if (!firstName || !lastName || !email) {
                setError(signupForm, 'Please fill in all fields.');
                return;
            }

            const check = validatePassword();

            if (!check.allOk) {
                setError(signupForm, 'Password does not meet the requirements.');
                pwInput.focus();
                return;
            }
            if (!check.matches) {
                setError(signupForm, "Passwords don't match.");
                pwConfirm.focus();
                return;
            }

            setPending(signupForm, true);
            try {
                const result = await window.SahteinApi.request('/register', { method: 'POST', body: {
                    name: `${firstName} ${lastName}`.trim(),
                    email,
                    password: pwInput.value,
                    password_confirmation: pwConfirm.value
                }});
                window.SahteinApi.saveSession(result);
                window.location.href = 'planner-setup.html?return=' + encodeURIComponent(getReturnTarget());
            } catch (error) {
                setPending(signupForm, false);
                setError(signupForm, error.message);
            }
        });
    }
})();
