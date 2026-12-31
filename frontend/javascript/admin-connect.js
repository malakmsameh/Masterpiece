(function () {
    'use strict';
    const pagePath = window.TabkhaRoutes?.legacyPath || location.pathname;
    const api = window.AdminApi;
    if (!api || !/^admin-(?!login)/.test(pagePath.split('/').pop())) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const localValue = (row, field='name') => window.SahteinLang?.value(row, field) ?? '';
    const notify = (message, isError = false) => window.showToast ? window.showToast(message, isError) : console.error(message);
    const t = value => window.SahteinLang?.t?.(value) || value;
    const reviewText = (en, ar, locale = window.SahteinLang?.getLanguage?.()) => locale === 'ar' ? ar : en;
    const nutrientLabels = {
        calories: ['Calories', 'السعرات الحرارية', 'kcal', 'سعرة'],
        protein: ['Protein', 'البروتين', 'g', 'غ'],
        carbs: ['Carbohydrates', 'الكربوهيدرات', 'g', 'غ'],
        fat: ['Fat', 'الدهون', 'g', 'غ'],
        fiber: ['Fiber', 'الألياف', 'g', 'غ'],
    };
    function reviewNumber(value, locale, unit = '') {
        if (value == null || value === '') return reviewText('Unavailable', 'غير متاحة', locale);
        return new Intl.NumberFormat(locale, {maximumFractionDigits: 2}).format(Number(value)) + (unit ? ' ' + unit : '');
    }
    function nutritionFacts(values, locale) {
        return `<dl class="review-facts">${Object.entries(nutrientLabels).map(([key, [en, ar, unit, unitAr]]) =>
            `<div><dt>${reviewText(en, ar, locale)}</dt><dd>${reviewNumber(values[key], locale, reviewText(unit, unitAr, locale))}</dd></div>`).join('')}</dl>`;
    }
    function showValidation(form, status, failure, fieldFor) {
        const unmatched = [];
        let firstField;
        for (const [name, messages] of Object.entries(failure.errors || {})) {
            const input = fieldFor(name);
            if (!input) { unmatched.push(...messages); continue; }
            const hint = document.createElement('span');
            hint.className = 'review-field-error';
            hint.id = `review-field-error-${form.querySelectorAll('.review-field-error').length}`;
            hint.textContent = messages.join(' ');
            input.after(hint);
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-errormessage', hint.id);
            firstField ??= input;
        }
        status.textContent = failure.status === 403
            ? reviewText('You do not have permission for this action.', 'ما عندك صلاحية لهالإجراء.')
            : unmatched.join(' ') || (firstField ? reviewText('Check the highlighted fields.', 'راجعي الحقول المحددة.') : failure.message);
        firstField?.focus();
    }
    function clearValidation(form, status) {
        status.textContent = '';
        form.querySelectorAll('.review-field-error').forEach(hint => hint.remove());
        form.querySelectorAll('[aria-errormessage^="review-field-error-"]').forEach(input => {
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-errormessage');
        });
    }
    function ingredientSource(item, saved = false) {
        const locale = window.SahteinLang?.getLanguage?.() || 'ar';
        const reference = item.nutrition_reference;
        const description = reference?.food_description || '';
        const stateLabels = {
            raw: ['Raw', 'نيّ'], dry: ['Dry', 'جاف'], cooked: ['Cooked', 'مطبوخ'],
            boiled: ['Boiled', 'مسلوق'], roasted: ['Roasted', 'محمّص'],
            canned: ['Canned', 'معلّب'], dried: ['Dried', 'مجفّف'],
        };
        const states = [...new Set(description.toLowerCase().match(/\b(raw|dry|cooked|boiled|roasted|canned|dried)\b/g) || [])];
        const state = reference?.state || states.map(key => reviewText(...stateLabels[key], locale)).join(' · ');
        const sourceUrl = /^https?:\/\//i.test(reference?.source_url || '') ? reference.source_url : '';
        return `<h3>${reviewText('Nutrition source', 'مصدر القيم الغذائية')}</h3>
            ${saved ? `<p role="status">${reviewText('Ingredient saved.', 'انحفظ المكوّن.')}</p>` : ''}
            ${reference ? `<p><strong dir="auto">${esc(description || reference.source)}</strong></p>
                <p class="review-source-meta">${description && reference.source ? `<bdi>${esc(reference.source)}</bdi>` : ''}
                ${state ? `<bdi>${esc(state)}</bdi>` : ''}</p>
                ${sourceUrl ? `<a href="${esc(sourceUrl)}" target="_blank" rel="noopener noreferrer">${reviewText('Open nutrition reference', 'افتحي المرجع الغذائي')}</a>` : ''}`
                : `<p>${reviewText('No nutrition reference is linked to these values.', 'القيم الحالية بدون مرجع غذائي مرتبط.')}</p>`}
            <h4>${reviewText('Values per 100 g', 'القيم لكل 100 غرام')}</h4>
            ${nutritionFacts({calories:item.calories_per_100g, protein:item.protein_per_100g, carbs:item.carbohydrates_per_100g,
                fat:item.fat_per_100g, fiber:item.fiber_per_100g}, locale)}`;
    }
    function syncAdminLabels(){
        const search=document.getElementById('recipeSearch');if(search)search.placeholder=t('Search recipes by name...');
        const searchAllLabel=document.querySelector('.recipe-search-all-label');if(searchAllLabel){const input=searchAllLabel.querySelector('input');searchAllLabel.replaceChildren(input,document.createTextNode(` ${t('Search titles in both languages')}`));}
        document.getElementById('filterTranslationLocale')?.setAttribute('aria-label',t('Translation language'));
        document.getElementById('filterTranslationStatus')?.setAttribute('aria-label',t('Translation status'));
        const taxSearch=document.getElementById('taxSearch');if(taxSearch)taxSearch.placeholder=t('Search tags or allergies');
        for (const [id, en, ar] of [
            ['taxSearchLabel','Search by name','البحث بالاسم'],
            ['taxStatusLabel','Status','الحالة'],
            ['taxResetBtn','Clear filters','مسح الفلاتر'],
        ]) {
            const field = document.getElementById(id);
            if (field) { field.dataset.noTranslate = ''; field.textContent = reviewText(en, ar); }
        }
        const taxTable=document.querySelector('.tax-main .table-container');if(taxTable)taxTable.setAttribute('aria-label',t('Tags and allergies table'));
    }
    syncAdminLabels();
    window.addEventListener('tabkha:language-changed',()=>{
        syncAdminLabels();
        recipeLookups=null;recipeLookupLocale=null;document.querySelectorAll('[data-api-ready]').forEach(el=>delete el.dataset.apiReady);
        if(pagePath.endsWith('/admin-recipes.html')) recipes().catch(()=>{});
        if(pagePath.endsWith('/admin-tags-allergies.html')) taxonomies().catch(()=>{});
        if(pagePath.endsWith('/admin-categories.html')) categories().catch(()=>{});
        if(pagePath.endsWith('/admin-ingredients.html')) ingredients().catch(()=>{});
        if(pagePath.endsWith('/admin-recipe-detail.html')) recipeDetail().catch(()=>{});
        if(pagePath.endsWith('/admin-user-detail.html')) userDetail().catch(()=>{});
    });
    window.addEventListener('tabkha:language-ready',()=>{
        syncAdminLabels();
        if(pagePath.endsWith('/admin-recipes.html'))recipes().catch(()=>{});
        if(pagePath.endsWith('/admin-tags-allergies.html'))taxonomies().catch(()=>{});
    });
    const translationStatus = status => ({
        approved: ['Approved', 'status-active'],
        pending_review: ['Pending review', 'status-pending'],
        needs_review: ['Needs review', 'status-needs-review'],
        rejected: ['Rejected', 'status-rejected'],
        draft: ['Draft', 'status-draft'],
        missing: ['Missing translation', 'status-missing']
    }[status] || ['Missing translation', 'status-missing']);
    const translationBadge = status => {
        const [label, className] = translationStatus(status || 'missing');
        return `<span class="status-badge ${className}">${esc(t(label))}</span>`;
    };
    const recipeStatusBadge = status => {
        const label = status === 'published' ? 'Published' : 'Draft';
        return `<span class="status-badge ${status === 'published' ? 'status-active' : 'status-draft'}">${esc(t(label))}</span>`;
    };
    const managedModals = new Set();
    function activeModals(){return [...document.querySelectorAll('.modal-overlay.active,.tax-modal.open')];}
    function pinDialogActions(dialog) {
        const actions = dialog.querySelector(':scope > .modal-actions, :scope > .tax-actions, :scope > .ai-prompt-actions');
        if (!actions) return;
        let body = dialog.querySelector(':scope > .admin-dialog-body');
        if (!body) {
            body = document.createElement('div');
            body.className = 'admin-dialog-body';
            dialog.prepend(body);
            dialog.classList.add('admin-dialog-pinned');
        }
        for (const child of [...dialog.children]) {
            if (child !== body && child !== actions) body.append(child);
        }
    }
    function syncModalScrollLock(){
        const active=activeModals();
        document.body.classList.toggle('modal-open',active.length>0 || Boolean(document.querySelector('.tabkha-dialog-backdrop')));
        active.forEach(modal=>{
            if(modal.dataset.adminManagedOpen==='true')return;
            modal.dataset.adminManagedOpen='true';
            modal._adminReturnFocus=modal.recipeOpener || (document.activeElement instanceof HTMLElement?document.activeElement:null);
            managedModals.add(modal);
            const dialog=modal.querySelector('.modal-content,.tax-card')||modal;
            if (!dialog.classList.contains("recipe-composer")) pinDialogActions(dialog);
            dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
            const heading=dialog.querySelector('h1,h2,h3,h4');
            if(heading){if(!heading.id)heading.id=`admin-dialog-title-${managedModals.size}`;dialog.setAttribute('aria-labelledby',heading.id)}
            const first=dialog.querySelector("[data-recipe-field=title]") || dialogItems(dialog)[0];
            modal._adminInitialValues=new Map([...dialog.querySelectorAll('input,textarea,select')]
                .map(control=>[control, {value:control.value,checked:control.checked}]));
            if (!first) dialog.tabIndex = -1;
            (first||dialog).focus({preventScroll:true});
        });
        [...managedModals].forEach(modal=>{
            if(modal.isConnected&&active.includes(modal))return;
            managedModals.delete(modal);modal.dataset.adminManagedOpen='false';
            if(modal._adminReturnFocus?.isConnected)modal._adminReturnFocus.focus();
            modal._adminReturnFocus=null;
            modal._adminInitialValues=null;
        });
    }
    function dialogItems(dialog) {
        return [...dialog.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')]
            .filter(item=>item.tabIndex>=0 && !item.matches(':disabled') &&
                item.getClientRects().length && getComputedStyle(item).visibility==='visible');
    }
    function modalIsDirty(modal){
        const initialValues=modal._adminInitialValues;
        if (!initialValues) return false;
        const controls=[...modal.querySelectorAll('input,textarea,select')];
        return controls.length!==initialValues.size || controls.some(control=>{
            const initial=initialValues.get(control);
            return !initial || initial.value!==control.value || initial.checked!==control.checked;
        });
    }
    async function dismissModal(modal){
        if(!modal||modal.dataset.saving==='true')return;
        if(modalIsDirty(modal)&&window.confirmDialog&&!await window.confirmDialog('Discard unsaved changes?'))return;
        modal.classList.remove('active','open');
        if(modal.id==='adminEntityModal')modal.remove();
        syncModalScrollLock();
        if (modal.id==='recipeModal')modal.recipeOpener?.focus();
    }
    new MutationObserver(syncModalScrollLock).observe(document.body, {subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' && event.key !== 'Tab') return;
        const modal = activeModals().at(-1);
        if (!modal || document.querySelector('.tabkha-dialog-backdrop')) return;
        if(event.key==='Tab'){
            const dialog=modal.querySelector('.modal-content,.tax-card')||modal;
            const items=dialogItems(dialog);
            const first=items[0],last=items.at(-1);
            const focused=document.activeElement;
            if (!items.includes(focused) || focused===(event.shiftKey?first:last)) {
                event.preventDefault();
                ((event.shiftKey?last:first)||dialog).focus();
            }
            return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        dismissModal(modal);
    });
    document.addEventListener('click', event => {
        const modal = event.target;
        if (!modal.matches?.('.modal-overlay.active,.tax-modal.open')) return;
        event.preventDefault();event.stopImmediatePropagation();dismissModal(modal);
    }, true);
    document.querySelectorAll('.main-content table tbody').forEach(body => {
        if (body.children.length) return;
        const row = body.insertRow();
        const cell = row.insertCell();
        cell.colSpan = body.closest('table').querySelectorAll('thead th').length || 1;
        window.TabkhaFeedback.skeleton(cell,1,'row');
    });
    document.querySelectorAll('.category-grid').forEach(grid => {
        if (!grid.children.length) {
            window.TabkhaFeedback.skeleton(grid,3);
        }
    });
    document.querySelectorAll('.sidebar-toggle').forEach(button => button.addEventListener('click', () => {
        const sidebar = button.closest('.sidebar');
        const expanded = sidebar.classList.toggle('sidebar-open');
        button.setAttribute('aria-expanded', String(expanded));
        button.querySelector('i')?.classList.toggle('fa-bars', !expanded);
        button.querySelector('i')?.classList.toggle('fa-xmark', expanded);
    }));
    document.querySelectorAll('.sidebar-menu a').forEach(link => link.addEventListener('click', () => {
        const sidebar = link.closest('.sidebar');
        sidebar.classList.remove('sidebar-open');
        sidebar.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded', 'false');
    }));
    let currentPage = 1;
    let records = [];
    function pager(root, page) {
        let el = document.getElementById('apiPagination');
        if (!el) { el = document.createElement('div'); el.id = 'apiPagination'; el.className = 'api-pagination'; }
        if (el.previousElementSibling !== root) root.after(el);
        el.innerHTML = `<span><bdi>${page.from || 0}–${page.to || 0}</bdi> ${esc(t('of'))} <bdi>${page.total || 0}</bdi></span><button class="btn btn-sm btn-outline" data-api-page="${Math.max(1,page.current_page-1)}" ${page.current_page<=1?'disabled':''}>${esc(t('Previous'))}</button><span>${esc(t('Page'))} <bdi>${page.current_page}</bdi> ${esc(t('of'))} <bdi>${page.last_page}</bdi></span><button class="btn btn-sm btn-outline" data-api-page="${Math.min(page.last_page,page.current_page+1)}" ${page.current_page>=page.last_page?'disabled':''}>${esc(t('Next'))}</button>`;
        el.onclick = e => { const b=e.target.closest('[data-api-page]'); if(b&&!b.disabled){currentPage=Number(b.dataset.apiPage);load();} };
    }
    function addApiControls(table) { if(table) table.classList.add('api-connected-table'); }
    function params(searchId, extras={}) { const p=new URLSearchParams({page:String(currentPage)});const s=document.getElementById(searchId);if(s&&s.value.trim())p.set('search',s.value.trim());Object.entries(extras).forEach(([k,id])=>{const v=document.getElementById(id)?.value;if(v)p.set(k,v)});return '?'+p; }
    async function load() {
        const file=pagePath.split('/').pop();
        try {
            if(file==='admin-users.html') return await users();
            if(file==='admin-categories.html') return await categories();
            if(file==='admin-ingredients.html') return await ingredients();
            if(file==='admin-recipes.html') return await recipes();
            if(file==='admin-ai-recipes.html') return await aiRecipes();
            if(file==='admin-tags-allergies.html') return await taxonomies();
            if(file==='admin-dashboard.html') return await dashboard();
            if(file==='admin-profile.html') return await profile();
            if(file==='admin-ai-settings.html') { await Promise.all([aiSettings(), aiUsage()]); return; }
            if(file==='admin-recipe-detail.html') return await recipeDetail();
            if(file==='admin-user-detail.html') return await userDetail();
        } catch(e) {
            let notice = document.getElementById('adminLoadError');
            if (!notice) {
                notice = document.createElement('section');
                notice.id = 'adminLoadError';
                notice.className = 'admin-load-error';
                notice.setAttribute('role', 'alert');
                const main = document.querySelector('.main-content');
                if (main) main.prepend(notice);
            }
            notice.replaceChildren();
            const message = document.createElement('p');
            message.textContent = `Could not load this page from the API: ${e.message}`;
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'btn btn-outline';
            retry.textContent = reviewText('Try again', 'إعادة المحاولة');
            retry.hidden = e.status === 403;
            retry.addEventListener('click', () => { notice.remove(); load(); });
            notice.append(message, retry);
        }
    }
    async function users() {
        const body = document.querySelector('#usersTable tbody');
        const params = new URLSearchParams({page:String(currentPage)});
        const search = document.getElementById('userSearch')?.value.trim();
        const status = document.getElementById('userStatusFilter')?.value;
        if (search) params.set('search',search);
        if (status) params.set('status',status);
        const data = await api.get('/admin/users?' + params);
        const locale = window.SahteinLang?.getLanguage() || 'ar';
        const fmt = new Intl.DateTimeFormat(locale, {year:'numeric',month:'short',day:'numeric'});
        const countFmt = new Intl.NumberFormat(locale);
        const labels = {
            active:reviewText('Active','نشط'), inactive:reviewText('Inactive','غير نشط'), warned:reviewText('Warned','تم إنذاره'),
        };
        const action = (key, id, en, ar, danger = false) => `<button type="button" class="btn btn-sm btn-outline ${danger?'user-action-danger':''}" data-user-status="${key}" data-id="${id}">${esc(reviewText(en,ar))}</button>`;
        body.innerHTML = (data.data || []).map(user => {
            const id = Number(user.id);
            const joined = user.created_at ? fmt.format(new Date(user.created_at)) : '—';
            const tone = user.status === 'active' ? 'active' : user.status === 'warned' ? 'pending' : 'suspended';
            return `<tr role="row" data-id="${id}">
                <th role="rowheader" scope="row"><a class="user-card-name" href="admin-user-detail.html?id=${id}" data-no-translate><bdi>${esc(user.name)}</bdi></a>
                    <small class="user-card-email" data-no-translate><bdi dir="ltr">${esc(user.email)}</bdi></small></th>
                <td role="cell" data-label="${esc(reviewText('Joined','تاريخ الانضمام'))}"><bdi>${esc(joined)}</bdi></td>
                <td role="cell" data-label="${esc(reviewText('Status','الحالة'))}"><span class="status-badge status-${tone}">${esc(labels[user.status] || '—')}</span></td>
                <td role="cell" class="user-actions-cell"><div class="user-table-actions" data-no-translate>
                    <a class="btn btn-sm btn-outline" href="admin-user-detail.html?id=${id}">${esc(reviewText('Profile','الملف الشخصي'))}</a>
                    ${user.status==='inactive'?action('active',id,'Activate','تفعيل'):action('inactive',id,'Deactivate','تعطيل',true)}
                    ${user.status==='warned'?'':action('warned',id,'Warn','إنذار')}
                </div></td></tr>`;
        }).join('') || `<tr role="row"><td role="cell" colspan="4" class="catalog-empty">${esc(reviewText('No users found.','ما في مستخدمين مطابقين.'))}</td></tr>`;
        document.getElementById('userCount').textContent = countFmt.format(data.total);
        addApiControls(document.getElementById('usersTable'));
        pager(document.getElementById('usersTable').closest('.table-container'),data);
    }
    const categorySets={cuisines:['categories','grid-cuisines','count-cuisines'],mealtypes:['meal-types','grid-mealtypes','count-mealtypes'],dietary:['dietary-preferences','grid-dietary','count-dietary']};
    function openEntityForm({title,fields,initial={},save,source=false}) {
        document.getElementById('adminEntityModal')?.remove();
        const overlay=document.createElement('div'); overlay.id='adminEntityModal'; overlay.className='modal-overlay active';
        overlay.setAttribute('role','presentation');
        const form=document.createElement('form'); form.className='modal-content admin-entity-form';
        form.setAttribute('role','dialog');form.setAttribute('aria-modal','true');
        const header=document.createElement('div');header.className='modal-heading-row';
        const heading=document.createElement('h2'); heading.textContent=title;heading.id='adminEntityTitle';form.setAttribute('aria-labelledby',heading.id);
        const close=document.createElement('button');close.type='button';close.className='modal-close';close.setAttribute('aria-label',reviewText('Close','إغلاق'));close.textContent='×';close.onclick=()=>dismissModal(overlay);header.append(heading,close);form.append(header);
        const error=document.createElement('p'); error.className='admin-form-error'; error.setAttribute('role','alert'); form.append(error);
        const ingredientForm = fields.some(field => field.name === 'calories_per_100g');
        fields.forEach(field=>{
            if (ingredientForm && ['name', 'calories_per_100g'].includes(field.name)) {
                const section = document.createElement('h3');
                section.className = 'ingredient-form-section';
                section.textContent = t(field.name === 'name' ? 'Ingredient details' : 'Nutrition per 100 g');
                form.append(section);
            }
            const label=document.createElement('label'); label.className='api-form-field'; label.textContent=field.label;
            let input;
            if(field.type==='textarea') input=document.createElement('textarea'); else input=document.createElement('input');
            input.className='input-field'; input.name=field.name; if(field.type!=='textarea')input.type=field.type||'text';
            if(field.type==='textarea') input.rows=3;
            if(field.type==='number'){input.min='0';input.step='any'}
            if(field.required!==false) input.required=true;
            if(field.dir)input.dir=field.dir;
            if(field.type==='checkbox'){input.type='checkbox';input.checked=Boolean(initial[field.name]??field.defaultValue);label.classList.add('admin-checkbox-field');label.prepend(input)}
            else {input.value=initial[field.name]??field.defaultValue??'';label.append(input)}
            if(field.name==='slug')input.dataset.slug='1';
            form.append(label);
        });
        const sourcePanel = document.createElement('section');
        sourcePanel.className = 'admin-review-panel review-source';
        if (source) {
            sourcePanel.innerHTML = ingredientSource(initial);
            form.append(sourcePanel);
        }
        const actions=document.createElement('div'); actions.className='modal-actions';
        const cancel=document.createElement('button'); cancel.type='button';cancel.className='btn btn-outline';cancel.textContent=reviewText(save?'Cancel':'Close',save?'إلغاء':'إغلاق');cancel.onclick=()=>dismissModal(overlay);
        const submit=document.createElement('button');submit.type='submit';submit.className='btn btn-primary';submit.textContent=reviewText('Save','حفظ');
        actions.append(cancel);if(save)actions.append(submit);form.append(actions);overlay.append(form);document.body.append(overlay);syncModalScrollLock();
        const nameInput=form.elements.namedItem('name'),slugInput=form.elements.namedItem('slug');
        if(nameInput&&slugInput){nameInput.addEventListener('input',()=>{if(!slugInput.dataset.edited)slugInput.value=nameInput.value.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')});slugInput.addEventListener('input',()=>{slugInput.dataset.edited='1'})}
        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (!save || submit.disabled) return;
            clearValidation(form, error);
            submit.disabled = true;
            overlay.dataset.saving = 'true';
            try {
                const payload = {locale: window.SahteinLang?.getLanguage?.() || 'ar'};
                for (const field of fields) {
                    const input = form.elements.namedItem(field.name);
                    payload[field.name] = field.type === 'checkbox' ? input.checked :
                        field.type === 'number' ? (input.value === '' ? null : Number(input.value)) : input.value.trim();
                }
                const saved = await save(payload);
                if (!source) {
                    overlay.remove();
                    syncModalScrollLock();
                    return;
                }
                for (const label of form.querySelectorAll('.api-form-field, .ingredient-form-section')) label.remove();
                sourcePanel.innerHTML = ingredientSource(saved, true);
                submit.remove();
                cancel.textContent = reviewText('Close', 'إغلاق');
                overlay._adminInitialValues = null;
                cancel.focus();
            } catch (failure) {
                showValidation(form, error, failure, name => form.elements.namedItem(name));
            } finally {
                delete overlay.dataset.saving;
                submit.disabled = false;
            }
        });
        (form.querySelector('input,textarea') || cancel).focus();
    }
    function recipeNotice(message) {
        return window.alertDialog(message,{
            title:reviewText('Recipe notice','تنبيه الوصفة'),
            confirmLabel:reviewText('Close','إغلاق'),
        });
    }
    function openConfirmModal(title,message,onConfirm) {
        const copy={
            'Delete recipe?':['حذف الوصفة؟','رح تنشال الوصفة من الموقع. ما بتقدري تتراجعي عن الحذف.'],
            'Delete ingredient?':['حذف المكوّن؟','ما بنقدر نحذف المكوّن إذا في وصفة أو بديل بستخدمه.'],
            'Delete this entry?':['حذف العنصر؟','بينحذف العنصر إذا ما في بيانات مرتبطة فيه.'],
        };
        const [titleAr,messageAr]=copy[title]||['تأكيد الحذف','متأكدة إنك بدك تحذفي هالعنصر؟'];
        const overlay=document.createElement('div');
        overlay.className='modal-overlay active admin-delete-popup';
        overlay.append(document.createElement('section'));
        const card=overlay.firstElementChild;
        card.className='modal-content';
        card.dataset.noTranslate='';
        const heading=document.createElement('h2');
        heading.textContent=reviewText(title,titleAr);
        const description=document.createElement('p');
        description.textContent=reviewText(message,messageAr);
        const error=document.createElement('p');
        error.className='review-request-error';error.setAttribute('role','alert');
        const actions=document.createElement('div');
        actions.className='modal-actions';
        const cancel=document.createElement('button'),confirm=document.createElement('button');
        cancel.type=confirm.type='button';cancel.className='btn btn-outline';confirm.className='btn btn-danger';
        cancel.textContent=reviewText('Cancel','إلغاء');confirm.textContent=reviewText('Delete','حذف');
        cancel.onclick=()=>dismissModal(overlay);
        confirm.onclick=async()=>{
            if(confirm.disabled)return;
            cancel.disabled=confirm.disabled=true;overlay.dataset.saving='true';error.textContent='';
            try{await onConfirm();overlay.remove();syncModalScrollLock();}
            catch(failure){
                error.textContent=failure.status===403
                    ?reviewText('You do not have permission to delete this.','ما عندك صلاحية للحذف.')
                    :reviewText('Could not delete this. It may still be in use.','ما انحذف العنصر. تأكدي إنه مش مربوط ببيانات ثانية.');
                cancel.disabled=confirm.disabled=false;delete overlay.dataset.saving;cancel.focus();
            }
        };
        actions.append(cancel,confirm);
        card.append(heading,description,error,actions);document.body.append(overlay);
    }

    function openDetailsModal(title,record){const overlay=document.createElement('div');overlay.className='modal-overlay active';const card=document.createElement('section');card.className='modal-content';const heading=document.createElement('h2');heading.textContent=title;const list=document.createElement('dl');Object.entries(record).filter(([key,value])=>!['id','password','remember_token','created_at','updated_at','deleted_at'].includes(key)&&['string','number','boolean'].includes(typeof value)).forEach(([key,value])=>{const term=document.createElement('dt');term.textContent=key.replaceAll('_',' ');const detail=document.createElement('dd');detail.textContent=String(value??'');list.append(term,detail)});const close=document.createElement('button');close.type='button';close.className='btn btn-primary';close.textContent='Close';close.onclick=()=>overlay.remove();card.append(heading,list,close);overlay.append(card);overlay.addEventListener('click',event=>{if(event.target===overlay)overlay.remove()});document.body.append(overlay)}
    function categoryFields(endpoint,item={}) {
        const locale=window.SahteinLang?.getLanguage?.()||'ar',rtl=locale==='ar',nameLabel=t(rtl?'Name (Arabic)':'Name (English)'),descriptionLabel=t(rtl?'Description (Arabic)':'Description (English)');
        const fields=[{name:'name',label:nameLabel,dir:rtl?'rtl':'ltr'}];
        if(endpoint==='categories')fields.push({name:'description',label:descriptionLabel,type:'textarea',dir:rtl?'rtl':'ltr'});
        else {fields.push({name:'slug',label:t('Slug (URL-safe)')});if(endpoint==='dietary-preferences')fields.push({name:'description',label:descriptionLabel,type:'textarea',required:false,dir:rtl?'rtl':'ltr'});fields.push({name:'is_active',label:t('Active'),type:'checkbox',defaultValue:true});if(endpoint==='meal-types')fields.push({name:'sort_order',label:t('Display order'),type:'number',required:false,defaultValue:0})}
        return fields;
    }
    function ingredientFields(){const locale=window.SahteinLang?.getLanguage?.()||'ar';return [{name:'name',label:t(locale==='ar'?'Name (Arabic)':'Name (English)'),dir:locale==='ar'?'rtl':'ltr'},{name:'default_unit',label:t('Default unit')},{name:'calories_per_100g',label:t('Calories per 100g'),type:'number',required:false},{name:'protein_per_100g',label:t('Protein per 100g'),type:'number',required:false},{name:'carbohydrates_per_100g',label:t('Carbohydrates per 100g'),type:'number',required:false},{name:'fat_per_100g',label:t('Fat per 100g'),type:'number',required:false},{name:'fiber_per_100g',label:t('Fiber per 100g'),type:'number',required:false}]}
    async function categories() {
        const tabs = [...document.querySelectorAll('.category-workspace .tab[data-tab]')];
        const tab = tabs.find(button => button.classList.contains('active'))?.dataset.tab || 'cuisines';
        const [endpoint, gridId, countId] = categorySets[tab] || categorySets.cuisines;
        for (const button of tabs) button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
        const grid = document.getElementById(gridId);
        const d = await api.get('/admin/' + endpoint + '?page=' + currentPage);
        const format = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar');
        grid.innerHTML = (d.data || []).map(x => {
            const name = localValue(x) || t('Translation unavailable');
            const description = localValue(x, 'description');
            const count = x.recipes_count == null ? '' :
                `<span class="catalog-count" data-no-translate><span>${esc(reviewText('Recipes','الوصفات'))}</span><bdi>${esc(format.format(x.recipes_count))}</bdi></span>`;
            return `<article class="category-card"><header><h3 data-no-translate><bdi>${esc(name)}</bdi></h3>${count}</header>
                ${description ? `<p data-no-translate><bdi>${esc(description)}</bdi></p>` : ''}
                <div class="catalog-card-actions"><button type="button" class="btn btn-sm btn-outline" data-entity-edit="${x.id}" data-endpoint="${endpoint}">${esc(t('Edit'))}</button>
                <button type="button" class="btn btn-sm btn-danger" data-entity-delete="${x.id}" data-endpoint="${endpoint}">${esc(t('Delete'))}</button></div></article>`;
        }).join('') || `<p class="catalog-empty">${esc(t('No entries yet.'))}</p>`;
        document.getElementById(countId).textContent = format.format(d.total);
        pager(document.getElementById('tab-' + tab), d);
    }
    let ingredientFilters = new URLSearchParams();
    let ingredientRequest = 0;
    const ingredientFilterForm = document.getElementById('ingredientFilters');
    ingredientFilterForm?.addEventListener('input', () => {
        ingredientFilterForm.elements.max_calories.setCustomValidity('');
    });
    ingredientFilterForm?.addEventListener('submit', event => {
        event.preventDefault();
        const {min_calories: min, max_calories: max} = ingredientFilterForm.elements;
        if (min.value !== '' && max.value !== '' && Number(min.value) > Number(max.value)) {
            max.setCustomValidity(t('Maximum calories must be at least the minimum.'));
            max.reportValidity();
            return;
        }
        ingredientFilters = new URLSearchParams();
        for (const [name, value] of new FormData(ingredientFilterForm)) {
            if (value.trim()) ingredientFilters.set(name, value.trim());
        }
        currentPage = 1;
        load();
    });
    ingredientFilterForm?.addEventListener('reset', () => {
        ingredientFilterForm.elements.max_calories.setCustomValidity('');
        ingredientFilters = new URLSearchParams();
        currentPage = 1;
        load();
    });

    const adminIngredientUnits={
        g:'غرام',gram:'غرام',grams:'غرام',kg:'كيلوغرام',ml:'مل',l:'لتر',
        cup:'كوب',cups:'كوب',tsp:'ملعقة صغيرة',teaspoon:'ملعقة صغيرة',teaspoons:'ملعقة صغيرة',
        tbsp:'ملعقة كبيرة',tablespoon:'ملعقة كبيرة',tablespoons:'ملعقة كبيرة',piece:'حبّة',pieces:'حبّة',
        pinch:'رشّة',slice:'شريحة',slices:'شريحة',clove:'فص',cloves:'فص',
    };
    function adminUnit(value) {
        const unit=String(value||'').trim();
        return reviewText(unit,adminIngredientUnits[unit.toLowerCase()]||unit);
    }
    async function ingredients() {
        const requestId = ++ingredientRequest;
        const query = new URLSearchParams(ingredientFilters);
        query.set('page', String(currentPage));
        const table = document.getElementById('ingredientsTable');
        table.setAttribute('aria-busy', 'true');
        try {
            const page = await api.get('/admin/ingredients?' + query);
            if (requestId !== ingredientRequest) return;
            const format = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar', {maximumFractionDigits: 2});
            const nutrient = value => value == null
                ? '<span class="ingredient-unknown">—</span>'
                : `<bdi>${esc(format.format(value))}</bdi>`;
            table.tBodies[0].innerHTML = page.data.map(item => {
                const name = localValue(item) || t('Translation unavailable');
                const macros = [
                    ['Protein','بروتين','protein_per_100g'], ['Carbs','كربوهيدرات','carbohydrates_per_100g'],
                    ['Fat','دهون','fat_per_100g'], ['Fiber','ألياف','fiber_per_100g'],
                ].map(([en, ar, key]) => `<div><dt>${esc(reviewText(en,ar))}</dt><dd>${nutrient(item[key])}</dd></div>`).join('');
                return `<tr role="row" data-id="${item.id}">
                    <th scope="row" role="rowheader" data-no-translate><bdi>${esc(name)}</bdi></th>
                    <td role="cell" class="ingredient-unit-cell"><bdi class="ingredient-unit" data-no-translate>${esc(adminUnit(item.default_unit) || '—')}</bdi></td>
                    <td role="cell" class="ingredient-calories">${nutrient(item.calories_per_100g)} <small>${item.calories_per_100g == null ? '' : esc(reviewText('kcal','سعرة'))}</small></td>
                    <td role="cell" class="ingredient-macros-cell" data-no-translate><dl class="ingredient-macros">${macros}</dl></td>
                    <td role="cell" class="ingredient-actions-cell"><div class="action-links">
                        <button type="button" data-ingredient-edit="${item.id}"><i class="fa-solid fa-pen" aria-hidden="true"></i> ${esc(t('Edit'))}</button>
                        <button type="button" class="delete" data-ingredient-delete="${item.id}"><i class="fa-regular fa-trash-can" aria-hidden="true"></i> ${esc(t('Delete'))}</button>
                    </div></td>
                </tr>`;
            }).join('') || `<tr><td colspan="5" class="ingredient-empty">${esc(t('No ingredients found.'))}</td></tr>`;
            document.getElementById('ingredientCount').textContent = format.format(page.total);
            pager(table.closest('.table-container'), page);
        } finally {
            if (requestId === ingredientRequest) table.removeAttribute('aria-busy');
        }
    }
    let inventoryRequest=0, inventoryPageRows=[];
    const inventoryFilters=[
        ['filterCuisine','categories','category_id'],['filterMeal','meal_types','meal_type_id'],
        ['filterDiet','dietary_preferences','dietary_preference_id'],
        ['filterTranslationLocale',null,'translation_locale'],['filterTranslationStatus',null,'translation_status'],
    ];
    const inventoryT=(en,ar)=>window.SahteinLang?.isArabic()?ar:en;
    const inventoryNames=rows=>(rows||[]).map(row=>localValue(row)).filter(Boolean).join('، ');
    const inventoryTime=recipe=>recipe.preparation_time==null&&recipe.cooking_time==null
        ? '—' : Number(recipe.preparation_time||0)+Number(recipe.cooking_time||0);
    function translationFor(recipe,locale){return (recipe.translations||[]).find(item=>item.locale===locale)?.status || 'missing';}
    function paintInventoryFilters(){
        const search=document.getElementById('recipeSearch');
        const active=inventoryFilters.filter(([id])=>Boolean(document.getElementById(id)?.value)).length;
        const clear=document.getElementById('inventoryClear'), count=document.getElementById('inventoryFilterCount');
        clear.hidden=!active&&!search.value;
        clear.textContent=inventoryT('Clear filters','امسحي الفلاتر');
        count.hidden=!active;
        count.textContent=inventoryT('Active filters: ','فلاتر مفعّلة: ')+new Intl.NumberFormat(inventoryT('en','ar-JO')).format(active);
        document.getElementById('inventoryFilterLabel').textContent=inventoryT('More filters','فلاتر إضافية');
        document.getElementById('inventoryTranslations').textContent=inventoryT('Translations','الترجمات');
        document.querySelector('#inventoryExport span').textContent=inventoryT('Export page CSV','تصدير الصفحة CSV');
    }
    async function recipes(){
        const ticket=++inventoryRequest;
        if(!recipeLookups)recipeLookups=await api.get('/admin/lookups');
        if(ticket!==inventoryRequest)return;
        for(const [id,key] of inventoryFilters){
            const el=document.getElementById(id);
            if(!key||!el||el.dataset.apiReady==='1')continue;
            const label=el.options[0]?.text||'All';
            const selected=el.value;
            el.replaceChildren(new Option(label,''),...(recipeLookups[key]||[]).map(row=>new Option(localValue(row),row.id)));
            el.value=selected;
            el.dataset.apiReady='1';
        }
        syncAdminLabels();paintInventoryFilters();
        const p=new URLSearchParams({page:String(currentPage)});
        const search=document.getElementById('recipeSearch').value.trim();
        if(search)p.set('search',search);
        p.set('search_all_locales',document.getElementById('recipeSearchAllLocales').checked?'1':'0');
        for(const [id,,param] of inventoryFilters){
            const value=document.getElementById(id)?.value;
            if(value)p.set(param,value);
        }
        const body=document.getElementById('recipeTableBody');
        const table=body.closest('table');
        table.setAttribute('aria-busy','true');
        let d;
        try{
            d=await api.get('/admin/recipes?'+p);
        }finally{
            if(ticket===inventoryRequest)table.removeAttribute('aria-busy');
        }
        if(ticket!==inventoryRequest)return;
        inventoryPageRows=d.data||[];
        const action=(id,label,variant='outline')=>`<button type="button" class="btn btn-sm btn-${variant}" data-recipe-${id}>${esc(label)}</button>`;
        body.innerHTML=inventoryPageRows.map(r=>{
            const photo=r.image?recipeAssetUrl(r.image):'';
            const id=encodeURIComponent(r.id);
            const title=localValue(r,'title') || inventoryT('Untitled recipe','وصفة بلا عنوان');
            const detail=[localValue(r.category),inventoryNames(r.meal_types),inventoryNames(r.dietary_preferences)].filter(Boolean).join(' · ');
            const minute=inventoryTime(r);
            const translated=['ar','en'].map(locale=>`<div class="inventory-translation"><abbr title="${esc(t(locale==='ar'?'Arabic':'English'))}">${locale==='ar'?inventoryT('AR','عربي'):inventoryT('EN','إنجليزي')}</abbr>${translationBadge(translationFor(r,locale))}</div>`).join('');
            const identity=`<div class="inventory-identity"><span class="inventory-thumb">
              ${photo?`<img src="${esc(photo)}" alt="" loading="lazy" width="44" height="44">`:'<i class="fa-solid fa-utensils" aria-hidden="true"></i>'}</span>
              <div><a href="admin-recipe-detail.html?id=${id}" class="inventory-recipe-link" data-no-translate><bdi>${esc(title)}</bdi></a>
              ${detail?`<small data-no-translate><bdi>${esc(detail)}</bdi></small>`:''}</div></div>`;
            return `<tr role="row" data-id="${id}">
                <td role="cell" class="inventory-name">${identity}</td>
                <td role="cell" class="inventory-time"><bdi>${esc(minute)}</bdi> ${minute==='—'?'':esc(t('min'))}</td>
                <td role="cell" class="inventory-publication">${recipeStatusBadge(r.status)}</td>
                <td role="cell" class="inventory-locales">${translated}</td>
                <td role="cell" class="inventory-actions"><div>
                    ${action('edit="'+id+'"',t('Edit'))}
                    ${action('delete="'+id+'"',t('Delete'),'danger')}
                </div></td>
            </tr>`;
        }).join('') || `<tr><td role="cell" class="inventory-empty" colspan="5">${esc(inventoryT('No recipes match these filters.','ما في وصفات بتطابق هالفلاتر.'))}</td></tr>`;
        body.querySelectorAll('.inventory-thumb img').forEach(img=>img.addEventListener('error',()=>{
            const mark=document.createElement('i');mark.className='fa-solid fa-utensils';mark.setAttribute('aria-hidden','true');img.replaceWith(mark);
        },{once:true}));
        document.getElementById('recipeCount').textContent=new Intl.NumberFormat(inventoryT('en','ar-JO')).format(d.total||0);
        document.getElementById('inventoryExport').disabled=inventoryPageRows.length===0;
        pager(table.closest('.table-container'),d);
        const editId=new URLSearchParams(location.search).get('edit');
        if(editId&&/^\d+$/.test(editId)){
            history.replaceState(null,'',location.pathname);
            const item=await api.get('/admin/recipes/'+editId);
            showRecipeModal(item.recipe);
        }
    }
    function exportInventory(){
        const header=['Recipe Name','Cuisines','Meal Types','Dietary & Goals','Time','Status','Arabic','English'].map(t);
        const rows=inventoryPageRows.map(r=>[
            localValue(r,'title'),localValue(r.category),inventoryNames(r.meal_types),inventoryNames(r.dietary_preferences),
            inventoryTime(r),t(r.status==='published'?'Published':'Draft'),...['ar','en'].map(code=>t(translationStatus(translationFor(r,code))[0])),
        ]);
        const cell=value=>{
            let plain=String(value??'');
            if(/^[\s]*[=+\-@\t\r]/.test(plain))plain="'"+plain;
            return '"'+plain.replaceAll('"','""')+'"';
        };
        const file=new Blob(['\ufeff',[header,...rows].map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
        const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='tabkha-recipes-page-'+currentPage+'.csv';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }
    document.getElementById('inventoryClear')?.addEventListener('click',()=>{
        clearTimeout(window._apiTimer);
        const search=document.getElementById('recipeSearch');search.value='';
        inventoryFilters.forEach(([id])=>{const el=document.getElementById(id);if(el)el.value='';});
        document.getElementById('recipeSearchAllLocales').checked=true;
        currentPage=1;paintInventoryFilters();load();search.focus();
    });

    const displayValue=value=>value===null||value===undefined||value===''?'—':esc(value);
    const nutritionValue=(value,unit)=>value===null||value===undefined?'—':`${esc(value)} ${unit}`;
    const recipeAssetUrl=value=>/^https?:\/\//i.test(value||'')?value:(window.SAHTEIN_API_URL||'http://127.0.0.1:8000/api').replace(/\/api\/?$/,'')+(value?.startsWith('/')?value:`/${value||''}`);
    function setDetailError(container,message){if(container)container.innerHTML=`<p class="detail-error">${esc(message)}</p>`;}
    function translationIssue(error) {
        const messages={
            provider_not_configured:reviewText('Translation isn’t set up. You can write the other version manually.','خدمة الترجمة مش مهيّأة. بتقدري تكتبي النسخة الثانية يدويًا.'),
            provider_http_429:reviewText('The translation service is busy. Try again shortly.','خدمة الترجمة مشغولة. جرّبي بعد شوي.'),
            source_content_incomplete:reviewText('Save a clear title, description, and cooking steps in the original version, then try again.','احفظي عنوان ووصف وخطوات تحضير واضحة بالنسخة الأصلية، وبعدين جرّبي مرة ثانية.'),
            source_changed:reviewText('The source changed during translation. Try again with the latest version.','النسخة الأصلية تغيّرت أثناء الترجمة. جرّبي مرة ثانية.'),
            target_not_empty:reviewText('An existing translation was kept. Nothing was overwritten.','الترجمة الموجودة ضلّت زي ما هي. ما انكتب فوقها.'),
            numeric_details_changed:reviewText('The translation changed numbers in the recipe, so it wasn’t saved.','الترجمة غيّرت أرقام بالوصفة، عشان هيك ما انحفظت.'),
        };
        return messages[error.failureCode]||reviewText('The service didn’t return a complete translation. Try again or enter it manually.','خدمة الترجمة ما رجّعت مسودة كاملة. جرّبي مرة ثانية أو اكتبي الترجمة يدويًا.');
    }
    async function recipeDetail(){
        const host=document.getElementById('recipeDetail');const id=new URLSearchParams(location.search).get('id');if(!id){setDetailError(host,'No recipe was selected. Return to recipe management and choose View.');return;}
        const {recipe:r}=await api.get(`/admin/recipes/${encodeURIComponent(id)}`);document.title=`${r.title} | Tabkha Admin`;
        const uiLocale=window.SahteinLang?.getLanguage?.()||'ar';
        const format=new Intl.NumberFormat(uiLocale,{maximumFractionDigits:2});
        const rowLabel=(en,ar)=>reviewText(en,ar,uiLocale);
        const ingredientRows=(r.ingredients||[]).map(row=>{
            const ingredient=row.ingredient||{}, name=localValue(ingredient)||rowLabel('Name unavailable','الاسم غير متاح');
            const combined={...ingredient,carbs_per_100g:ingredient.carbohydrates_per_100g};
            const facts=Object.entries(nutrientLabels).map(([key,[en,ar,unit,unitAr]])=>{
                const value=combined[key+'_per_100g'];
                return `<div><dt>${rowLabel(en,ar)}</dt><dd>${value==null?'—':`<bdi>${esc(format.format(value))}</bdi> <small>${rowLabel(unit,unitAr)}</small>`}</dd></div>`;
            }).join('');
            const amount=row.quantity==null?'—':format.format(row.quantity);
            const grams=row.quantity_grams!=null&&!/^(g|grams?|غ|غرام)$/i.test(String(row.unit||'').trim())
                ?`<small><bdi>${esc(format.format(row.quantity_grams))}</bdi> ${rowLabel('g','غ')}</small>`:'';
            const note=uiLocale==='ar'?(row.notes_ar||(row.locale==='ar'?row.notes:'')):row.notes;
            return `<tr role="row"><th scope="row" role="rowheader"><bdi>${esc(name)}</bdi>${note?`<small dir="auto">${esc(note)}</small>`:''}</th>
                <td class="recipe-row-amount" role="cell" data-label="${rowLabel('Amount in recipe','كمية الوصفة')}"><bdi>${esc(amount)}</bdi> ${esc(adminUnit(row.unit))}${grams}</td>
                <td class="recipe-row-macros" role="cell" data-label="${rowLabel('Nutrition per 100 g','القيم لكل ١٠٠ غ')}"><dl class="recipe-ingredient-metrics">${facts}</dl></td></tr>`;
        }).join('');
        const steps=value=>(value||'').split(/\r?\n+/).filter(Boolean).map(line=>`<li>${esc(line)}</li>`).join('')||'<li>—</li>';
        const imageUrl=r.image?recipeAssetUrl(r.image):'';const sourceLink=/^https?:\/\//i.test(r.source_url||'')?`<a href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">${t('View recipe source')}</a>`:'';const videoLink=/^https?:\/\//i.test(r.video_url||'')?`<a href="${esc(r.video_url)}" target="_blank" rel="noopener noreferrer">${t('Watch recipe video')}</a>`:'';
        host.innerHTML=`<div class="detail-title"><div><span class="section-label">${esc(localValue(r.category)||t('Recipe'))}</span><h1 dir="auto">${esc(localValue(r,'title')||t('Translation unavailable'))}</h1></div><span class="status-badge ${r.status==='published'?'status-active':'status-pending'}">${esc(t(r.status))}</span></div>
        ${imageUrl?`<figure class="recipe-detail-image"><img src="${esc(imageUrl)}" alt="${esc(localValue(r,'title')||t('Recipe'))}"><figcaption>${sourceLink}</figcaption></figure>`:''}${videoLink?`<section class="detail-card recipe-extra-card"><h2>${t('Recipe video')}</h2>${videoLink}</section>`:''}
        <section class="detail-card recipe-extra-card"><h2>${t('Overview')}</h2><p dir="auto">${esc(localValue(r,'description')||t('Translation unavailable'))}</p><div class="detail-facts"><span><b>${t('Servings')}</b>${displayValue(r.servings)}</span><span><b>${t('Preparation')}</b>${displayValue(r.preparation_time)} min</span><span><b>${t('Cooking')}</b>${displayValue(r.cooking_time)} min</span><span><b>${t('Difficulty')}</b>${displayValue(r.difficulty)}</span><span><b>${t('Ratings')}</b>${displayValue(r.ratings_count)}</span></div><p><b>${t('Meal types')}:</b> ${esc((r.meal_types||[]).map(x=>localValue(x)).filter(Boolean).join(', ')||'—')} &nbsp; <b>${t('Dietary')}:</b> ${esc((r.dietary_preferences||[]).map(x=>localValue(x)).filter(Boolean).join(', ')||'—')}</p></section>
        <section class="detail-card recipe-extra-card"><h2>${t('Ingredients')}</h2><div class="recipe-ingredient-table" data-no-translate>
            <p>${rowLabel('Amounts are for the whole recipe. A dash means the nutrition value isn’t recorded.', 'الكميات لكامل الوصفة. الشرطة تعني إن القيمة الغذائية مش مسجّلة.')}</p>
            <table role="table"><thead role="rowgroup"><tr role="row"><th scope="col">${rowLabel('Ingredient','المكوّن')}</th><th scope="col">${rowLabel('Amount in recipe','كمية الوصفة')}</th><th scope="col">${rowLabel('Catalog nutrition · per 100 g','القيم الغذائية · لكل ١٠٠ غ')}</th></tr></thead>
            <tbody role="rowgroup">${ingredientRows||`<tr><td colspan="3" class="catalog-empty">${rowLabel('No ingredients recorded.','ما في مكوّنات مسجّلة.')}</td></tr>`}</tbody></table></div></section>
        <section class="detail-card recipe-extra-card"><h2>${t('Instructions')}</h2><ol dir="auto">${steps(localValue(r,'instructions'))}</ol></section>
        <section class="detail-card recipe-extra-card"><h2>${t('Nutrition per serving')}</h2><div class="detail-facts"><span><b>${t('Calories')}</b>${nutritionValue(r.calories_per_serving,'kcal')}</span><span><b>${t('Protein')}</b>${nutritionValue(r.protein_per_serving,'g')}</span><span><b>${t('Carbohydrates')}</b>${nutritionValue(r.carbs_per_serving,'g')}</span><span><b>${t('Fat')}</b>${nutritionValue(r.fat_per_serving,'g')}</span><span><b>${t('Fiber')}</b>${nutritionValue(r.fiber_per_serving,'g')}</span></div></section>`;
        for (const card of host.querySelectorAll('.recipe-extra-card')) {
            const details = document.createElement('details');
            details.className = 'detail-card recipe-facts-fold';
            const summary = document.createElement('summary');
            summary.append(card.querySelector('h2'));
            summary.firstElementChild?.setAttribute('data-no-translate','');
            const keys=['Overview','Ingredients','Instructions','Nutrition per serving','Recipe video'];
            const arabic=['نظرة عامة','المكوّنات','طريقة التحضير','القيم الغذائية لكل حصة','فيديو الوصفة'];
            const glyphs=['fa-book-open','fa-carrot','fa-list-ol','fa-chart-simple','fa-play'];
            const titleIndex=keys.map(key=>t(key)).indexOf(summary.textContent);
            if(titleIndex!==-1)summary.firstElementChild.textContent=reviewText(keys[titleIndex],arabic[titleIndex]);
            const glyph=document.createElement('span');
            glyph.className='recipe-facts-glyph';
            glyph.setAttribute('aria-hidden','true');
            const icon=document.createElement('i');
            icon.className='fa-solid '+(glyphs[titleIndex]||'fa-link');
            glyph.append(icon);
            summary.prepend(glyph);
            details.append(summary, ...card.childNodes);
            card.replaceWith(details);
        }
        const title=host.querySelector(':scope > .detail-title');
        title.classList.add('recipe-review-hero');
        title.firstElementChild.insertAdjacentHTML('beforeend',`<p data-no-translate>${reviewText('Edit the Arabic and English versions here, then approve both to publish.', 'هون بتعدّلي النسختين العربية والإنجليزية، وبتعتمديهم قبل النشر.')}</p>`);
        const layout=document.createElement('div');
        layout.className='recipe-editor-layout';
        title.after(layout);
        const facts=document.createElement('section');
        facts.className='recipe-facts-group';
        facts.innerHTML=`<h2 data-no-translate>${reviewText('Recipe details','تفاصيل الوصفة')}</h2>`;
        const detailList=document.createElement('div');
        detailList.className='recipe-facts-list';
        detailList.append(...host.querySelectorAll(':scope > .recipe-facts-fold'));
        facts.append(detailList,...host.querySelectorAll(':scope > .recipe-detail-image'));
        host.append(facts);
        const version=new URLSearchParams(location.search).get('version');
        const selected=['ar','en'].includes(version)?version:undefined;
        await renderTranslationPanel(host,id,r,selected);
    }
    function reviewPreview(result, recipe) {
        const locale = result.locale;
        const translation = result.translations?.[0];
        const [statusLabel, statusClass] = translationStatus(translation?.status || 'missing');
        const copy = (en, ar) => reviewText(en, ar, locale);
        const statuses = {Approved:'معتمدة', 'Pending review':'قيد المراجعة', 'Needs review':'تحتاج مراجعة',
            Rejected:'مرفوضة', Draft:'مسودة', Missing:'غير متوفرة', 'Missing translation':'غير متوفرة'};
        if (recipeTextGaps(translation).length) {
            return `<article class="admin-review-panel review-preview" lang="${locale}" dir="${locale==='ar'?'rtl':'ltr'}" data-no-translate>
                <div class="review-heading"><h3>${copy('English','العربية')}</h3><span class="status-badge status-draft">${copy('Incomplete','غير مكتملة')}</span></div>
                <p>${copy('Add a title, description, and cooking steps to preview this version.','ضيفي عنوان ووصف وخطوات تحضير عشان تعايني هالنسخة.')}</p></article>`;
        }
        const values = Object.fromEntries(Object.keys(nutrientLabels).map(key => [key, recipe[key + '_per_serving']]));
        const lines = (result.ingredient_lines || []).map(line => `<li>
            <span>${esc(line.name || copy('Name unavailable', 'الاسم غير متاح'))}</span>
            <bdi>${reviewNumber(line.quantity_grams, locale, copy('g', 'غ'))}</bdi>
        </li>`).join('');
        return `<article class="admin-review-panel review-preview" lang="${locale}" dir="${locale === 'ar' ? 'rtl' : 'ltr'}">
            <div class="review-heading"><h3>${copy('English', 'العربية')}</h3>
            <span class="status-badge ${statusClass}">${esc(copy(statusLabel, statuses[statusLabel] || 'غير متوفرة'))}</span></div>
            <h4>${esc(translation?.title || copy('Title unavailable', 'العنوان غير متاح'))}</h4>
            <p>${copy('Servings', 'عدد الحصص')} · ${reviewNumber(recipe.servings, locale)}</p>
            ${translation.description?`<p dir="auto">${esc(translation.description)}</p>`:''}
            <h4>${copy('Cooking steps','خطوات التحضير')}</h4>
            <ol>${translation.instructions.split(/\r?\n/).filter(Boolean).map(line=>`<li>${esc(line)}</li>`).join('')}</ol>
            <h4>${copy('Ingredients · full recipe', 'المكوّنات · كامل الوصفة')}</h4>
            ${lines ? `<ul class="review-ingredients">${lines}</ul>` : `<p>${copy('No ingredients recorded.', 'ما في مكوّنات مسجّلة.')}</p>`}
            <h4>${copy('Nutrition per serving', 'القيم الغذائية لكل حصة')}</h4>
            ${nutritionFacts(values, locale)}
        </article>`;
    }
    function renderPublication(host, recipe, results) {
        const ready = results.length === 2 && results.every(result => result.translations?.[0]?.status === 'approved' && !recipeTextGaps(result.translations[0]).length);
        const published = recipe.status === 'published';
        const section = document.createElement('section');
        section.className = 'detail-card review-publication';
        const statusCopy = {
            approved:reviewText('Approved','معتمدة'), pending_review:reviewText('Ready for approval','جاهزة للاعتماد'),
            needs_review:reviewText('Needs review','بتحتاج مراجعة'), rejected:reviewText('Needs changes','بتحتاج تعديل'),
            draft:reviewText('Draft','مسودة'), incomplete:reviewText('Missing fields','حقول ناقصة'), missing:reviewText('Not started','لسّا ما انكتبت'),
        };
        section.dataset.noTranslate='';
        section.innerHTML = `<div class="review-heading">
            <div><span class="section-label">${reviewText('PUBLISHING CHECKLIST','قبل النشر')}</span>
            <h2>${reviewText('Recipe status','حالة الوصفة')}</h2></div>
            <span class="status-badge ${published ? 'status-active' : 'status-draft'}" data-review-state>${esc(published ? reviewText('Published','منشورة') : reviewText('Draft','مسودة'))}</span>
            </div>
            <ul class="recipe-language-status">
            ${results.map(result=>{
                const version=result.translations?.[0];
                const state=!hasRecipeText(version)?'missing':recipeTextGaps(version).length?'incomplete':version.status||'draft';
                return `<li><span>${reviewText(result.locale==='ar'?'Arabic':'English',result.locale==='ar'?'العربية':'الإنجليزية')}</span><span class="status-badge ${translationStatus(state)[1]}">${statusCopy[state]||statusCopy.draft}</span></li>`;
            }).join('')}</ul>
            <details class="review-preview-fold"><summary>${reviewText('Preview saved versions','معاينة النسختين المحفوظتين')}</summary>
                <div class="review-preview-grid">${results.map(result => reviewPreview(result, recipe)).join('')}</div>
            </details>
            <div class="review-publish-actions">
                <p>${published ? reviewText('Approved versions are visible to visitors.', 'النسخ المعتمدة ظاهرة للزوّار.')
                    : ready ? reviewText('Both versions are approved. You can publish now.', 'النسختين معتمدات. صار بإمكانك تنشري الوصفة.')
                    : reviewText('Approve both versions to unlock publishing.', 'زر النشر بيتفعّل بعد ما تعتمدي النسختين.')}</p>
                ${published ? '' : `<button class="btn btn-primary" type="button" ${ready ? '' : 'disabled'}>${reviewText('Publish recipe', 'نشر الوصفة')}</button>`}
                <p class="review-request-error" role="status"></p>
            </div>`;
        const publish = section.querySelector('button');
        publish?.addEventListener('click', async () => {
            if (publish.disabled) return;
            if (!await window.confirmDialog(reviewText('Show the approved versions to visitors?', 'بدك تظهر النسختين المعتمدات للزوّار؟'),
                {title:reviewText('Publish recipe?','نشر الوصفة؟'),confirmLabel:reviewText('Publish','نشر')})) return;
            if(publish.disabled)return;
            publish.disabled = true;
            const feedback = section.querySelector('[role="status"]');
            try {
                await api.patch(`/admin/recipes/${recipe.id}`, {status:'published'});
                recipe.status = 'published';
                const overviewBadge = host.querySelector('.detail-title > .status-badge');
                if (overviewBadge) {
                    overviewBadge.textContent = reviewText('Published','منشورة');
                    overviewBadge.className = 'status-badge status-active';
                }
                renderRecipeSteps(host,results.map(result=>result.translations?.[0]),true);
                renderPublication(host, recipe, results);
                const state = host.querySelector('[data-review-state]');
                state.tabIndex = -1;
                state.focus();
                notify(reviewText('Recipe published.', 'اننشرت الوصفة.'));
            } catch (error) {
                feedback.textContent = error.status === 403
                    ? reviewText('You do not have permission to publish.', 'ما عندك صلاحية النشر.') : error.message;
                publish.disabled = false;
            }
        });
        const previous = host.querySelector('.review-publication');
        if (previous) {
            section.querySelector('details').open = Boolean(previous.querySelector('details')?.open);
            previous.replaceWith(section);
        } else host.querySelector('.recipe-editor-layout').append(section);
    }

    const recipeLanguages=['ar','en'];
    const recipeTextFields={
        title:['Title','العنوان'], description:['Short description','وصف قصير'], instructions:['Cooking steps','خطوات التحضير'],
    };
    const meaningfulRecipeText=value=>new Set(String(value||'').toLowerCase().match(/\p{L}/gu)||[]).size>1;
    const recipeTextGaps=version=>Object.keys(recipeTextFields).filter(key=>!meaningfulRecipeText(version?.[key]));
    const hasRecipeText=version=>Object.keys(recipeTextFields).some(key=>String(version?.[key]||'').trim());
    const recipeFieldLabel=key=>reviewText(...recipeTextFields[key]);
    function renderRecipeSteps(host,versions,published){
        const completed=versions.map(version=>recipeTextGaps(version).length===0);
        const stage=completed.every(Boolean)?3:completed.some(Boolean)?2:1;
        const steps=[reviewText('Write the recipe','اكتبي الوصفة'),reviewText('Translate it','ترجميها'),reviewText('Review and publish','راجعي وانشري')];
        const bar=document.createElement('ol');
        bar.className='recipe-workflow-steps';bar.dataset.noTranslate='';
        bar.setAttribute('aria-label',reviewText('Publishing steps','خطوات نشر الوصفة'));
        bar.innerHTML=steps.map((step,index)=>{
            const number=index+1,done=published||number<stage;
            return `<li class="${done?'is-done':''}" ${number===stage&&!published?'aria-current="step"':''}><span aria-hidden="true">${done?'✓':number}</span><strong>${step}</strong></li>`;
        }).join('');
        const existing=host.querySelector('.recipe-workflow-steps');
        if(existing)existing.replaceWith(bar);else host.querySelector('.recipe-editor-layout').before(bar);
    }
    async function renderTranslationPanel(host,recipeId,recipeData,targetLocale=window.SahteinLang?.getLanguage?.()||'ar'){
        const locale=targetLocale==='en'?'en':'ar';
        const sourceLocale=locale==='ar'?'en':'ar';
        const [arResult,enResult]=await Promise.all(['ar','en'].map(language=>api.get(`/admin/recipes/${encodeURIComponent(recipeId)}/translations?locale=${language}`)));
        renderPublication(host, recipeData, [arResult, enResult]);
        const selectedResult=locale==='ar'?arResult:enResult;
        const item=(selectedResult.translations||[])[0]||{};
        const source=(locale==='ar'?enResult:arResult).translations?.[0];
        const hero=host.querySelector('.recipe-review-hero h1');
        const uiVersion=(window.SahteinLang?.getLanguage?.()==='en'?enResult:arResult).translations?.[0];
        const visibleTitle=[uiVersion?.title,item.title,source?.title].find(meaningfulRecipeText);
        if(hero&&visibleTitle){hero.textContent=visibleTitle;hero.dataset.noTranslate='';}

        renderRecipeSteps(host,[arResult.translations?.[0],enResult.translations?.[0]],recipeData.status==='published');
        const panel=document.createElement('form');
        panel.className='translation-editor guided-translation';panel.dataset.locale=locale;panel.dataset.noTranslate='';
        panel.noValidate=true;
        const lines=selectedResult.ingredient_lines||[];
        const sourceId=selectedResult.source_translation_id||'';
        const gaps=recipeTextGaps(item), sourceGaps=recipeTextGaps(source);
        const unitsMissing=lines.filter(line=>!String(line.unit_label||'').trim()).length;
        const savedReady=gaps.length===0&&unitsMissing===0;
        const languageName=language=>reviewText(language==='ar'?'Arabic':'English',language==='ar'?'العربية':'الإنجليزية');
        const emptyTarget=!hasRecipeText(item)&&hasRecipeText(source);
        const original=item.content_source==='original'||(hasRecipeText(item)&&!hasRecipeText(source));
        const canGenerate=Boolean(sourceId&&!sourceGaps.length&&!original);
        const fieldsList=list=>list.map(recipeFieldLabel).join(reviewText(', ','، '));
        const targetTitle=emptyTarget?reviewText('Add the ','ضيفي النسخة ')+languageName(locale)+reviewText(' version',''):reviewText('Recipe text: ','نص الوصفة: ')+languageName(locale);
        let next, mainButton='';
        if(emptyTarget&&canGenerate){
            next=reviewText('The original is ready. Translate it, then read and save the result.', 'الوصفة الأصلية جاهزة. ترجميها، وبعدها راجعي النتيجة واحفظيها.');
            mainButton=`<button class="btn btn-primary" type="button" data-translation-action="generate">${reviewText('Translate to ','ترجمي إلى ')+languageName(locale)}</button>`;
        }else if(emptyTarget){
            next=reviewText('Before translating, fix these fields in the original: ','قبل الترجمة، كمّلي هالحقول بالنسخة الأصلية: ')+fieldsList(sourceGaps)+'.';
            mainButton=`<button class="btn btn-primary" type="button" data-translation-locale="${sourceLocale}" data-fix-source>${reviewText('Fix original text','كمّلي النسخة الأصلية')}</button>`;
        }else if(gaps.length){
            next=reviewText('Fill or replace these fields, then save: ', 'كمّلي هالحقول أو بدّلي النص التجريبي فيها، وبعدين احفظي: ')+fieldsList(gaps)+'.';
        }else if(unitsMissing){
            next=reviewText('Add the missing ingredient units below, then save.', 'كمّلي وحدات قياس المكوّنات الناقصة تحت، وبعدين احفظي.');
        }else if(item.status==='approved'){
            next=reviewText('This version is approved.', 'هاي النسخة معتمدة.');
        }else{
            next=reviewText('Check the saved text below, then approve this version.', 'راجعي النص المحفوظ تحت، وبعدين اعتمدي هالنسخة.');
        }
        if(!emptyTarget&&original&&!gaps.length&&!hasRecipeText(source)){
            next=reviewText('The original is ready. Go to the other language to translate it.', 'النسخة الأصلية جاهزة. انتقلي للنسخة الثانية عشان تترجميها.');
            mainButton=`<button class="btn btn-primary" type="button" data-translation-locale="${sourceLocale}">${reviewText('Go to translation','روحي للترجمة')}</button>`;
        }
        const direction=locale==='ar'?'rtl':'ltr';
        const hint=name=>hasRecipeText(item)&&gaps.includes(name)?`<small class="translation-field-hint">${reviewText('Enter recipe text, not a placeholder.','اكتبي نص الوصفة بدل النص التجريبي.')}</small>`:'';
        const canApprove=!emptyTarget&&savedReady&&item.status!=='approved';
        panel.innerHTML=`
            <div class="guided-translation-head"><h2>${targetTitle}</h2>
            <div class="translation-tabs" role="group" aria-label="${reviewText('Choose language','اختاري اللغة')}">${recipeLanguages.map(language=>`<button type="button" aria-pressed="${language===locale}" data-translation-locale="${language}">${languageName(language)}</button>`).join('')}</div></div>
            <div class="translation-command ${emptyTarget&&!canGenerate?'needs-source':''}">
                <div><strong>${reviewText('Next step','الخطوة الجاية')}</strong><p data-next-copy>${next}</p></div>${mainButton}
                <p class="translation-progress" role="status"></p><p class="translation-provider-error review-request-error" role="alert"></p>
            </div>
            ${emptyTarget&&canGenerate?`<p class="translation-disclosure">${reviewText('Translate sends the recipe text and ingredients to Groq. Nothing is published.', 'كبسة «ترجمي» بترسل نص الوصفة ومكوّناتها لـ Groq، بدون نشر.')}</p>`:''}
            ${emptyTarget?`<button class="btn btn-outline translation-manual" type="button" data-translation-action="write">${reviewText('Write the translation myself','اكتبي الترجمة بإيدك')}</button>`:''}
            <div class="guided-translation-edit" ${emptyTarget?'hidden':''}>
                <div class="translation-fields">
                    <label>${recipeFieldLabel('title')}<input class="input-field" name="title" maxlength="255" dir="${direction}" lang="${locale}" value="${esc(item.title||'')}">${hint('title')}</label>
                    <label>${recipeFieldLabel('description')}<textarea class="input-field" name="description" rows="3" maxlength="15000" dir="${direction}" lang="${locale}">${esc(item.description||'')}</textarea>${hint('description')}</label>
                    <label>${recipeFieldLabel('instructions')}<textarea class="input-field" name="instructions" rows="5" maxlength="30000" dir="${direction}" lang="${locale}">${esc(item.instructions||'')}</textarea>${hint('instructions')}</label>
                </div>
                ${lines.length?`<details class="translation-units" ${unitsMissing&&!emptyTarget&&!gaps.length?'open':''}><summary>${reviewText('Ingredient units','وحدات قياس المكوّنات')}${unitsMissing?`<small>${unitsMissing} ${reviewText('missing','ناقصة')}</small>`:''}</summary>
                    <div class="translation-lines">${lines.map(line=>`<div class="translation-line" data-line="${Number(line.id)}"><strong dir="auto">${esc(line.name || reviewText('Ingredient','مكوّن'))}</strong><span><bdi>${esc(line.quantity??'')}</bdi></span>
                        <label>${reviewText('Unit, e.g. cup','الوحدة، مثل كوب')}<input class="input-field" name="unit_label" maxlength="255" value="${esc(line.unit_label||'')}" dir="${direction}"></label>
                        <label>${reviewText('Optional note','ملاحظة اختيارية')}<input class="input-field" name="notes" maxlength="5000" value="${esc(line.notes||'')}" dir="${direction}"></label></div>`).join('')}</div></details>`:''}
                <details class="translation-advanced"><summary>${reviewText('Optional nutrition note','ملاحظة تغذية (اختياري)')}</summary><label>${reviewText('Nutrition note','ملاحظة التغذية')} <textarea class="input-field" name="nutrition_note" rows="2" maxlength="15000" dir="${direction}">${esc(item.nutrition_note||'')}</textarea></label></details>
                <input type="hidden" name="content_source" value="${esc(item.content_source||(!hasRecipeText(source)?'original':'manual'))}">
                <input type="hidden" name="source_locale" value="${item.source_translation_id&&sourceId?sourceLocale:locale}">
                <p class="translation-form-error review-request-error" role="alert"></p>
                <div class="action-links">
                    <button class="btn ${canApprove?'btn-outline':'btn-primary'}" type="submit">${reviewText('Save this version','احفظي هالنسخة')}</button>
                    ${canApprove?`<button class="btn btn-primary" type="button" data-translation-action="approve">${reviewText('Approve this version','اعتمدي هالنسخة')}</button>`:''}
                    ${canGenerate&&!emptyTarget&&hasRecipeText(item)?`<button class="btn btn-outline" type="button" data-translation-action="generate">${reviewText('Translate again','ترجمي مرة ثانية')}</button>`:''}
                </div>
            </div>`;
        const editBlock=panel.querySelector('.guided-translation-edit');
        const approveButton=panel.querySelector('[data-translation-action=approve]');
        const publishButton=host.querySelector('.review-publish-actions button');
        const initiallyPublishable=publishButton&&!publishButton.disabled;
        function showEditor(){
            editBlock.hidden=false;
            const manual=panel.querySelector('[data-translation-action=write]');
            if(manual)manual.hidden=true;
        }
        function markDirty(){
            panel.dataset.dirty='true';
            if(approveButton)approveButton.disabled=true;
            if(publishButton)publishButton.disabled=true;
        }
        panel.addEventListener('input',event=>{
            markDirty();event.target.removeAttribute('aria-invalid');
            panel.querySelector('.translation-progress').textContent=reviewText('Save your changes before continuing.','احفظي التعديلات قبل ما تكمّلي.');
        });
        const feedback = panel.querySelector('.translation-form-error');
        let busy = false;
        async function run(action) {
            if (busy) return;
            busy = true;
            const controls = [...panel.elements].filter(control=>!control.disabled);
            controls.forEach(control => { control.disabled = true; });
            clearValidation(panel, feedback);
            if(publishButton)publishButton.disabled=true;
            try { await action(); }
            catch (error) {
                if(error.errors?.content)error.errors.content=[reviewText('Fill the title, description, and cooking steps.', 'كمّلي العنوان والوصف وخطوات التحضير.')];
                if(error.errors?.ingredient_units)error.errors.ingredient_units=[reviewText('Add a unit for each ingredient.', 'اكتبي وحدة قياس لكل مكوّن.')];
                showValidation(panel, feedback, error, name => {
                    const match = name.match(/^ingredient_units\.(\d+)\.(unit_label|notes)$/);
                    if ((match||name==='ingredient_units')&&panel.querySelector('.translation-units')) panel.querySelector('.translation-units').open = true;
                    return match ? panel.querySelectorAll('.translation-line')[Number(match[1])]?.querySelector(`[name="${match[2]}"]`)
                        : panel.elements.namedItem(name);
                });
            } finally {
                controls.forEach(control => { control.disabled = false; });
                if(approveButton&&panel.dataset.dirty==='true')approveButton.disabled=true;
                if(publishButton)publishButton.disabled=!initiallyPublishable||panel.dataset.dirty==='true';
                busy = false;
            }
        }
        async function reload(nextLocale = locale, fix) {
            await renderTranslationPanel(host, recipeId, recipeData, nextLocale);
            const active=host.querySelector('.translation-editor');
            if(fix)active.elements.namedItem(fix)?.focus();
            else active.querySelector('.translation-tabs [aria-pressed=true]')?.focus();
        }
        async function refreshAfterWrite() {
            panel.dataset.dirty = 'false';
            try { await reload(); }
            catch {
                feedback.textContent = reviewText('Saved. Reload the page to see the latest review state.',
                    'انحفظ التغيير. حدّثي الصفحة لتشوفي حالة المراجعة الجديدة.');
            }
        }
        const endpoint = `/admin/recipes/${recipeId}/translations/${locale}`;
        panel.addEventListener('submit', event => {
            event.preventDefault();
            if(busy||editBlock.hidden)return;
            const invalid=Object.keys(recipeTextFields).filter(key=>!meaningfulRecipeText(panel.elements.namedItem(key).value));
            if(invalid.length){
                feedback.textContent=reviewText('Complete these fields: ','كمّلي هالحقول: ')+fieldsList(invalid)+'.';
                invalid.forEach(key=>panel.elements.namedItem(key).setAttribute('aria-invalid','true'));
                panel.elements.namedItem(invalid[0]).focus();return;
            }
            const chosenSource = panel.elements.source_locale.value;
            const payload = {
                title:panel.elements.title.value, description:panel.elements.description.value,
                instructions:panel.elements.instructions.value, nutrition_note:panel.elements.nutrition_note.value,
                content_source:panel.elements.content_source.value, source_locale:chosenSource,
                source_translation_id:chosenSource === locale ? null : sourceId || null,
                ingredient_units:[...panel.querySelectorAll('.translation-line')].map(line => ({
                    recipe_ingredient_id:Number(line.dataset.line), unit_label:line.querySelector('[name="unit_label"]').value,
                    notes:line.querySelector('[name="notes"]').value,
                })),
            };
            void run(async () => {
                try { await api.put(endpoint, payload); }
                catch (error) {
                    if (error.status !== 409) throw error;
                    if (!await window.confirmDialog(reviewText('This changes existing translated text or ingredient labels. Save and mark it for review?','رح يتغيّر نص الترجمة أو وحدات المكوّنات. تحفظي التغيير وترجعي النسخة للمراجعة؟'))) return;
                    await api.put(endpoint, {...payload, confirm_overwrite:true});
                }
                notify(t('Translation saved.'));
                await refreshAfterWrite();
            });
        });
        panel.addEventListener('click', event => {
            const languageButton=event.target.closest('[data-translation-locale]');
            const language=languageButton?.dataset.translationLocale;
            const action = event.target.closest('[data-translation-action]')?.dataset.translationAction;
            if (language === locale || (!language && !action)) return;
            if(action==='write'){showEditor();panel.elements.title.focus();return;}
            void run(async () => {
                if (language) {
                    if (panel.dataset.dirty === 'true' && !await window.confirmDialog(reviewText('Discard unsaved translation edits?','بدك تتركي تعديلات الترجمة بدون حفظ؟'))) return;
                    await reload(language,languageButton.hasAttribute('data-fix-source')?sourceGaps[0]:null);
                    return;
                }
                if (action === 'generate') {
                    const hasContent = ['title','description','instructions'].some(name => panel.elements[name].value.trim());
                    if (hasContent && !await window.confirmDialog(reviewText('Generate a new preview for this language? Existing saved content will not be changed until you review and save.','تجهّزي مسودة جديدة؟ النسخة المحفوظة ما رح تتغيّر إلا إذا حفظتيها.'))) return;
                    if (!canGenerate) return;
                    const progress = panel.querySelector('.translation-progress');
                    const providerError = panel.querySelector('.translation-provider-error');
                    providerError.textContent = '';
                    progress.textContent = reviewText('Preparing the draft…','عم نجهّز المسودة…');
                    let proposal;
                    try { ({proposal} = await api.post(endpoint + '/generate', {source_locale:sourceLocale})); }
                    catch (error) {
                        providerError.textContent=translationIssue(error);
                        await recipeNotice(providerError.textContent);
                        return;
                    } finally { progress.textContent = ''; }
                    for (const name of ['title','description','instructions','nutrition_note']) panel.elements[name].value = proposal[name] ?? '';
                    panel.elements.content_source.value = 'AI';
                    panel.elements.source_locale.value = sourceLocale;
                    (proposal.ingredient_units || []).forEach(unit => {
                        const line = panel.querySelector(`.translation-line[data-line="${unit.recipe_ingredient_id}"]`);
                        if (!line) return;
                        line.querySelector('[name="unit_label"]').value = unit.unit_label ?? '';
                        line.querySelector('[name="notes"]').value = unit.notes ?? '';
                    });
                    showEditor();markDirty();
                    panel.querySelector('[data-next-copy]').textContent=reviewText('Read the draft below and fix anything that looks wrong before saving.','اقرئي المسودة تحت، وعدّلي أي إشي غلط قبل الحفظ.');
                    panel.querySelector('.translation-progress').textContent = reviewText('Draft ready. Check it, then save.', 'المسودة جاهزة. راجعيها وبعدين احفظي.');
                    requestAnimationFrame(()=>panel.elements.title.focus());
                    const draftBadge = panel.querySelector('.detail-title > .status-badge');
                    if (draftBadge) {
                        draftBadge.dataset.noTranslate = '';
                        draftBadge.textContent = reviewText('Unsaved draft', 'مسودة غير محفوظة');
                    }
                    return;
                }
                if (panel.dataset.dirty === 'true') {
                    feedback.textContent = reviewText('Save the translation changes before continuing.', 'احفظي تعديلات الترجمة قبل المتابعة.');
                    return;
                }
                if(action!=='approve'||!savedReady)return;
                if(!await window.confirmDialog(reviewText('Did you check this version? This does not publish the recipe.', 'راجعتي النص وكل إشي صح؟ الاعتماد لحاله ما بنشر الوصفة.'),
                    {title:reviewText('Approve this version?','اعتماد النسخة؟'),confirmLabel:reviewText('Approve','اعتماد')}))return;
                if(item.status!=='pending_review'){
                    await api.post(endpoint+'/submit',{});
                    item.status='pending_review';
                }
                await api.post(endpoint+'/approve',{});
                notify(reviewText('Version approved.','انعتمدت النسخة.'));
                await refreshAfterWrite();
            });
        });
        host.querySelector('.translation-management')?.remove();const box=document.createElement('section');box.className='detail-card translation-management';box.append(panel);host.querySelector('.recipe-editor-layout').prepend(box);
    }
    async function userDetail(){
        const host=document.getElementById('userDetail');const id=new URLSearchParams(location.search).get('id');if(!id){setDetailError(host,'No user was selected. Return to user management and choose View profile.');return;}
        const {user:u}=await api.get(`/admin/users/${encodeURIComponent(id)}`);document.title=`${u.name} | Tabkha Admin`;
        const profile=u.profile||{};const details=[['Name',u.name],['Email',u.email],['Phone',u.phone],['Date of birth',u.date_of_birth],['Gender',u.gender],['Status',u.status],['Joined',u.created_at?new Date(u.created_at).toLocaleDateString():null],['Email verified',u.email_verified_at?'Yes':'No']];
        const profileFacts=[['Height',profile.height_cm==null?null:`${profile.height_cm} cm`],['Current weight',profile.current_weight==null?null:`${profile.current_weight} kg`],['Target weight',profile.target_weight==null?null:`${profile.target_weight} kg`],['Activity level',profile.activity_level],['Fitness goal',profile.fitness_goal],['Daily calorie target',profile.daily_calorie_target],['Daily water target',profile.daily_water_target==null?null:`${profile.daily_water_target} ml`]];
        host.innerHTML=`<div class="detail-title"><div><span class="section-label">Member profile</span><h1>${esc(u.name)}</h1><p>${esc(u.email)}</p></div><span class="status-badge status-${u.status==='active'?'active':u.status==='warned'?'pending':'suspended'}">${esc(u.status)}</span></div><section class="detail-card"><h2>Account details</h2><div class="detail-facts">${details.map(([label,value])=>`<span><b>${esc(label)}</b>${displayValue(value)}</span>`).join('')}</div></section><section class="detail-card"><h2>Health profile</h2><div class="detail-facts">${profileFacts.map(([label,value])=>`<span><b>${esc(label)}</b>${displayValue(value)}</span>`).join('')}</div></section><div class="detail-columns"><section class="detail-card"><h2>Allergies</h2><ul>${(u.allergies||[]).map(x=>`<li>${esc(localValue(x)||t('Translation unavailable'))}${x.severity?` · ${esc(x.severity)}`:''}</li>`).join('')||'<li>None recorded</li>'}</ul></section><section class="detail-card"><h2>Dietary preferences</h2><ul>${(u.dietary_preferences||[]).map(x=>`<li>${esc(localValue(x)||t('Translation unavailable'))}</li>`).join('')||'<li>None recorded</li>'}</ul></section></div><section class="detail-card"><h2>Activity summary</h2><p>${esc(u.saved_recipes_count)} saved recipes · ${esc(u.ratings_count??(u.ratings||[]).length)} ratings</p><ul>${(u.ratings||[]).map(x=>`<li>${esc(x.recipe||'Recipe')} · ${esc(x.rating)}/5${x.review?` — ${esc(x.review)}`:''}</li>`).join('')||'<li>No ratings yet</li>'}</ul></section>`;
    }
    let recipeLookups=null, editingRecipe=null;
    const composerCopy = (en, ar) => reviewText(en, ar, recipeLookupLocale);
    const ingredientUnits = [['g','غرام'], ['kg','كيلوغرام'], ['ml','مل'], ['l','لتر'],
        ['piece','حبّة'], ['cup','كوب'], ['tbsp','ملعقة كبيرة'], ['tsp','ملعقة صغيرة']];
    function field(name, label, type = 'text', required = true) {
        const attrs = {
            title:'maxlength="255"', description:'maxlength="15000" rows="2"',
            instructions:'maxlength="15000" rows="4"', servings:'min="1" step="1"',
            preparation_time:'min="0" step="1"', cooking_time:'min="0" step="1"',
        };
        const common = `data-recipe-field="${name}" class="input-field" ${required ? 'required' : ''} ${attrs[name] || (type === 'number' ? 'min="0" step="any" max="999999.99"' : '')}`;
        return `<label class="api-form-field">${label}${type === 'textarea' ? `<textarea ${common}></textarea>` : `<input type="${type}" ${common}>`}</label>`;
    }
    let recipeLookupLocale = null;
    async function prepareRecipeEditor() {
        const locale = window.SahteinLang?.getLanguage?.() || 'ar';
        if (!recipeLookups || recipeLookupLocale !== locale) {
            recipeLookups = await api.get(`/admin/lookups?locale=${locale}`);
            recipeLookupLocale = locale;
        }
        recipeLookups.ingredients ||= [];
        const modal = document.getElementById('recipeModal');
        const body = modal.querySelector('.composer-scroll');
        const c = composerCopy;
        modal.dir = locale === 'ar' ? 'rtl' : 'ltr';
        modal.querySelector('.modal-close').ariaLabel = c('Close recipe form', 'إغلاق نموذج الوصفة');
        modal.querySelector('.composer-footer .btn-outline').textContent = c('Cancel','إلغاء');
        modal.querySelector('[data-composer-kicker]').textContent = c('Recipe management','إدارة الوصفات');
        const sectionTitle = (number, title, subtitle) => `<div class="composer-section-title"><span aria-hidden="true">${number}</span><div><h3>${title}</h3><p>${subtitle}</p></div></div>`;
        const links = [['basics',c('Details','التفاصيل')],['ingredients',c('Ingredients','المكوّنات')],['steps',c('Steps','الخطوات')]];
        body.innerHTML = `<nav class="composer-nav" aria-label="${c('Recipe sections','أقسام الوصفة')}">${links.map(([id,label],i)=>`<button type="button" data-composer-jump="${id}"><span aria-hidden="true">${i+1}</span>${label}</button>`).join('')}</nav>
            <section class="composer-section" data-composer-section="basics" tabindex="-1">
            ${sectionTitle(1,c('Recipe details','تفاصيل الوصفة'),c('Give the recipe a name, category and serving size.','ابدئي بالاسم والفئة وعدد الحصص.'))}
            <div class="api-form-grid">
            ${field('title',c('Recipe name','اسم الوصفة'))}
            <label class="api-form-field">${c('Category','الفئة')}<select data-recipe-field="category_id" class="input-field" required><option value="">${c('Choose a category','اختاري فئة')}</option>${(recipeLookups.categories||[]).map(x=>`<option value="${Number(x.id)}">${esc(x.name || c('Name unavailable','الاسم غير متاح'))}</option>`).join('')}</select></label>
            <div class="composer-wide">${field('description',c('Short description','وصف قصير'),'textarea')}</div>
            <div class="composer-numbers">${field('preparation_time',c('Prep (min)','التحضير (دقيقة)'),'number')}${field('cooking_time',c('Cook (min)','الطهي (دقيقة)'),'number')}${field('servings',c('Servings','عدد الحصص'),'number')}</div>
            </div></section>
            <section class="composer-section api-ingredients-editor" data-composer-section="ingredients" tabindex="-1">
            ${sectionTitle(2,c('Ingredients','المكوّنات'),c('Pick an ingredient and enter its amount for the whole recipe.','اختاري المكوّن وحدّدي كميته لكامل الوصفة.'))}
            <div id="apiIngredientRows"></div>
            <button type="button" class="btn btn-sm btn-outline" id="apiAddIngredient">+ ${c('Add another ingredient','إضافة مكوّن آخر')}</button>
            <div data-ingredient-added role="status"></div></section>
            <section class="composer-section" data-composer-section="steps" tabindex="-1">
            ${sectionTitle(3,c('Cooking steps','طريقة التحضير'),c('Write one step per line.','اكتبي كل خطوة بسطر لحالها.'))}
            ${field('instructions',c('Instructions','الخطوات'),'textarea')}</section>
            <details class="composer-optional"><summary>${c('More details (optional)','تفاصيل إضافية (اختياري)')}</summary>
            <div class="api-form-grid">
            <label class="api-form-field">${c('Difficulty','الصعوبة')}<select data-recipe-field="difficulty" class="input-field"><option value="easy">${c('Easy','سهلة')}</option><option value="medium">${c('Medium','متوسطة')}</option><option value="hard">${c('Hard','صعبة')}</option></select></label>
            ${field('source_url',c('Source link','رابط المصدر'),'url',false)}${field('video_url',c('Video link','رابط الفيديو'),'url',false)}</div>
            <div class="api-checkbox-groups">${[['tag_ids',c('Recipe labels','تصنيفات الوصفة'),recipeLookups.tags],['meal_type_ids',c('Meal types','نوع الوجبة'),recipeLookups.meal_types],['dietary_preference_ids',c('Dietary preferences','التفضيلات الغذائية'),recipeLookups.dietary_preferences]].map(([key,title,list])=>`<fieldset><legend>${title}</legend>${(list||[]).filter(x=>x.slug!=='dataset-import').map(x=>`<label><input type="checkbox" data-recipe-list="${key}" value="${Number(x.id)}"> ${esc(x.name || c('Name unavailable','الاسم غير متاح'))}</label>`).join('')}</fieldset>`).join('')}</div></details>
            <details class="composer-optional"><summary>${c('Nutrition per serving (optional)','القيم الغذائية لكل حصة (اختياري)')}</summary>
            <p>${c('Use known values only. Leave unknown values blank.','دخّلي القيم المعروفة بس. إذا ما عندك القيمة، اتركيها فاضية.')}</p>
            <div class="api-form-grid">${Object.entries(nutrientLabels).map(([key,[en,ar]])=>field(key+'_per_serving',c(en,ar),'number',false)).join('')}</div></details>`;
        body.querySelectorAll('[data-composer-jump]').forEach(button=>button.onclick=()=>{
            const target=body.querySelector(`[data-composer-section="${button.dataset.composerJump}"]`);
            target.focus({preventScroll:true}); target.scrollIntoView({block:'start'});
        });
        body.querySelector('#apiAddIngredient').onclick=()=>appendIngredientRow().querySelector('[data-ingredient-search]').focus();
    }
    function normalizeIngredient(value) {
        return String(value || '').normalize('NFKD').replace(/\p{M}/gu,'').replace(/[أإآٱ]/g,'ا')
            .replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ـ/g,'').toLowerCase().trim();
    }
    function appendIngredientRow(value = {}) {
        const holder = document.getElementById('apiIngredientRows');
        const row = document.createElement('div');
        const c = composerCopy;
        row.className = 'recipe-review-row composer-ingredient';
        const current = () => (recipeLookups.ingredients||[]).find(i=>String(i.id)===id.value);
        row.innerHTML = `<div class="ingredient-row-top">
            <label>${c('Ingredient','المكوّن')}<input class="input-field" type="search" data-ingredient-search autocomplete="off" dir="${recipeLookupLocale==='ar'?'rtl':'ltr'}" placeholder="${c('Search by ingredient name','ابحثي باسم المكوّن')}"></label>
            <input type="hidden" data-ingredient="ingredient_id">
            <button type="button" class="ingredient-remove btn btn-sm btn-outline">${c('Remove','إزالة')}</button></div>
            <div class="ingredient-results" hidden><div data-ingredient-options></div><button type="button" class="ingredient-new btn btn-outline">+ ${c('Create a new ingredient','إنشاء مكوّن جديد')}</button></div>
            <div class="ingredient-measures">
            <label>${c('Quantity','الكمية')}<input class="input-field" data-ingredient="quantity" type="number" min="0.01" step="any" required></label>
            <label>${c('Unit','الوحدة')}<select class="input-field" data-ingredient="unit" required></select></label>
            <label>${c('Weight in g (optional)','الوزن بالغرام (اختياري)')}<input class="input-field" data-ingredient="quantity_grams" type="number" min="0.01" step="any"></label></div>
            <div class="ingredient-inline" hidden></div>`;
        const search=row.querySelector('[data-ingredient-search]'), id=row.querySelector('[data-ingredient="ingredient_id"]');
        const unit=row.querySelector('[data-ingredient="unit"]'), qty=row.querySelector('[data-ingredient="quantity"]');
        const grams=row.querySelector('[data-ingredient="quantity_grams"]'), results=row.querySelector('.ingredient-results');
        const inline=row.querySelector('.ingredient-inline');
        const unitName = code => {
            const pair = ingredientUnits.find(([key])=>key===code);
            return pair ? c(pair[0],pair[1]) : code;
        };
        function setUnit(code) {
            unit.replaceChildren(...ingredientUnits.map(([key])=>new Option(unitName(key),key)));
            if (![...unit.options].some(option=>option.value===code)) unit.add(new Option(code,code));
            unit.value=code;
        }
        function choose(item, preserveMeasures = false) {
            id.value=item.id;
            search.value=item.name || c('Name unavailable','الاسم غير متاح');
            search.setCustomValidity('');
            results.hidden=true;
            if (!preserveMeasures) { setUnit(item.default_unit || 'g'); grams.value=''; }
        }
        function drawResults() {
            if (!inline.hidden) return;
            const query=normalizeIngredient(search.value);
            if(!query || id.value){results.hidden=true;return;}
            const matches=recipeLookups.ingredients.filter(item=>item.name && normalizeIngredient(item.name).includes(query));
            const list=row.querySelector('[data-ingredient-options]');
            list.replaceChildren(...matches.slice(0,8).map(item=>{
                const button=document.createElement('button');button.type='button';button.textContent=item.name;
                button.onclick=()=>{choose(item);qty.focus();};
                return button;
            }));
            if (!matches.length || matches.length>8) {
                const hint=document.createElement('p');
                hint.textContent=matches.length ? c('Keep typing to narrow the results.','كمّلي كتابة الاسم لتضييق النتائج.') : c('No matching ingredient. You can create it below.','ما لقينا مكوّن بهالاسم. بتقدري تضيفيه هون.');
                list.append(hint);
            }
            results.hidden=false;
        }
        function validateSelection() {
            search.setCustomValidity(current() ? '' : c('Choose an ingredient from the list or create it first.','اختاري مكوّن من النتائج أو أنشئيه أول.'));
        }
        id.value=value.ingredient_id??'';
        setUnit(value.unit || current()?.default_unit || 'g');
        qty.value=value.quantity??1;
        grams.value=value.quantity_grams??'';
        if (current()) choose(current(),true);
        else if(value.ingredient_id){
            const fallback={id:value.ingredient_id,name:value.ingredient?.name || c('Name unavailable','الاسم غير متاح'),default_unit:value.unit};
            recipeLookups.ingredients.push(fallback);choose(fallback,true);
        }
        search.addEventListener('focus',()=>{if(!id.value)drawResults();});
        search.addEventListener('click',drawResults);
        search.addEventListener('input',()=>{id.value='';validateSelection();drawResults();});
        search.addEventListener('keydown',event=>{
            if (event.key==='ArrowDown' && !results.hidden) {event.preventDefault(); results.querySelector('button')?.focus();}
            if (event.key==='Enter' && !results.hidden) {event.preventDefault();results.querySelector('[data-ingredient-options] button')?.click();}
        });
        row.addEventListener('focusout',event=>{if(!row.contains(event.relatedTarget))results.hidden=true;});
        row.querySelector('.ingredient-remove').onclick=()=>{
            if(holder.children.length>1){row.remove();document.getElementById('apiAddIngredient')?.focus();}
            else {id.value='';search.value='';setUnit('g');qty.value=1;grams.value='';search.focus();drawResults();}
        };
        row.querySelector('.ingredient-new').onclick=()=>{
            results.hidden=true; inline.hidden=false;
            const typed=search.value.trim();
            inline.innerHTML=`<strong>${c('New catalog ingredient','مكوّن جديد في الدليل')}</strong>
                <p>${c('This saves to the catalog and selects it in this row.','رح ينحفظ بالدليل وينختار بهالسطر. بيانات الوصفة بتضل زي ما هي.')}</p>
                <div class="api-form-grid"><label>${c('Name','الاسم')}<input class="input-field" name="name" required maxlength="255"></label>
                <label>${c('Default unit','الوحدة الافتراضية')}<select class="input-field" name="default_unit">${ingredientUnits.map(([key])=>`<option value="${key}">${unitName(key)}</option>`).join('')}</select></label></div>
                <details><summary>${c('Nutrition per 100 g (optional)','القيم الغذائية لكل 100 غ (اختياري)')}</summary>
                <p>${c('Leave unknown values blank.','اتركي القيم المجهولة فاضية.')}</p><div class="api-form-grid">${ingredientFields().filter(f=>f.type==='number').map(f=>`<label>${f.label}<input class="input-field" name="${f.name}" type="number" min="0" step="any"></label>`).join('')}</div></details>
                <p class="review-request-error" role="alert"></p>
                <div class="ingredient-inline-actions"><button type="button" class="btn btn-outline" data-inline-cancel>${c('Cancel','إلغاء')}</button><button type="button" class="btn btn-primary" data-inline-save>${c('Save and select','احفظي واختاري')}</button></div>`;
            const name=inline.querySelector('[name="name"]'), save=inline.querySelector('[data-inline-save]');
            const cancel=inline.querySelector('[data-inline-cancel]'), feedback=inline.querySelector('[role="alert"]');
            name.value=id.value?'':typed;
            name.focus();
            cancel.onclick=()=>{inline.hidden=true;inline.replaceChildren();search.focus();drawResults();};
            save.onclick=async()=>{
                if(save.disabled)return;
                clearValidation(inline,feedback);
                const inputs=[...inline.querySelectorAll('input,select')];
                if(inputs.some(input=>!input.reportValidity()))return;
                const cleanName=name.value.trim();
                if(!cleanName){feedback.textContent=c('Enter an ingredient name.','اكتبي اسم المكوّن.');name.focus();return;}
                const existing=recipeLookups.ingredients.find(x=>normalizeIngredient(x.name)===normalizeIngredient(cleanName));
                if(existing){inline.hidden=true;inline.replaceChildren();choose(existing);qty.focus();return;}
                const payload=Object.fromEntries(inputs.map(input=>[input.name,input.type==='number'?(input.value===''?null:Number(input.value)):input.value.trim()]));
                const modal=holder.closest('#recipeModal'), submit=modal.querySelector('[data-action="save-recipe"]');
                save.disabled=cancel.disabled=submit.disabled=true; modal.dataset.saving='true';row.querySelector('.ingredient-remove').disabled=true;
                try {
                    const {ingredient}=await api.post('/admin/ingredients',{...payload,locale:recipeLookupLocale});
                    const item={id:ingredient.id,name:cleanName,default_unit:ingredient.default_unit || payload.default_unit};
                    recipeLookups.ingredients.push(item);
                    inline.hidden=true;inline.replaceChildren();
                    choose(item);qty.focus();
                    modal.querySelector('[data-ingredient-added]').textContent=c('Ingredient saved and selected.','انحفظ المكوّن وانضاف لهالسطر.');
                } catch(error) {
                    for(const input of inputs) if(input.closest('details') && error.errors?.[input.name])input.closest('details').open=true;
                    showValidation(inline,feedback,error,key=>inputs.find(input=>input.name===key));
                } finally {save.disabled=cancel.disabled=submit.disabled=false;delete modal.dataset.saving;row.querySelector('.ingredient-remove').disabled=false;}
            };
        };
        row.validateSelection=validateSelection;
        holder.append(row);
        return row;
    }
    let composerOpening=false;
    function showRecipeModal(recipe = null) {
        if (composerOpening) return;
        composerOpening=true;
        const opener=document.activeElement;
        editingRecipe=recipe?.id||null;
        prepareRecipeEditor().then(()=>{
            const modal=document.getElementById('recipeModal');
            modal.recipeOpener=opener;
            modal.querySelectorAll('[data-recipe-field]').forEach(input=>{
                const key=input.dataset.recipeField;
                const initial={difficulty:'medium',servings:2,preparation_time:0,cooking_time:0};
                input.value=recipe?.[key]??initial[key]??'';
            });
            const rows=document.getElementById('apiIngredientRows');
            (recipe?.ingredients?.length ? recipe.ingredients : [{}]).forEach(appendIngredientRow);
            modal.querySelectorAll('[data-recipe-list]').forEach(input=>{
                const entries={tag_ids:recipe?.tags,meal_type_ids:recipe?.meal_types,dietary_preference_ids:recipe?.dietary_preferences}[input.dataset.recipeList]||[];
                input.checked=entries.some(item=>String(item.id)===input.value);
            });
            const visibleTags=new Set([...modal.querySelectorAll('[data-recipe-list="tag_ids"]')].map(input=>Number(input.value)));
            modal.recipeHiddenTagIds=(recipe?.tags||[]).map(tag=>Number(tag.id)).filter(id=>!visibleTags.has(id));
            modal.querySelector('[data-composer-intro]').textContent=recipe
                ? composerCopy('Edit the recipe in the current language.','عدّلي الوصفة باللغة الحالية.')
                : composerCopy('Save one language first, then choose Translate on the next page.','احفظي الوصفة بلغة واحدة، وبالصفحة اللي بعدها اكبسِي «ترجمي».');
            modal.querySelector('[data-action="save-recipe"]').textContent=recipe
                ? composerCopy('Save changes','حفظ التعديلات') : composerCopy('Save draft','حفظ كمسودة');
            modal.querySelector('#recipeModalTitle').textContent=recipe
                ? composerCopy('Edit recipe','تعديل الوصفة') : composerCopy('New recipe','وصفة جديدة');
            modal.querySelector('.composer-footer .review-request-error').textContent='';
            modal.classList.add('active');
            modal.querySelector('.composer-scroll').scrollTop=0;
            modal.querySelector('[data-recipe-field="title"]').focus({preventScroll:true});
        }).catch(error=>notify(error.message,true)).finally(()=>{composerOpening=false;});
    }
    async function saveRecipe() {
        const modal=document.getElementById('recipeModal'),submit=modal.querySelector('[data-action="save-recipe"]');
        if(submit.disabled)return;
        const fields=[...modal.querySelectorAll('[data-recipe-field]')], rows=[...modal.querySelectorAll('.recipe-review-row')];
        const feedback=modal.querySelector('.composer-footer .review-request-error');
        clearValidation(modal,feedback);
        const unfinished=modal.querySelector('.ingredient-inline:not([hidden])');
        if(unfinished){
            feedback.textContent=composerCopy('Save or cancel the new ingredient first.','احفظي المكوّن الجديد أو الغي إضافته أول.');
            unfinished.querySelector('[name="name"]').focus();
            return;
        }
        const chosen=new Set();
        rows.forEach(row=>{
            row.validateSelection();
            const id=row.querySelector('[data-ingredient="ingredient_id"]').value;
            if(id && chosen.has(id))row.querySelector('[data-ingredient-search]').setCustomValidity(
                composerCopy('This ingredient is already in the recipe. Adjust the first row instead.',
                    'هالمكوّن موجود بالوصفة. عدّلي كميته بالسطر الأول بدل تكراره.'));
            if(id)chosen.add(id);
        });
        const controls=[...fields, ...rows.flatMap(row=>[...row.querySelectorAll('[data-ingredient-search], [data-ingredient]:not([type="hidden"])')])];
        const invalid=controls.find(input=>!input.checkValidity());
        if(invalid){
            if(invalid.closest('details'))invalid.closest('details').open=true;
            const custom=invalid.validity.customError;
            const message=custom?invalid.validationMessage:composerCopy('Check the required field highlighted in the form.','في حقل ناقص أو قيمته مش صحيحة. راجعي الحقل المحدّد.');
            invalid.setAttribute('aria-invalid','true');invalid.addEventListener('input',()=>invalid.removeAttribute('aria-invalid'),{once:true});
            await recipeNotice(message);
            invalid.focus();
            return;
        }
        const payload={locale:recipeLookupLocale};
        for(const input of fields){
            const key=input.dataset.recipeField;
            payload[key]=input.type==='number'||key==='category_id'
                ? (input.value===''?null:Number(input.value)) : (input.value.trim() || (input.type==='url'?null:''));
        }
        payload.ingredients=rows.map(row=>{
            const get=name=>row.querySelector(`[data-ingredient="${name}"]`).value.trim();
            const unit=get('unit'), quantity=Number(get('quantity')), grams=get('quantity_grams');
            return {ingredient_id:Number(get('ingredient_id')), quantity, unit,
                quantity_grams:grams ? Number(grams) : (/^(g|grams?|غ|غم|غرام|جرام)$/i.test(unit)?quantity:null)};
        });
        for(const key of ['tag_ids','meal_type_ids','dietary_preference_ids']){
            payload[key]=[...modal.querySelectorAll(`[data-recipe-list="${key}"]:checked`)].map(input=>Number(input.value));
        }
        if(editingRecipe)payload.tag_ids.push(...(modal.recipeHiddenTagIds||[]));
        submit.disabled=true;modal.dataset.saving='true';
        try{
            if(editingRecipe){
                await api.put(`/admin/recipes/${editingRecipe}`,payload);
                modal.classList.remove('active');modal.recipeOpener?.focus();
                notify(composerCopy('Recipe saved.','انحفظت الوصفة.'));void load();
            }else{
                const {recipe}=await api.post('/admin/recipes',{...payload,status:'draft'});
                const target=payload.locale==='ar'?'en':'ar';
                location.assign(`admin-recipe-detail.html?id=${encodeURIComponent(recipe.id)}&version=${target}`);
            }
        }catch(error){
            showValidation(modal,feedback,error,name=>{
                const match=name.match(/^ingredients\.(\d+)\.(ingredient_id|quantity|quantity_grams|unit)$/);
                const selector=match?.[2]==='ingredient_id'?'[data-ingredient-search]':match?`[data-ingredient="${match[2]}"]`:'';
                const input=match?rows[Number(match[1])]?.querySelector(selector):fields.find(input=>input.dataset.recipeField===name);
                if(input?.closest('details'))input.closest('details').open=true;
                return input;
            });
        } finally {submit.disabled=false;delete modal.dataset.saving;}
    }
    function drawChart(id, type, labels, values, colors, emptyMessage = t('No recipe data for this chart yet.')) {
        const canvas = document.getElementById(id);
        if (!canvas) return;
        const wrapper = canvas.parentElement;
        window.Chart?.getChart?.(canvas)?.destroy();
        wrapper.parentElement.querySelectorAll('.admin-chart-empty,.admin-chart-values').forEach(node => node.remove());
        wrapper.hidden = false;
        if (!values.some(value => Number(value) > 0)) {
            const empty = document.createElement('p');
            empty.className = 'admin-chart-empty';
            empty.textContent = emptyMessage;
            wrapper.hidden = true;
            wrapper.after(empty);
            return;
        }
        const textColor = getComputedStyle(canvas).getPropertyValue('--text-muted').trim();
        const ruleColor = getComputedStyle(canvas).getPropertyValue('--border-color').trim();
        const direction = document.documentElement.dir;
        const details = document.createElement('details');
        details.className = 'admin-chart-values';
        const rows = labels.map((label, index) => `<li><span dir="auto">${esc(label)}</span><bdi>${esc(values[index])}</bdi></li>`).join('');
        details.innerHTML = `<summary>${esc(t('Chart values'))}</summary><ul>${rows}</ul>`;
        wrapper.after(details);
        if (!window.Chart) {
            wrapper.hidden = true;
            details.open = true;
            return;
        }
        const circular = type === 'doughnut';
        canvas.setAttribute('role', 'img');
        new Chart(canvas, {
            type,
            data: { labels, datasets: [{
                data: values,
                backgroundColor: circular ? colors : colors[0],
                borderColor: circular ? ruleColor : colors[0],
                borderWidth: 2,
                borderRadius: type === 'bar' ? 4 : 0,
                tension: .3
            }] },
            options: {
                responsive: true, maintainAspectRatio: false, resizeDelay: 100, animation: false,
                color: textColor,
                plugins: { legend: { display: circular, position: 'bottom', rtl: direction === 'rtl' } },
                scales: circular ? {} : {
                    x: { grid: { display: false } },
                    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: ruleColor } }
                }
            }
        });
    }
    function initEngagement() {
        const host = document.getElementById('engagementReport');
        if (!host || host.dataset.ready) return;
        host.dataset.ready = '1';
        const $ = id => document.getElementById(id);
        const strings = {
            kicker:['Member insights','تحليل المستخدمين'],demo:['Demo data','بيانات تجريبية'],title:['User engagement','تفاعل المستخدمين'],
            seven:['7 days','٧ أيام'],thirty:['30 days','٣٠ يومًا'],
            engaged:['Engaged members','المستخدمون المتفاعلون'],engagedHint:['Used at least one tracked feature','استخدموا ميزة مسجّلة واحدة على الأقل'],
            repeat:['Repeat members','المستخدمون العائدون'],repeatHint:['Recorded activity on 2+ days','سجّلوا نشاطًا في يومين أو أكثر'],
            new:['New members','المستخدمون الجدد'],plus:['Active Plus now','اشتراكات بلس النشطة'],
            plusHint:['Includes demo trials and test plans','يشمل التجارب والاشتراكات الاختبارية'],
            trend:['Members who recorded activity','المستخدمون المتفاعلون يوميًا'],trendHint:['Distinct members per day; not page visits.','عدد المستخدمين المختلفين يوميًا، وليس عدد زيارات الموقع.'],
            adoption:['Feature usage','استخدام الميزات'],adoptionHint:['Unique members · recorded actions','مستخدمون مختلفون · عمليات مسجّلة'],
            privacy:['Based on saved records, not browsing history. Deleted records no longer count; journal content, calories and personal health details are never included. Dates use UTC.',
                'الملخّص من السجلات المحفوظة وليس سجل التصفح. السجلات المحذوفة لا تُحتسب، ولا يتضمن التقرير المذكرات أو السعرات أو التفاصيل الصحية الشخصية. التواريخ بالتوقيت العالمي UTC.'],
            food:['Meals logged','تسجيل الوجبات'],water:['Water logs','تسجيل الماء'],fasting:['Fasting sessions','جلسات الصيام'],
            planner:['Planned meals','تخطيط الوجبات'],journal:['Daily check-ins','التسجيلات اليومية'],photo:['Photo scans','تحليل صور الطعام'],
            favorites:['Saved recipes','حفظ الوصفات'],reviews:['Reviews','التقييمات'],community:['Community posts','منشورات المجتمع'],replies:['Community replies','ردود المجتمع'],
        };
        const label = key => reviewText(...strings[key]);
        const number = value => value == null ? '—' : reviewNumber(value, window.SahteinLang?.getLanguage() || 'ar');
        let report = null, selected = 7, loading = false, sequence = 0, failed = false;

        function paint() {
            host.querySelectorAll('[data-eng]').forEach(node => node.textContent = label(node.dataset.eng));
            host.querySelectorAll('[data-eng-days]').forEach(button => {
                button.setAttribute('aria-pressed',String(Number(button.dataset.engDays) === selected));
                button.disabled = loading;
            });
            host.querySelector('.engagement-filter').setAttribute('aria-label',reviewText('Reporting period','فترة التقرير'));
            host.querySelectorAll('[data-eng-stat]').forEach(node => node.textContent = number(report?.stats[node.dataset.engStat]));
            $('engagementOnboarding').textContent = report?.stats.new_members_onboarded == null ? '—' :
                number(report.stats.new_members_onboarded)+' / '+number(report.stats.new_members)+reviewText(' set up preferences',' أكملوا إعداد التفضيلات');
            $('engagementPeriod').textContent = report ? report.from+' – '+report.to+' · UTC'+(report.is_demo?' · '+label('demo'):'') : '';
            const features = $('engagementFeatures');
            features.replaceChildren();
            for (const row of report?.features || []) {
                const li = document.createElement('li');
                const text = document.createElement('div'), value=document.createElement('bdi'), name=document.createElement('span'), count=document.createElement('small');
                name.textContent=label(row.feature);value.textContent=number(row.members);
                count.textContent=row.records == null ? reviewText('Unavailable','غير متاح') :
                    number(row.records)+reviewText(row.records===1?' action':' actions',' عملية');
                text.append(name,count);li.append(text,value);
                const bar=document.createElement('span');bar.className='engagement-meter';
                const fill=document.createElement('span');fill.style.width=(report.stats.engaged_members && row.members != null ? Math.min(100,row.members/report.stats.engaged_members*100) : 0)+'%';
                bar.append(fill);li.append(bar);features.append(li);
            }
            const palette=getComputedStyle(document.documentElement);
            const locale=window.SahteinLang?.getLanguage()||'ar';
            $('engagementDailyChart').setAttribute('aria-label',label('trend'));
            drawChart('engagementDailyChart','bar',(report?.daily||[]).map(row=>new Date(row.day+'T00:00:00Z').toLocaleDateString(locale,{timeZone:'UTC',month:'short',day:'numeric'})),
                (report?.daily||[]).map(row=>row.members),[palette.getPropertyValue('--accent-green').trim()],
                loading ? reviewText('Loading report…','جاري تحميل التقرير…') : failed ? reviewText('Report unavailable','التقرير غير متاح') : reviewText('No recorded member activity in this period.','لا يوجد تفاعل مسجّل في هذه الفترة.'));
            $('engagementStatus').textContent = loading ? reviewText('Loading report…','جاري تحميل التقرير…') :
                failed ? reviewText('Could not load engagement. Select the period to retry.','تعذر تحميل التقرير. اختاري الفترة لإعادة المحاولة.') :
                report?.features.some(row=>row.members==null) ? reviewText('Some features are unavailable in this database.','بعض الميزات غير متاحة في قاعدة البيانات الحالية.') : '';
        }

        async function load(days) {
            const id=++sequence;selected=days;loading=true;failed=false;report=null;paint();
            try {
                const data=await api.get('/admin/dashboard/engagement?days='+days);
                if(id===sequence) report=data;
            }catch(_){if(id===sequence) failed=true;}
            finally{if(id===sequence){loading=false;paint();}}
        }
        host.querySelectorAll('[data-eng-days]').forEach(btn=>btn.addEventListener('click',()=>load(Number(btn.dataset.engDays))));
        window.addEventListener('tabkha:language-changed',paint);
        load(selected);
    }

    async function dashboard(){
        initEngagement();
        const [d, activity]=await Promise.all([api.get('/admin/dashboard'),api.get('/admin/activity')]);
        document.querySelectorAll('[data-stat]').forEach(el=>{const key=el.dataset.stat;if(key in (d.stats||{}))el.textContent=d.stats[key]});
        const table=document.getElementById('recipesReviewTable');
        if(table){const body=table.querySelector('tbody');body.innerHTML=(d.recent_recipes||[]).map(r=>`<tr><td><strong>${esc(r.title)}</strong></td><td>${esc(r.category?.name||'')}</td><td>${esc(r.status)}</td><td>${r.created_at?new Date(r.created_at).toLocaleDateString():''}</td><td class="action-links"><a class="btn btn-sm btn-outline" href="admin-recipe-detail.html?id=${encodeURIComponent(r.id)}">View</a></td></tr>`).join('')||'<tr><td colspan="5">No recipes yet.</td></tr>';addApiControls(table)}
        const charts=d.charts||{};
        const palette = getComputedStyle(document.documentElement);
        const herb = palette.getPropertyValue('--accent-green').trim();
        const terracotta = palette.getPropertyValue('--terracotta').trim();
        const olive = palette.getPropertyValue('--olive').trim();
        const locale = window.SahteinLang?.getLanguage() || 'ar';
        drawChart('recipeStatusChart','doughnut',(charts.recipes_by_status||[]).map(x=>t(x.status)),(charts.recipes_by_status||[]).map(x=>x.total),[herb,terracotta,olive]);
        drawChart('recipeCategoryChart','bar',(charts.recipes_by_category||[]).map(x=>localValue(x)||t('Translation unavailable')),(charts.recipes_by_category||[]).map(x=>x.recipes_count),[herb]);
        drawChart('recipeDailyChart','line',(charts.recipes_by_day||[]).map(x=>new Date(x.day+'T00:00:00').toLocaleDateString(locale,{weekday:'short'})),(charts.recipes_by_day||[]).map(x=>x.total),[herb]);
        const activityList=document.getElementById('adminActivityList');
        if(activityList){const rows=activity.activities||[];activityList.innerHTML=rows.map(item=>`<li class="activity-item"><span class="activity-icon"><i class="fa-solid fa-clock-rotate-left"></i></span><div class="activity-body">${esc(item.description)}<span>${item.created_at?new Date(item.created_at).toLocaleString():''}</span></div></li>`).join('')||'<li>No activity recorded in the last 7 days.</li>';}
    }
    async function profile(){const d=await api.get('/admin/me');const admin=d.admin||{};document.querySelectorAll('[data-admin-name]').forEach(e=>e.textContent=admin.name||'');document.querySelectorAll('[data-admin-email]').forEach(e=>e.textContent=admin.email||'');const name=admin.name||'',email=admin.email||'';['adminHeroName','adminDisplayName','adminUsernameField'].forEach(id=>{const el=document.getElementById(id);if(el){if('value'in el)el.value=name;else el.textContent=name}});['adminHeroEmail','adminEmailText','adminEmailField'].forEach(id=>{const el=document.getElementById(id);if(el){if('value'in el)el.value=email;else el.textContent=email}});const created=document.getElementById('adminCreatedAt');if(created)created.textContent=admin.created_at?'Member since '+new Date(admin.created_at).toLocaleDateString():'Administrator account';const first=document.getElementById('adminFirstName'),last=document.getElementById('adminLastName');if(first)first.value=name.split(' ')[0]||'';if(last)last.value=name.split(' ').slice(1).join(' ');const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'A';['adminAvatarPreview','adminIdentityAvatar'].forEach(id=>{const el=document.getElementById(id);if(el)el.textContent=initials});}
    const aiLabel=(en,ar)=>window.SahteinLang?.isArabic()?ar:en;
    const aiNumber=value=>new Intl.NumberFormat(aiLabel('en','ar-JO')).format(value ?? 0);
    function aiText(tag,text,className){
        const node=document.createElement(tag);
        node.textContent=text;
        if(className)node.className=className;
        return node;
    }
    async function aiSettings(){
        const $=id=>document.getElementById(id);
        const select=$('promptFeature'), editor=$('promptEditor'), version=$('promptVersion'), host=$('promptHistory');
        const save=$('savePrompt'), restore=$('restoreDefaultPrompt'), status=$('promptStatus');
        const drafts=new Map();
        let features=[], current=null, versions=[], historyState='loading', busy=false, sequence=0;
        function paintControls(){
            const length=editor.value.length, valid=editor.value.trim().length>=30 && length<=12000;
            const dirty=Boolean(current && editor.value!==current.prompt);
            $('promptLength').textContent=(dirty ? aiLabel('Unsaved · ','غير محفوظ · ') : '')+aiNumber(length)+' / '+aiNumber(12000);
            save.disabled=busy || !current || !dirty || !valid;
            restore.disabled=busy || !current;
            select.disabled=busy || !current;
            editor.disabled=busy || !current;
            host.querySelectorAll('[data-restore-prompt]').forEach(button=>{
                button.disabled=busy||Number(button.dataset.restorePrompt)===Number(current?.version);
            });
        }
        function message(en,ar,error=false){
            status.textContent=aiLabel(en,ar);
            status.dataset.error=String(error);
        }
        function paint(){
            $('aiSettingsTitle').textContent=aiLabel('AI Settings','إعدادات الذكاء الاصطناعي');
            $('aiEditorHeading').textContent=aiLabel('Prompt editor','محرّر التعليمات');
            if(current){
                const saved=current.version>0;
                version.textContent=saved
                    ? aiLabel('Active version ','الإصدار النشط ')+aiNumber(current.version)
                    : aiLabel('Built-in default','النسخة الافتراضية');
                version.title=current.updated_at ? new Date(current.updated_at).toLocaleString(aiLabel('en','ar-JO')) : '';
            }else version.textContent='';
            if(historyState!=='ready'||!versions.length){
                const copy=historyState==='loading'?aiLabel('Loading versions…','عم نحمّل الإصدارات…')
                    :historyState==='error'?aiLabel('Could not load versions.','ما قدرنا نحمّل الإصدارات.')
                    :aiLabel('No saved versions yet. They’ll appear here after you save or restore a prompt.','لسه ما في إصدارات محفوظة. بتظهر هون لما تحفظي أو تستعيدي تعليمات.');
                host.replaceChildren(aiText('p',copy,'ai-history-empty'));
            } else {
                host.replaceChildren(...versions.map(item=>{
                    const row=aiText('article','','prompt-history-item');
                    const info=aiText('div','','ai-history-info');
                    const active=Number(item.version)===Number(current.version);
                    const title=aiLabel('Version ','الإصدار ')+aiNumber(item.version);
                    const action=active?aiLabel('Active','نشط')
                        :item.restored_from_version?aiLabel('Restored from ','مستعاد من ')+aiNumber(item.restored_from_version)
                        :aiLabel('Saved','محفوظ');
                    info.append(aiText('strong',title),aiText('span',action,'ai-history-tag'),
                        aiText('small',item.created_at?new Date(item.created_at).toLocaleString(aiLabel('en','ar-JO')):''));
                    const button=aiText('button',aiLabel('Restore','استعادة'),'btn btn-sm btn-outline');
                    button.type='button';button.dataset.restorePrompt=item.version;
                    row.append(info,button);return row;
                }));
            }
            paintControls();
        }
        async function loadFeature(){
            const key=select.value, ticket=++sequence;
            current=features.find(item=>item.feature===key) || features[0] || null;
            editor.value=current ? (drafts.get(current.feature) ?? current.prompt) : '';
            historyState='loading';versions=[];paint();
            if(!current)return;
            try{
                const payload=await api.get('/admin/ai-prompts/'+encodeURIComponent(current.feature)+'/history');
                if(ticket!==sequence)return;
                versions=payload.versions||[];historyState='ready';
            }catch{
                if(ticket!==sequence)return;
                historyState='error';
            }
            paint();
        }
        async function change(action,revisionNumber){
            if(!current||busy)return;
            busy=true;paintControls();
            const key=current.feature;
            const endpoint='/admin/ai-prompts/'+encodeURIComponent(key);
            const content=editor.value;
            try{
                if(action!=='save'){
                    const question=action==='default'
                        ? aiLabel('Restore the built-in default? This creates a new active version.','تستعيدي التعليمات الافتراضية؟ رح يصير إلها إصدار نشط جديد.')
                        : aiLabel('Restore version ','تستعيدي الإصدار ')+aiNumber(revisionNumber)+aiLabel(' as the new active version?',' كإصدار نشط جديد؟');
                    if(!await window.confirmDialog(question))return;
                }
                message('Saving…','عم نحفظ…');
                const saved=action==='save'?await api.put(endpoint,{prompt:content})
                    :await api.post(endpoint+(action==='default'?'/restore-default':'/restore-version'),
                        action==='default'?{}:{version:revisionNumber});
                drafts.delete(key);
                // The successful write is not repeated if the follow-up list fails.
                const refreshed=saved.active || saved.feature;
                if(refreshed?.feature===key && typeof refreshed.prompt==='string'){
                    features=features.map(item=>item.feature===key?refreshed:item);
                }else{
                    try{features=(await api.get('/admin/ai-prompts')).features||features;}
                    catch{
                        message('Saved, but the workspace could not refresh. Reload the page.','انحفظ، بس ما قدرنا نحدّث الصفحة. اعملي تحديث.',true);
                        current=null;paintControls();return;
                    }
                }
                message(action==='save'?'Prompt saved.':'New version activated.',action==='save'?'انحفظت التعليمات.':'تفعّل إصدار جديد.');
                await loadFeature();
            }catch(error){
                const invalid=error.status===422;
                message(invalid?'Check the prompt length and try again.':'Could not complete this request. Try again.',
                    invalid?'تأكّدي من طول التعليمات وجرّبي مرة ثانية.':'ما قدرنا نكمّل الطلب. جرّبي مرة ثانية.',true);
            }finally{busy=false;paintControls();}
        }
        select.addEventListener('change',()=>{message('','');loadFeature();});
        editor.addEventListener('input',()=>{
            if(!current)return;
            if(editor.value===current.prompt)drafts.delete(current.feature);
            else drafts.set(current.feature,editor.value);
            message('','');paintControls();
        });
        $('promptForm').addEventListener('submit',event=>{
            event.preventDefault();
            if(!save.disabled)change('save');
        });
        restore.addEventListener('click',()=>change('default'));
        host.addEventListener('click',event=>{
            const button=event.target.closest('[data-restore-prompt]');
            if(button&&!button.disabled)change('version',Number(button.dataset.restorePrompt));
        });
        window.addEventListener('tabkha:language-ready',paint);
        paint();
        try{
            features=(await api.get('/admin/ai-prompts')).features||[];
            if(!features.length){historyState='ready';paint();return;}
            await loadFeature();
        }catch{
            historyState='error';paint();
            message('Could not load the prompt editor. Reload to try again.','ما قدرنا نحمّل محرّر التعليمات. حدّثي الصفحة وجربي.',true);
        }
    }
    async function aiUsage(){
        const totalHost=document.getElementById('aiUsageTotals'),modeHost=document.getElementById('aiUsageModes');
        if(!totalHost||!modeHost)return;
        let data, failed=false;
        function paint(){
            if(!data){
                totalHost.textContent=failed?aiLabel('Could not load usage.','ما قدرنا نحمّل بيانات الاستخدام.'):aiLabel('Loading usage…','عم نحمّل بيانات الاستخدام…');
                return;
            }
            const totals=data.totals||{}, summary=aiText('div','','ai-usage-summary');
            const dates=[data.period_start,data.period_end].filter(Boolean).join(' – ');
            if(dates){
                const datesNode=aiText('bdi',dates);datesNode.dir='ltr';
                summary.append(aiText('span',aiLabel('Period','الفترة')+' '),datesNode);
            }
            const cards=aiText('dl','','ai-usage-metrics');
            const metrics=[
                [aiLabel('Requests','الطلبات'),aiNumber(totals.requests)],
                [aiLabel('Successful','الناجحة'),aiNumber(totals.successful)],
                [aiLabel('Failed','غير الناجحة'),aiNumber(totals.failed)],
                [aiLabel('Tokens','الرموز'),aiNumber(totals.total_tokens)],
                [aiLabel('Estimated cost','التكلفة التقديرية'),totals.estimated_cost==null?aiLabel('Not configured','غير مضبوطة'):Number(totals.estimated_cost).toFixed(4)],
            ];
            metrics.forEach(([label,value])=>{
                const tile=aiText('div','','ai-usage-metric');
                tile.append(aiText('dt',label),aiText('dd',value));cards.append(tile);
            });
            totalHost.replaceChildren(summary,cards);
            const modes=data.by_mode||[];
            modeHost.replaceChildren(...modes.map(item=>{
                const section=aiText('article','','ai-usage-mode');
                const mode=item.mode==='describe'?aiLabel('Describe what you want','صفي شو بدك'):aiLabel('Use my ingredients','استخدمي مكوّناتي');
                const summary=[aiLabel('Requests: ','الطلبات: ')+aiNumber(item.requests),aiLabel('Successful: ','الناجحة: ')+aiNumber(item.successful),aiLabel('Tokens: ','الرموز: ')+aiNumber(item.total_tokens)].join(' · ');
                section.append(aiText('h3',mode),aiText('p',summary));return section;
            }));
            if(!modes.length)modeHost.append(aiText('p',aiLabel('No generation usage recorded yet.','لسه ما تم تسجيل استخدام لمنشئ الوصفات.'),'text-muted'));
        }
        paint();
        window.addEventListener('tabkha:language-ready',paint);
        try{data=await api.get('/admin/ai-usage');}catch{failed=true;}
        paint();
    }
    let aiRecipeRequest=0;
    async function aiRecipes(){
        const call=++aiRecipeRequest, table=document.getElementById('aiRecipeTable');
        if(!table)return;
        const filter=document.getElementById('aiStatusFilter');
        const p=new URLSearchParams({page:String(currentPage),source_type:'ai'});
        if(filter.value)p.set('status',filter.value);
        const result=await api.get('/admin/recipes?'+p);
        if(call!==aiRecipeRequest)return;
        const rows=result.data||[], container=table.closest('.table-container'), empty=document.getElementById('aiRecipeEmpty');
        const pageLocale=window.SahteinLang?.getLanguage?.()||'ar';
        const heading=document.getElementById('aiListHeading');
        heading.firstElementChild.textContent=reviewText('Generated recipes','الوصفات المنشأة');
        const filterLabel=filter.closest('label')?.querySelector('span');
        if(filterLabel)filterLabel.textContent=reviewText('Status','الحالة');
        const filterOptions=[
            ['',reviewText('All statuses','كل الحالات')],
            ['draft',reviewText('Draft','مسودة')],
            ['published',reviewText('Published','منشورة')],
        ];
        filterOptions.forEach(([value,name])=>{
            const option=[...filter.options].find(item=>item.value===value);
            if(option)option.textContent=name;
        });
        const dates=new Intl.DateTimeFormat(pageLocale,{year:'numeric',month:'short',day:'numeric'});
        document.getElementById('aiRecipeCount').textContent=new Intl.NumberFormat(pageLocale).format(result.total||0);
        const exportButton=document.querySelector('[data-action="export-ai-report"]');
        exportButton.disabled=!rows.length;exportButton.hidden=!rows.length;
        table.hidden=!rows.length;empty.hidden=Boolean(rows.length);
        if(!rows.length){
            empty.querySelector('h3').textContent=filter.value
                ?reviewText('No results for this status','ما في وصفات بهالحالة')
                :reviewText('No generated recipes yet','لسّا ما في وصفات منشأة');
            empty.querySelector('p').textContent=filter.value
                ?reviewText('Show all statuses to see the other recipes.','اعرضي كل الحالات عشان تشوفي باقي الوصفات.')
                :reviewText('There are no generated drafts waiting for review.','ما في مسودات من هالنوع بانتظار المراجعة حاليًا.');
            const reset=empty.querySelector('button');
            reset.hidden=!filter.value;
            reset.textContent=reviewText('Show all statuses','عرض كل الحالات');
            reset.onclick=()=>{filter.value='';currentPage=1;void load();};
        }
        const labels={name:reviewText('Recipe','الوصفة'),date:reviewText('Created','تاريخ الإنشاء'),
            state:reviewText('Status','الحالة'),action:reviewText('Actions','الإجراءات')};
        table.tHead.innerHTML=`<tr role="row">${Object.values(labels).map(label=>`<th scope="col">${label}</th>`).join('')}</tr>`;
        table.tBodies[0].innerHTML=rows.map(recipe=>{
            const id=Number(recipe.id), published=recipe.status==='published', date=new Date(recipe.created_at);
            return `<tr role="row"><th scope="row" role="rowheader"><bdi>${esc(localValue(recipe,'title')||reviewText('Untitled recipe','وصفة بدون عنوان'))}</bdi></th>
                <td role="cell" data-label="${labels.date}">${recipe.created_at&&!Number.isNaN(date.getTime())?esc(dates.format(date)):'—'}</td>
                <td role="cell" data-label="${labels.state}"><span class="status-badge ${published?'status-active':'status-draft'}">${published?reviewText('Published','منشورة'):reviewText('Draft','مسودة')}</span></td>
                <td role="cell" class="catalog-row-actions" data-label="${labels.action}"><div class="action-links"><a class="btn btn-sm btn-outline" href="admin-recipe-detail.html?id=${id}">${reviewText('Review recipe','مراجعة الوصفة')}</a>${published?`<button type="button" data-id="${id}" data-ai-status="draft">${reviewText('Unpublish','إلغاء النشر')}</button>`:''}</div></td></tr>`;
        }).join('');
        if(rows.length&&result.last_page>1)pager(container,result);
        else document.getElementById('apiPagination')?.remove();
    }

    let taxType='tags', taxEditId=null, taxRequest=0, taxTimer;
    const taxSlug=value=>value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'');
    async function taxonomies() {
        const table=document.getElementById('taxTable');
        if(!table)return;
        const tag=taxType==='tags', call=++taxRequest;
        const labels={name:reviewText('Name','الاسم'),count:tag?reviewText('Recipes','الوصفات'):reviewText('Users','المستخدمون'),status:reviewText('Status','الحالة'),actions:reviewText('Actions','الإجراءات')};
        const params=new URLSearchParams({page:String(currentPage)});
        const search=document.getElementById('taxSearch').value.trim(),status=document.getElementById('taxStatus').value;
        if(search)params.set('search',search);
        if(status!=='')params.set('is_active',status);
        if(tag)params.set('hide_import_marker','1');
        document.querySelectorAll('[data-tax-type]').forEach(button=>{
            if(button.dataset.taxType==='tags')button.textContent=reviewText('Recipe labels','تصنيفات الوصفات');
        });
        document.getElementById('taxSearch').placeholder=tag?reviewText('Search recipe labels','ابحثي عن تصنيف'):reviewText('Search allergies','ابحثي عن حساسية');
        document.getElementById('taxAdd').textContent=tag?reviewText('+ Add label','+ إضافة تصنيف'):reviewText('+ Add allergy','+ إضافة حساسية');
        const statusLine=document.getElementById('taxFilterStatus');
        statusLine.textContent=reviewText('Loading…','عم نحمّل النتائج…');
        try{
            const data=await api.get(`/admin/${taxType}?${params}`);
            if(call!==taxRequest)return;
            document.getElementById('taxTitle').innerHTML=`${tag?reviewText('Recipe labels','تصنيفات الوصفات'):t('Allergies')} <bdi class="catalog-count" id="taxCount">${new Intl.NumberFormat(window.SahteinLang?.getLanguage?.()||'ar').format(data.total||0)}</bdi>`;
            document.getElementById('taxHead').innerHTML=Object.values(labels).map(label=>`<th scope="col">${esc(label)}</th>`).join('');
            table.querySelector('tbody').innerHTML=data.data.map(item=>`<tr><td data-label="${esc(labels.name)}"><strong dir="auto">${esc(item.name||t('Translation unavailable'))}</strong></td><td data-label="${esc(labels.count)}"><bdi>${Number((tag?item.recipes_count:item.users_count)||0)}</bdi></td><td data-label="${esc(labels.status)}"><span class="status-badge ${item.is_active?'status-active':'status-draft'}">${t(item.is_active?'Active':'Inactive')}</span></td><td data-label="${esc(labels.actions)}" class="tax-actions-cell catalog-row-actions"><div class="action-links"><button type="button" data-tax-edit="${item.id}">${reviewText('Edit','تعديل')}</button><button type="button" class="delete" data-tax-delete="${item.id}">${reviewText('Delete','حذف')}</button></div></td></tr>`).join('')||`<tr><td colspan="4">${t('No entries found.')}</td></tr>`;
            statusLine.textContent=search || status!=='' ? reviewText('Matching results: ','عدد النتائج: ')+Number(data.total):'';
            addApiControls(table);
            if(data.last_page>1)pager(table.closest('.table-container'),data);
            else document.getElementById('apiPagination')?.remove();
        }catch(error){if(call===taxRequest)statusLine.textContent=reviewText('Could not load results. Try again.','ما قدرنا نحمّل النتائج. جرّبي مرة ثانية.');}
    }
    function taxFormSetup(item=null) {
        taxEditId=item?.id||null;
        const form=document.getElementById('taxForm'), tag=taxType==='tags';
        form.reset();
        form.querySelector('.tax-technical').open=false;
        form.elements.name.value=item?.name||'';
        form.elements.name.dir=document.documentElement.dir;
        form.elements.slug.value=item?.slug||'';
        form.elements.is_active.checked=item?Boolean(item.is_active):true;
        document.getElementById('taxNameLabel').firstChild.textContent=tag?reviewText('Label name','اسم التصنيف'):reviewText('Allergy name','اسم الحساسية');
        document.getElementById('taxTechnicalTitle').textContent=reviewText('Advanced options','خيارات متقدمة');
        document.getElementById('taxSlugLabel').textContent=reviewText('Internal identifier','المعرّف الداخلي');
        document.getElementById('taxSlugHelp').textContent=reviewText('Generated from the name. Leave it as is unless needed.','بينعمل تلقائيًا من الاسم. ما في داعي تغيّريه.');
        const extra=document.getElementById('taxExtraLabel');
        extra.firstChild.textContent=tag?reviewText('Color (optional)','اللون (اختياري)'):reviewText('Icon (optional)','الأيقونة (اختياري)');
        extra.querySelector('input').name=tag?'color':'icon';
        extra.querySelector('input').value=item?.[tag?'color':'icon']||'';
        document.getElementById('taxDescriptionEn').hidden=tag;
        form.elements.description.value=item?.description||'';
        document.getElementById('taxFormTitle').textContent=tag?(item?reviewText('Edit label','تعديل تصنيف'):reviewText('Add label','إضافة تصنيف')):(item?reviewText('Edit allergy','تعديل حساسية'):reviewText('Add allergy','إضافة حساسية'));
        document.getElementById('taxModal').classList.add('open');
        syncModalScrollLock();form.elements.name.focus();
    }
    const resetTaxPage=()=>{clearTimeout(taxTimer);currentPage=1;void taxonomies();};
    document.getElementById('taxFilters')?.addEventListener('submit',e=>{e.preventDefault();resetTaxPage();});
    document.getElementById('taxFilters')?.addEventListener('reset',()=>setTimeout(resetTaxPage,0));
    document.getElementById('taxStatus')?.addEventListener('change',resetTaxPage);
    document.getElementById('taxSearch')?.addEventListener('input',()=>{clearTimeout(taxTimer);taxRequest++;taxTimer=setTimeout(resetTaxPage,250);});
    document.querySelectorAll('[data-tax-type]').forEach(button=>button.addEventListener('click',()=>{
        taxType=button.dataset.taxType;
        document.querySelectorAll('[data-tax-type]').forEach(x=>{x.classList.toggle('active',x===button);x.setAttribute('aria-pressed',String(x===button));});
        resetTaxPage();
    }));
    document.getElementById('taxAdd')?.addEventListener('click',()=>taxFormSetup());
    for (const id of ['taxCancel','taxClose']) document.getElementById(id)?.addEventListener('click',()=>dismissModal(document.getElementById('taxModal')));
    document.querySelector('#taxForm [name="name"]')?.addEventListener('input',event=>{
        const form=event.currentTarget.form;
        if(!taxEditId&&!form.querySelector('.tax-technical').open)form.elements.slug.value=taxSlug(event.target.value)||'label-'+Date.now().toString(36);
    });
    document.getElementById('taxForm')?.addEventListener('submit',async event=>{
        event.preventDefault();
        const form=event.currentTarget, locale=window.SahteinLang?.getLanguage?.()||'ar', overlay=document.getElementById('taxModal');
        if(overlay.dataset.saving)return;
        const body={locale,name:form.elements.name.value.trim(),slug:form.elements.slug.value.trim(),is_active:form.elements.is_active.checked};
        const extra=document.getElementById('taxExtraLabel').querySelector('input');
        if(extra.value.trim())body[extra.name]=extra.value.trim();
        if(taxType==='allergies')body.description=form.elements.description.value;
        overlay.dataset.saving='true';
        try{
            if(taxEditId)await api.put(`/admin/${taxType}/${taxEditId}`,body);
            else await api.post(`/admin/${taxType}`,body);
            overlay.classList.remove('open');syncModalScrollLock();await taxonomies();notify(reviewText('Saved.','انحفظ.'));
        }catch(error){notify(Object.values(error.errors||{}).flat().join(' ')||error.message,true);}
        finally{delete overlay.dataset.saving;}
    });
    document.addEventListener('click',async e=>{const control=e.target.closest('[data-user-status],[data-ai-status],[data-tax-edit],[data-tax-delete],[data-entity-delete],[data-entity-edit],[data-ingredient-delete],[data-ingredient-view],[data-ingredient-edit],[data-recipe-delete],[data-recipe-view],[data-recipe-edit],[data-user-view]');if(!control)return;e.preventDefault();e.stopImmediatePropagation();try{
        if(control.dataset.userStatus){await api.patch(`/admin/users/${control.dataset.id}/status`,{status:control.dataset.userStatus});notify('User status updated.');await users();}
        else if(control.dataset.aiStatus==='draft'){if(!await window.confirmDialog(reviewText('Hide this recipe from visitors?','تخفي هالوصفة عن الزوّار؟')))return;await api.patch(`/admin/recipes/${control.dataset.id}`,{status:control.dataset.aiStatus});await aiRecipes();}
        else if(control.dataset.taxEdit){const result=await api.get(`/admin/${taxType}/${control.dataset.taxEdit}`);taxFormSetup(result[taxType==='tags'?'tag':'allergy']);}
        else if(control.dataset.taxDelete){openConfirmModal('Delete this entry?','This entry will be removed if no records depend on it.',async()=>{await api.delete(`/admin/${taxType}/${control.dataset.taxDelete}`);await taxonomies()})}
        else if(control.dataset.userView){location.href=`admin-user-detail.html?id=${encodeURIComponent(control.dataset.userView)}`}
        else if(control.dataset.recipeView){location.href=`admin-recipe-detail.html?id=${encodeURIComponent(control.dataset.recipeView)}`}
        else if(control.dataset.entityDelete){openConfirmModal('Delete this entry?','This entry will be removed if no recipes depend on it.',async()=>{await api.delete(`/admin/${control.dataset.endpoint}/${control.dataset.entityDelete}`);await categories()})}
        else if(control.dataset.entityEdit){const endpoint=control.dataset.endpoint,id=control.dataset.entityEdit;const obj=await api.get(`/admin/${endpoint}/${id}`);const item=obj.category||obj.meal_type||obj.dietary_preference;openEntityForm({title:`Edit ${endpoint==='meal-types'?'meal type':endpoint==='dietary-preferences'?'dietary preference':'category'}`,fields:categoryFields(endpoint,item),initial:item,save:async payload=>{await api.put(`/admin/${endpoint}/${id}`,payload);await categories()}})}
        else if(control.dataset.ingredientDelete){openConfirmModal('Delete ingredient?','This ingredient cannot be deleted while recipes or substitutions use it.',async()=>{await api.delete(`/admin/ingredients/${control.dataset.ingredientDelete}`);await ingredients()})}
        else if(control.dataset.ingredientView || control.dataset.ingredientEdit){
            const edit=Boolean(control.dataset.ingredientEdit);
            const {ingredient}=await api.get(`/admin/ingredients/${control.dataset.ingredientEdit || control.dataset.ingredientView}`);
            openEntityForm({title:t(edit?'Edit ingredient':'Ingredient details'),fields:ingredientFields(),initial:ingredient,source:true,
                save:edit?async payload=>{const {ingredient:updated}=await api.put(`/admin/ingredients/${ingredient.id}`,payload);await ingredients();return updated;}:null});
        }
        else if(control.dataset.recipeDelete){openConfirmModal('Delete recipe?','This recipe will be removed from the site.',async()=>{await api.delete(`/admin/recipes/${control.dataset.recipeDelete}`);await recipes()})}
        else if(control.dataset.recipeEdit){const data=await api.get(`/admin/recipes/${control.dataset.recipeEdit}`);showRecipeModal(data.recipe)}
    }catch(err){notify(Object.values(err.errors||{}).flat().join(' ')||err.message,true)}
    },true);
    document.addEventListener('click',e=>{const b=e.target.closest('[data-api-page]');if(b){currentPage=Number(b.dataset.apiPage);load();}},true);
    document.querySelectorAll('[data-action="search-users"],[data-action="filter-ingredients"],[data-action="filter-recipes"]').forEach(b=>b.addEventListener('click',()=>{currentPage=1;load()}));
    ['userSearch','userStatusFilter','ingredientSearch','ingredientMinCalories','ingredientMaxCalories','recipeSearch'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('input',()=>{clearTimeout(el._apiTimer);el._apiTimer=setTimeout(()=>{currentPage=1;load()},300)});if(el&&el.tagName==='SELECT')el.addEventListener('change',()=>{currentPage=1;load()})});
    ['filterCuisine','filterMeal','filterDiet','filterTranslationLocale','filterTranslationStatus','recipeSearchAllLocales','aiStatusFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>{currentPage=1;load()}));
    document.querySelectorAll('[data-action="switch-category-tab"]').forEach(b=>b.addEventListener('click',()=>{const tab=b.dataset.tab||'cuisines';document.querySelectorAll('.tab-content').forEach(el=>el.classList.toggle('active',el.id==='tab-'+tab));document.querySelectorAll('.tab').forEach(el=>el.classList.toggle('active',el===b));currentPage=1;load()}));
    document.getElementById('openAdminProfileBtn')?.addEventListener('click',()=>document.getElementById('adminProfileModal')?.classList.add('active'));
    document.querySelectorAll('[data-close-profile]').forEach(button=>button.addEventListener('click',()=>document.getElementById('adminProfileModal')?.classList.remove('active')));
    document.getElementById('adminProfileForm')?.addEventListener('submit',event=>{event.preventDefault();document.getElementById('saveAdminProfileBtn')?.click()});
    document.getElementById('changePasswordBtn')?.addEventListener('click',()=>document.getElementById('changePasswordModal')?.classList.add('active'));
    document.getElementById('cancelPassBtn')?.addEventListener('click',()=>document.getElementById('changePasswordModal')?.classList.remove('active'));
    document.addEventListener('click',async e=>{const b=e.target.closest('[data-action],#saveAdminProfileBtn,#savePassBtn,#changePasswordBtn');if(!b)return;const action=b.dataset.action;
        if(['search-users','filter-ingredients','filter-recipes'].includes(action)){e.preventDefault();e.stopImmediatePropagation();currentPage=1;load();return;}
        if(action==='sign-out'){e.preventDefault();e.stopImmediatePropagation();api.logout().finally(()=>location.replace('../index.html'));return;}
        if(b.id==='saveAdminProfileBtn'){e.preventDefault();e.stopImmediatePropagation();const form=document.getElementById('adminProfileForm');if(!form?.reportValidity())return;const name=[document.getElementById('adminFirstName')?.value.trim(),document.getElementById('adminLastName')?.value.trim()].filter(Boolean).join(' ');try{const d=await api.patch('/admin/me',{name,email:document.getElementById('adminEmailField')?.value.trim()});sessionStorage.setItem('sahtein_admin_user',JSON.stringify(d.admin||{}));document.getElementById('adminProfileModal')?.classList.remove('active');notify(d.message);await profile()}catch(err){notify(Object.values(err.errors||{}).flat().join(' ')||err.message)}return;}
        if(b.id==='savePassBtn'){e.preventDefault();e.stopImmediatePropagation();try{const d=await api.put('/admin/password',{current_password:document.getElementById('currentPass')?.value,password:document.getElementById('newPass')?.value,password_confirmation:document.getElementById('confirmPass')?.value});notify(d.message);document.getElementById('changePasswordModal')?.classList.remove('active');['currentPass','newPass','confirmPass'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=''})}catch(err){notify(Object.values(err.errors||{}).flat().join(' ')||err.message)}return;}
        if(action==='open-add-category'){e.preventDefault();e.stopImmediatePropagation();const tab=document.querySelector('.tab.active')?.dataset.tab||'cuisines';const [endpoint]=categorySets[tab];const fields=categoryFields(endpoint);openEntityForm({title:`Add ${endpoint==='meal-types'?'meal type':endpoint==='dietary-preferences'?'dietary preference':'category'}`,fields,save:async payload=>{await api.post(`/admin/${endpoint}`,payload);currentPage=1;await categories();notify('Saved successfully.')}});return;}
        if(action==='add-ingredient'){e.preventDefault();e.stopImmediatePropagation();const fields=ingredientFields();openEntityForm({title:t('Add ingredient'),fields,save:async payload=>{await api.post('/admin/ingredients',payload);currentPage=1;await ingredients();notify(t('Ingredient added successfully.'))}});return;}
        if(action==='open-add-recipe'){e.preventDefault();e.stopImmediatePropagation();showRecipeModal();return;}
        if(action==='save-recipe'){e.preventDefault();e.stopImmediatePropagation();saveRecipe();return;}
        if(action==='close-recipe-modal'){e.preventDefault();e.stopImmediatePropagation();dismissModal(document.getElementById('recipeModal'));return;}
        if(action==='close-delete-modal'){e.preventDefault();e.stopImmediatePropagation();document.getElementById('deleteRecipeModal')?.classList.remove('active');return;}
        if(action==='export-recipes'){e.preventDefault();e.stopImmediatePropagation();exportInventory();return;}
        if(action==='export-ai-report'||action==='export-users'||action==='export-ingredients'){e.preventDefault();e.stopImmediatePropagation();const file=pagePath.split('/').pop();const table=file==='admin-ai-recipes.html'?document.getElementById('aiRecipeTable'):file==='admin-users.html'?document.getElementById('usersTable'):file==='admin-ingredients.html'?document.getElementById('ingredientsTable'):document.getElementById('recipeTableBody')?.closest('table');if(table){const lines=[...table.querySelectorAll('tr')].map(row=>[...row.querySelectorAll('th,td')].map(cell=>'"'+(cell.innerText||'').replace(/\s+/g,' ').trim().replace(/"/g,'""')+'"').join(','));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));a.download='tabkha-'+file.replace('.html','')+'.csv';a.click();URL.revokeObjectURL(a.href)}return;}
    },true);
    document.addEventListener('click',e=>{if(e.target.closest('[data-action="exit-admin"]')){e.preventDefault();e.stopImmediatePropagation();api.logout().finally(()=>location.replace('admin-login.html'))}},true);
    api.requireAdmin().then(async user => {
        if (user) await load();
    }).catch(error => {
        const main = document.querySelector('.main-content');
        if (!main) return;
        setDetailError(main, error.status === 403
            ? reviewText('You do not have permission to view this page.', 'ما عندك صلاحية لفتح هالصفحة.')
            : reviewText('Could not verify your session. Reload the page to try again.', 'تعذّر التحقق من الجلسة. حدّثي الصفحة للمحاولة.'));
    }).finally(() => document.body.classList.remove('admin-api-pending'));
})();
