(function () {
    'use strict';
    const ar = () => window.SahteinLang?.isArabic() ?? document.documentElement.lang === 'ar';
    const t = (en, arabic) => window.SahteinLang?.uiCopy?.(en,arabic) ?? (ar()?arabic:en);
    function labelField(id, type, autocomplete) {
        const group = document.createElement('div');
        group.className = 'input-group';
        group.dataset.noTranslate = '';
        const label = document.createElement('label');
        label.htmlFor = id;
        const input = document.createElement('input');
        Object.assign(input, {id, type, autocomplete, className:'input-field'});
        input.dir = 'ltr'; input.maxLength = type === 'password' ? 255 : 40;
        group.append(label, input);
        return {group, label, input};
    }
    function loginField(form) {
        const field = labelField(form.id + '-otp','text','one-time-code');
        field.group.hidden = true;
        const translate = () => field.label.textContent = t('Authenticator or recovery code','رمز التحقق أو رمز الاسترداد');
        translate();
        window.addEventListener('tabkha:language-changed', translate);
        form.insertBefore(field.group, form.querySelector('.auth-form-message'));
        return {
            code: () => field.group.hidden ? undefined : field.input.value.trim(),
            show() { field.group.hidden = false; field.input.required = true; field.input.focus(); },
            visible: () => !field.group.hidden
        };
    }
    window.TabkhaSecurity = {t, loginField};
    const card = document.getElementById('accountSecurity');
    if (!card) return;
    const admin = document.body.classList.contains('admin-api-pending') || location.pathname.includes('admin');
    const api = admin ? window.AdminApi : window.SahteinApi;
    const path = admin ? '/admin/two-factor' : '/user/two-factor';
    const title = card.querySelector('h3'), desc = card.querySelector('p'), action = card.querySelector('button');
    const form = card.querySelector('form'), output = card.querySelector('[role=status]');
    const password = labelField('securityPassword','password','current-password');
    const code = labelField('securityCode','text','one-time-code');
    const key = document.createElement('div'); key.className = 'security-key'; key.hidden = true;
    const instruction = document.createElement('p'); instruction.className = 'text-muted';
    const secret = document.createElement('code'); secret.dir = 'ltr';
    key.append(instruction, secret);
    form.prepend(password.group, key, code.group);
    const submit = form.querySelector('[type=submit]'), cancel = form.querySelector('[type=button]');
    const recovery = card.querySelector('[data-recovery]');
    let state = null, step = 'idle';
    function render() {
        title.textContent = t('Two-factor authentication','التحقق بخطوتين');
        desc.textContent = state?.enabled ? t('Enabled. Sign in with a code from your authenticator app.','مفعّل. استخدمي رمزاً من تطبيق المصادقة عند تسجيل الدخول.') : t('Protect your account with an extra code from an authenticator app.','احمي حسابك برمز إضافي من تطبيق المصادقة.');
        const badge=document.getElementById('profileSecurityStatus');if(badge){badge.hidden=!state;badge.dataset.enabled=String(!!state?.enabled);badge.textContent=state?.enabled?t('Status: enabled','الحالة: مفعّلة'):t('Status: not configured','الحالة: غير مفعّلة');}
        action.textContent = state?.enabled ? t('Turn off','إيقاف التحقق') : t('Set up','تفعيل التحقق');
        password.label.textContent = t('Current password','كلمة المرور الحالية');
        code.label.textContent = t(step === 'disable' ? 'Authenticator or recovery code' : '6-digit verification code',step === 'disable' ? 'رمز التحقق أو الاسترداد' : 'رمز التحقق المكوّن من ٦ أرقام');
        instruction.textContent = t('In Google Authenticator or another authenticator app, choose Enter a setup key, name it Tabkha, select Time based, then copy this key. Enter the code shown in the app.','في تطبيق Google Authenticator أو تطبيق مصادقة آخر، اختاري إدخال مفتاح إعداد، سمّيه طبخة واختاري حسب الوقت. انسخي هذا المفتاح ثم أدخلي الرمز الذي يظهر في التطبيق.');
        submit.textContent = step === 'confirm' ? t('Activate','تفعيل') : step === 'disable' ? t('Turn off','إيقاف') : t('Continue','متابعة');
        cancel.textContent = t('Cancel','إلغاء');
    }
    function clear() {
        step = 'idle'; form.hidden = true; action.hidden = false;
        form.reset(); secret.textContent = ''; key.hidden = true; code.group.hidden = true; code.input.required = false;
        password.group.hidden = false; output.textContent = '';
    }
    function showError(message) { output.textContent = message; window.showToast?.(message,true); }
    async function load() {
        try { state = await api.request(path); action.disabled = false; render(); }
        catch (_) { desc.textContent = t('Account security is unavailable.','إعدادات الأمان غير متاحة حالياً.'); }
    }
    action.addEventListener('click', () => {
        recovery.replaceChildren(); recovery.hidden = true;
        step = state.enabled ? 'disable' : 'start'; form.hidden = false; action.hidden = true;
        code.group.hidden = step !== 'disable'; code.input.required = step === 'disable';
        password.group.hidden = !!state.google_only; password.input.required = !state.google_only;
        render(); (state.google_only ? code.input : password.input).focus();
    });
    cancel.addEventListener('click', clear);
    form.addEventListener('submit', async event => {
        event.preventDefault(); output.textContent = ''; submit.disabled = true;
        try {
            if (step === 'start') {
                const result = await api.request(path+'/start',{method:'POST',body:{password: password.input.value}});
                password.input.value = ''; password.group.hidden = true; password.input.required = false;
                secret.textContent = result.secret; key.hidden = false; code.group.hidden = false; code.input.required = true; code.input.focus(); step = 'confirm'; render();
            } else if (step === 'confirm') {
                const result = await api.request(path+'/confirm',{method:'POST',body:{code:code.input.value.trim()}});
                clear(); state.enabled = true; render();
                const note = document.createElement('p');
                note.textContent = t('Save these one-time recovery codes somewhere private. They are shown only once.','احتفظي برموز الاسترداد هذه في مكان آمن. تظهر مرة واحدة فقط وكل رمز صالح لاستخدام واحد.');
                const list = document.createElement('ul');
                result.recovery_codes.forEach(value => { const li=document.createElement('li'); li.textContent=value; li.dir='ltr'; list.append(li); });
                recovery.replaceChildren(note,list); recovery.hidden=false;
                output.textContent = t('Two-factor authentication enabled.','تم تفعيل التحقق بخطوتين.');
            } else if (step === 'disable') {
                await api.request(path,{method:'DELETE',body:{password:password.input.value,code:code.input.value.trim()}});
                clear(); state.enabled = false; render();
                output.textContent = t('Two-factor authentication disabled.','تم إيقاف التحقق بخطوتين.');
            }
        } catch (_) {
            showError(t('Could not verify your details. Check the password and code, or sign in again.','لم نتمكن من التحقق من البيانات. تأكدي من كلمة المرور والرمز أو سجّلي الدخول من جديد.'));
        } finally { submit.disabled = false; }
    });
    window.addEventListener('tabkha:language-changed', render);
    render(); load();
})();
