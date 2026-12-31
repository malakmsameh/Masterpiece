(function () {
    'use strict';
    window.SAHTEIN_PROFILE_API = true;
    const api = window.SahteinApi;
    const $ = id => document.getElementById(id);
    const say = (message, error) => window.showToast?.(message, error);
    const text = (en, ar) => window.SahteinLang?.uiCopy?.(en,ar) ?? (window.SahteinLang?.isArabic()?ar:en);
    const words={personal:['Personal details','البيانات الشخصية'],stats:['Quick stats','ملخص أهدافك'],calories:['Calorie goal','هدف السعرات'],weight:['Current weight','الوزن الحالي'],water:['Water goal','هدف المياه'],avatar:['Your avatar','صورتك الرمزية'],avatarHint:['Your initials identify your account.','الحروف الأولى من اسمك تميز حسابك.'],timeZone:['Time zone (device)','المنطقة الزمنية (الجهاز)'],preferences:['Preferences & physical targets','التفضيلات والأهداف الصحية'],diet:['Dietary preferences','التفضيلات الغذائية'],allergies:['Allergies','الحساسيات'],collections:['Quick access & collections','وصول سريع ومجموعاتك'],collectionHint:['Jump straight to your active lists.','انتقل مباشرة إلى قوائمك وأدواتك.']};
    let lastProfile=null,lastUser=null,lastCounts=null,preferenceData=null,lookupReady=false;
    const localizeSummary=()=>{document.querySelectorAll('[data-profile-copy]').forEach(n=>{n.dataset.noTranslate='';n.textContent=text(...words[n.dataset.profileCopy]);});if($('profileTimeZone'))$('profileTimeZone').value=Intl.DateTimeFormat().resolvedOptions().timeZone||'—';};
    const format=(value,en,ar)=>value==null||value===''||!Number.isFinite(Number(value))?text('Not set','غير محدد'):new Intl.NumberFormat(window.SahteinLang?.isArabic()?'ar-JO':'en',{maximumFractionDigits:1}).format(Number(value))+' '+text(en,ar);
    localizeSummary();
    const goalCaption = () => $('prefDiet').selectedOptions[0]?.textContent;
    function setOptions(id, items, selectedIds) {
        const selected = new Set(selectedIds.map(String));
        const options = items.map(item => new Option(window.SahteinLang?.value(item) || item.name, item.id, false, selected.has(String(item.id))));
        $(id).replaceChildren(...options);
    }

    function setIdentity(user) {
        lastUser=user;const joined=$('profileMemberSince');if(joined&&user.created_at){const date=new Date(user.created_at);if(!Number.isNaN(+date))joined.textContent=text('Member since','عضو منذ')+' '+new Intl.DateTimeFormat(window.SahteinLang?.isArabic()?'ar-JO':'en',{month:'short',year:'numeric'}).format(date);}
        const parts = String(user.name || '').trim().split(/\s+/);
        const first = parts.shift() || '';
        const last = parts.join(' ');
        if ($('profFirstName')) $('profFirstName').value = first;
        if ($('profLastName')) $('profLastName').value = last;
        if ($('profEmail')) $('profEmail').value = user.email || '';
        if ($('profPhone')) $('profPhone').value = user.phone || '';
        if ($('profArabicStyle')) $('profArabicStyle').value=user.arabic_style||'formal';
        if ($('profileName')) $('profileName').textContent = user.name || 'Your profile';
        const initials = [first, last].filter(Boolean).map(name => name[0]).join('').toUpperCase() || '?';
        ['avatarPreview','profileAvatar'].forEach(id => { if ($(id)) $(id).textContent = initials; });
        try { const {id,name,email,phone,profile_photo,gender,arabic_style}=user;localStorage.setItem('sahtein_user',JSON.stringify({id,name,email,phone,profile_photo,gender,arabic_style})); } catch (_) {}
    }

    $('profArabicStyle')?.addEventListener('change',async event=>{
        const select=event.target;const prior=api.user()?.arabic_style||'formal';select.disabled=true;
        try{const {user}=await api.request('/user',{method:'PATCH',body:{arabic_style:select.value}});
            setIdentity(user);window.SahteinLang?.rememberArabicStyle?.(user.arabic_style,user.gender);
            say(text('Your writing style was saved.','تم حفظ أسلوب اللغة.'));
        }catch(error){select.value=prior;say(error.message,true);}finally{select.disabled=false;}
    });
    function setProfile(profile,paintFields=true) {
        lastProfile=profile||{};profile=lastProfile;
        $('profileMetricCalories').textContent=format(profile.daily_calorie_target,'kcal','سعرة');$('profileMetricWeight').textContent=format(profile.current_weight,'kg','كغ');$('profileMetricWater').textContent=format(profile.daily_water_target,'ml','مل');$('profileMetricTarget').textContent=profile.target_weight!=null?text('Target: ','الهدف: ')+format(profile.target_weight,'kg','كغ'):'';
        if ($('prefCaloriesView')) $('prefCaloriesView').textContent = format(profile.daily_calorie_target,'kcal','سعرة');
        const activity={sedentary:['Mostly seated','قليل الحركة'],light:['Lightly active','نشاط خفيف'],moderate:['Moderately active','نشاط متوسط'],active:['Active','نشاط مرتفع'],extreme:['Very active','نشاط مكثف']}[profile.activity_level];
        if ($('prefCuisineView')){$('prefCuisineView').dataset.noTranslate='';$('prefCuisineView').textContent=activity?text(...activity):text('Not set','غير محدد');}
        if ($('prefMeasurementView')) $('prefMeasurementView').textContent = format(profile.height_cm,'cm','سم');
        if ($('prefServingsView')) $('prefServingsView').textContent = format(profile.current_weight,'kg','كغ');
        if ($('prefFastingView')) $('prefFastingView').textContent = format(profile.target_weight,'kg','كغ');
        if ($('prefWaterView')) $('prefWaterView').textContent = format(profile.daily_water_target,'ml','مل');
        if(paintFields){
        if ($('prefCalories')) $('prefCalories').value = profile.daily_calorie_target || '';
        if ($('prefCuisine')) $('prefCuisine').value = profile.activity_level || '';
        if ($('prefDiet')) $('prefDiet').value = profile.fitness_goal || '';
        }
        $('prefDietView').dataset.goal = profile.fitness_goal || '';
        $('prefDietView').textContent = profile.fitness_goal ? ($('prefDiet').querySelector('option[value="'+profile.fitness_goal+'"]')?.textContent||goalCaption()) : text('Not set', 'غير محدد');
        if(paintFields){
        if ($('prefMeasurement')) $('prefMeasurement').value = profile.height_cm || '';
        if ($('prefServings')) $('prefServings').value = profile.current_weight || '';
        if ($('prefFasting')) $('prefFasting').value = profile.target_weight || '';
        if ($('prefWaterTarget')) $('prefWaterTarget').value = profile.daily_water_target || '';
        }
    }

    function renderSavedCount(payload) {
        const count = document.querySelector('.profile-stats');
        if (!count) return;
        lastCounts=payload;
        const nf=new Intl.NumberFormat(window.SahteinLang?.isArabic()?'ar-JO':'en');
        count.innerHTML=`<div><i class="fa-regular fa-heart" aria-hidden="true"></i><strong>${payload.total==null?'—':nf.format(payload.total)}</strong><span>${text('saved recipes','وصفات محفوظة')}</span></div><div><i class="fa-regular fa-calendar" aria-hidden="true"></i><strong>${payload.plans==null?'—':nf.format(payload.plans)}</strong><span>${text('meal plans','خطط وجبات')}</span></div>`;
        count.dataset.noTranslate='';
    }

    async function load() {
        // Login already stores the user's basic identity. Paint it immediately so
        // the profile does not look stuck while secondary endpoints are loading.
        const cachedUser = api?.user?.();
        if (cachedUser) setIdentity(cachedUser);

        try {
            const result = await api.request('/user');
            setIdentity(result.user);
            setProfile(result.user.profile);
        } catch (error) {
            // Keep a cached identity visible if the API is temporarily unavailable.
            if (!cachedUser) say(`Your account data could not be loaded. Please sign in again. ${error.message}`, true);
            return;
        }

        // These are supplementary sections. A slow/failing count or lookup must
        // not hold back the user's name, profile details, or the other sections.
        const [favoritesResult, plansResult, dislikesResult, lookupsResult, preferencesResult] = await Promise.allSettled([
            api.request('/user/favorites?page=1'),
            api.request('/user/meal-plans?page=1'),
            api.request('/user/disliked-ingredients'),
            api.request('/lookups?groups=ingredients,allergies,dietary_preferences'),
            api.request('/user/preferences')
        ]);
        const value = result => result.status === 'fulfilled' ? result.value : {};
        const favorites = value(favoritesResult);
        const plans = value(plansResult);
        const dislikes = value(dislikesResult);
        const lookups = value(lookupsResult);
        const preferences = value(preferencesResult);
        renderSavedCount({total:favorites.total,plans:plans.total});
        preferenceData=preferencesResult.status==='fulfilled'?preferences:null;lookupReady=lookupsResult.status==='fulfilled'&&dislikesResult.status==='fulfilled'&&preferencesResult.status==='fulfilled';
        function displayPrefs(id,rows){$(id).textContent=rows?.length?rows.map(r=>r.name).join(' · '):text('None selected','لا يوجد اختيار');}
        if(preferenceData){displayPrefs('profileDietView',preferences.dietary_preferences);displayPrefs('profileAllergyView',preferences.allergies);}
        ['dislikedIngredients','userAllergies','userDietaryPreferences'].forEach(id=>$(id).disabled=!lookupReady);
        setOptions('dislikedIngredients', lookups.ingredients || [], (dislikes.ingredients || []).map(item => item.id));
        setOptions('userAllergies', lookups.allergies || [], (preferences.allergies || []).map(item => item.id));
        setOptions('userDietaryPreferences', lookups.dietary_preferences || [], (preferences.dietary_preferences || []).map(item => item.id));
    }
    window.addEventListener('tabkha:language-ready',()=>{localizeSummary();if(lastProfile)setProfile(lastProfile,false);if(lastCounts)renderSavedCount(lastCounts);});
    window.addEventListener('tabkha:language-changed', async event => {
        const language = event.detail.language;
        try {
            const lookups = await api.request('/lookups?groups=ingredients,allergies,dietary_preferences');
            if (window.SahteinLang.getLanguage() !== language) return;
            for (const [id, key] of [['dislikedIngredients', 'ingredients'], ['userAllergies', 'allergies'], ['userDietaryPreferences', 'dietary_preferences']]) {
                setOptions(id, lookups[key], [...$(id).selectedOptions].map(option => option.value));
            }
            for(const [select,display] of [['userAllergies','profileAllergyView'],['userDietaryPreferences','profileDietView']]){$(display).textContent=[...$(select).selectedOptions].map(o=>o.textContent).join(' · ')||text('None selected','لا يوجد اختيار');
            }
        } catch (_) {
            // Keep currently selected values if localized lookup data cannot be loaded.
        }
    });

    $('saveProfileBtn')?.addEventListener('click', async () => {
        const first = $('profFirstName').value.trim();
        const last = $('profLastName').value.trim();
        const button = $('saveProfileBtn');
        if (!first || !$('profEmail').value.trim()) { say('First name and email are required.', true); return; }
        button.disabled = true;
        try {
            const result = await api.request('/user', { method: 'PATCH', body: {
                name: [first, last].filter(Boolean).join(' '),
                email: $('profEmail').value.trim(),
                phone: $('profPhone').value.trim() || null
            }});
            setIdentity(result.user);
            say('Profile saved to your account.');
        } catch (error) { say(error.message, true); }
        finally { button.disabled = false; }
    });

    const preferencesModal = $('preferencesModal');
    let activeModal = null;
    let modalReturnFocus = null;
    const openModal = modal => {
        if (!modal) return;
        modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        activeModal = modal;
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        const heading = modal.querySelector('h1, h2, h3, h4');
        if (heading?.id) modal.setAttribute('aria-labelledby', heading.id);
        modal.classList.add('active');
        document.body.classList.add('modal-open');
        const firstField = modal.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])');
        firstField?.focus();
    };
    const closeModal = modal => {
        if (!modal) return;
        modal.classList.remove('active');
        if (activeModal === modal) {
            activeModal = null;
            document.body.classList.toggle('modal-open', Boolean(document.querySelector('.modal-overlay.active,.tax-modal.open')));
            if (modalReturnFocus?.isConnected) modalReturnFocus.focus();
            modalReturnFocus = null;
        }
    };
    document.addEventListener('keydown', event => {
        if (!activeModal) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            closeModal(activeModal);
            return;
        }
        if (event.key !== 'Tab') return;
        const focusable = [...activeModal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
            .filter(element => element.getClientRects().length > 0);
        if (!focusable.length) { event.preventDefault(); activeModal.focus(); return; }
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }, true);
    [preferencesModal, $('changePasswordModal')].forEach(modal => modal?.addEventListener('click', event => {
        if (event.target === modal) closeModal(modal);
    }));
    document.querySelectorAll('[data-action="edit-preferences"]').forEach(button => button.addEventListener('click', event => {
        event.preventDefault();
        openModal(preferencesModal);
    }));
    $('cancelPrefsBtn')?.addEventListener('click', () => closeModal(preferencesModal));
    $('savePrefsBtn')?.addEventListener('click', async () => {
        const button = $('savePrefsBtn');
        const status = $('profileGoalSaveStatus');
        const fields = {
            height_cm: 'prefMeasurement', current_weight: 'prefServings', target_weight: 'prefFasting',
            activity_level: 'prefCuisine', fitness_goal: 'prefDiet',
            daily_calorie_target: 'prefCalories', daily_water_target: 'prefWaterTarget'
        };
        const values = {};
        status.textContent = '';
        for (const [key, id] of Object.entries(fields)) {
            const input = $(id);
            if (!input.reportValidity()) return;
            values[key] = input.value === '' ? null : input.type === 'number' ? input.valueAsNumber : input.value;
        }
        button.disabled = true;
        try {
            const result = await api.request('/user', { method: 'PATCH', body: values });
            setProfile(result.user.profile);
            if(lookupReady){
                const ids=id=>[...$(id).selectedOptions].map(o=>Number(o.value));
                const same=(a,b)=>[...a].sort((x,y)=>x-y).join(',')===[...b].sort((x,y)=>x-y).join(',');
                const update={};if(!same(ids('userAllergies'),(preferenceData.allergies||[]).map(a=>a.id)))update.allergies=ids('userAllergies').map(id=>({id}));if(!same(ids('userDietaryPreferences'),(preferenceData.dietary_preferences||[]).map(a=>a.id)))update.dietary_preference_ids=ids('userDietaryPreferences');
                if(Object.keys(update).length){preferenceData=await api.request('/user/preferences',{method:'PUT',body:update});}
                await api.request('/user/disliked-ingredients',{method:'PUT',body:{ingredient_ids:ids('dislikedIngredients')}});
                for(const [key,id] of [['allergies','profileAllergyView'],['dietary_preferences','profileDietView']])$(id).textContent=(preferenceData[key]||[]).map(a=>a.name).join(' · ')||text('None selected','لا يوجد اختيار');
            }
            closeModal(preferencesModal);
            say('Your profile goals were saved.');
        } catch (error) {
            const invalid = fields[Object.keys(error.errors || {})[0]];
            status.textContent = error.status === 422
                ? text('Check the highlighted preference and try again.', 'تأكّدي من القيمة المحددة وحاولي مرة ثانية.')
                : text('Could not save your preferences. Try again.', 'تعذّر حفظ تفضيلاتك. حاولي مرة ثانية.');
            if (invalid) $(invalid).focus();
        }
        finally { button.disabled = false; }
    });

    const passwordModal = $('changePasswordModal');
    $('changePasswordBtn')?.addEventListener('click', () => openModal(passwordModal));
    $('cancelPassBtn')?.addEventListener('click', () => closeModal(passwordModal));
    $('savePassBtn')?.addEventListener('click', async () => {
        const current = $('currentPass').value;
        const password = $('newPass').value;
        const confirmation = $('confirmPass').value;
        if (!current || password.length < 8 || password !== confirmation) { say('Enter your current password and a matching new password of at least 8 characters.', true); return; }
        const button = $('savePassBtn');
        button.disabled = true;
        try {
            const result = await api.request('/user/password', { method: 'PUT', body: {
                current_password: current, password, password_confirmation: confirmation
            }});
            $('currentPass').value = $('newPass').value = $('confirmPass').value = '';
            closeModal(passwordModal);
            say(result.message);
        } catch (error) { say(error.message, true); }
        finally { button.disabled = false; }
    });

    // Hide controls whose data is not stored in the current schema.
    $('avatarInput')?.closest('.avatar-column')?.querySelector('label[for="avatarInput"]')?.remove();
    load();
})();
