(function () {
    'use strict';
    const api = window.AdminApi;
    if (!api || !/^admin-(?!login)/.test(location.pathname.split('/').pop())) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const localValue = (row, field='name') => window.SahteinLang?.value(row, field) ?? '';
    const notify = (message, isError = false) => window.showToast ? window.showToast(message, isError) : console.error(message);
    const t = value => window.SahteinLang?.t?.(value) || value;
    function syncAdminLabels(){
        const search=document.getElementById('recipeSearch');if(search)search.placeholder=t('Search recipes by name...');
        const searchAllLabel=document.querySelector('.recipe-search-all-label');if(searchAllLabel){const input=searchAllLabel.querySelector('input');searchAllLabel.replaceChildren(input,document.createTextNode(` ${t('Search titles in both languages')}`));}
        document.getElementById('filterTranslationLocale')?.setAttribute('aria-label',t('Translation language'));
        document.getElementById('filterTranslationStatus')?.setAttribute('aria-label',t('Translation status'));
        const taxSearch=document.getElementById('taxSearch');if(taxSearch)taxSearch.placeholder=t('Search tags or allergies');
        const taxTable=document.querySelector('.tax-main .table-container');if(taxTable)taxTable.setAttribute('aria-label',t('Tags and allergies table'));
    }
    syncAdminLabels();
    window.addEventListener('tabkha:language-changed',()=>{
        syncAdminLabels();
        recipeLookups=null;recipeLookupLocale=null;document.querySelectorAll('[data-api-ready]').forEach(el=>delete el.dataset.apiReady);
        if(location.pathname.endsWith('/admin-recipes.html')) recipes().catch(()=>{});
        if(location.pathname.endsWith('/admin-tags-allergies.html')) taxonomies().catch(()=>{});
        if(location.pathname.endsWith('/admin-categories.html')) categories().catch(()=>{});
        if(location.pathname.endsWith('/admin-ingredients.html')) ingredients().catch(()=>{});
        if(location.pathname.endsWith('/admin-recipe-detail.html')) recipeDetail().catch(()=>{});
        if(location.pathname.endsWith('/admin-user-detail.html')) userDetail().catch(()=>{});
    });
    window.addEventListener('tabkha:language-ready',()=>{
        syncAdminLabels();
        if(location.pathname.endsWith('/admin-recipes.html'))recipes().catch(()=>{});
        if(location.pathname.endsWith('/admin-tags-allergies.html'))taxonomies().catch(()=>{});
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
            modal._adminReturnFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
            managedModals.add(modal);
            const dialog=modal.querySelector('.modal-content,.tax-card')||modal;
            pinDialogActions(dialog);
            dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
            const heading=dialog.querySelector('h1,h2,h3,h4');
            if(heading){if(!heading.id)heading.id=`admin-dialog-title-${managedModals.size}`;dialog.setAttribute('aria-labelledby',heading.id)}
            const first=dialogItems(dialog)[0];
            modal._adminInitialValues=new Map([...dialog.querySelectorAll('input,textarea,select')]
                .map(control=>[control, {value:control.value,checked:control.checked}]));
            if (!first) dialog.tabIndex = -1;
            (first||dialog).focus();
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
        if(!modal)return;
        if(modalIsDirty(modal)&&window.confirmDialog&&!await window.confirmDialog('Discard unsaved changes?'))return;
        modal.classList.remove('active','open');
        if(modal.id==='adminEntityModal')modal.remove();
        syncModalScrollLock();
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
        cell.textContent = 'Loading records…';
    });
    document.querySelectorAll('.category-grid').forEach(grid => {
        if (!grid.children.length) {
            const loading = document.createElement('p');
            loading.textContent = 'Loading records…';
            grid.append(loading);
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
        const file=location.pathname.split('/').pop();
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
            retry.textContent = 'Try again';
            retry.addEventListener('click', () => { notice.remove(); load(); });
            notice.append(message, retry);
        }
    }
    async function users(){
        const data=await api.get('/admin/users'+params('userSearch',{status:'userStatusFilter'})); const body=document.querySelector('#usersTable tbody'); if(!body)return;
        body.innerHTML=data.data.map(u=>`<tr data-id="${u.id}"><td><strong>${esc(u.name)}</strong><br><span class="text-muted text-sm">${esc(u.email)}</span></td><td>Member · ${u.created_at?new Date(u.created_at).toLocaleDateString():''}</td><td><span class="status-badge status-${u.status==='active'?'active':u.status==='warned'?'pending':'suspended'}">${esc(u.status)}</span></td><td class="action-links"><button class="btn btn-sm btn-outline" data-user-view="${u.id}">View profile</button>${u.status==='inactive'?`<button class="btn btn-sm btn-outline" data-user-status="active" data-id="${u.id}">Activate</button>`:`<button class="btn btn-sm btn-danger" data-user-status="inactive" data-id="${u.id}">Deactivate</button>`}${u.status!=='warned'?`<button class="btn btn-sm btn-outline" data-user-status="warned" data-id="${u.id}">Warn</button>`:''}</td></tr>`).join('')||'<tr><td colspan="4">No users found.</td></tr>';
        document.getElementById('userCount').textContent=data.total; addApiControls(document.getElementById('usersTable')); pager(document.getElementById('usersTable').closest('.table-container'),data);
    }
    const categorySets={cuisines:['categories','grid-cuisines','count-cuisines'],mealtypes:['meal-types','grid-mealtypes','count-mealtypes'],dietary:['dietary-preferences','grid-dietary','count-dietary']};
    function openEntityForm({title,fields,initial={},save}) {
        document.getElementById('adminEntityModal')?.remove();
        const overlay=document.createElement('div'); overlay.id='adminEntityModal'; overlay.className='modal-overlay active';
        overlay.setAttribute('role','presentation');
        const form=document.createElement('form'); form.className='modal-content admin-entity-form';
        form.setAttribute('role','dialog');form.setAttribute('aria-modal','true');
        const header=document.createElement('div');header.className='modal-heading-row';
        const heading=document.createElement('h2'); heading.textContent=title;heading.id='adminEntityTitle';form.setAttribute('aria-labelledby',heading.id);
        const close=document.createElement('button');close.type='button';close.className='modal-close';close.setAttribute('aria-label','Close form');close.textContent='×';close.onclick=()=>dismissModal(overlay);header.append(heading,close);form.append(header);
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
        const actions=document.createElement('div'); actions.className='modal-actions';
        const cancel=document.createElement('button'); cancel.type='button';cancel.className='btn btn-outline';cancel.textContent='Cancel';cancel.onclick=()=>dismissModal(overlay);
        const submit=document.createElement('button');submit.type='submit';submit.className='btn btn-primary';submit.textContent='Save';
        actions.append(cancel,submit);form.append(actions);overlay.append(form);document.body.append(overlay);syncModalScrollLock();
        const nameInput=form.elements.namedItem('name'),slugInput=form.elements.namedItem('slug');
        if(nameInput&&slugInput){nameInput.addEventListener('input',()=>{if(!slugInput.dataset.edited)slugInput.value=nameInput.value.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')});slugInput.addEventListener('input',()=>{slugInput.dataset.edited='1'})}
        form.addEventListener('submit',async event=>{event.preventDefault();error.textContent='';submit.disabled=true;try{const payload={locale:window.SahteinLang?.getLanguage?.()||'ar'};for(const field of fields){const input=form.elements.namedItem(field.name);payload[field.name]=field.type==='checkbox'?input.checked:field.type==='number'?(input.value === '' ? null : Number(input.value)):input.value.trim()}await save(payload);overlay.remove()}catch(err){error.textContent=Object.values(err.errors||{}).flat().join(' ')||err.message;submit.disabled=false}});
        form.querySelector('input,textarea')?.focus();
    }
    function openConfirmModal(title,message,onConfirm){const overlay=document.createElement('div');overlay.className='modal-overlay active';const card=document.createElement('section');card.className='modal-content';const heading=document.createElement('h2');heading.textContent=title;const text=document.createElement('p');text.textContent=message;const actions=document.createElement('div');actions.className='modal-actions';const cancel=document.createElement('button');cancel.type='button';cancel.className='btn btn-outline';cancel.textContent='Cancel';cancel.onclick=()=>overlay.remove();const confirmButton=document.createElement('button');confirmButton.type='button';confirmButton.className='btn btn-danger';confirmButton.textContent='Delete';confirmButton.onclick=async()=>{confirmButton.disabled=true;try{await onConfirm();overlay.remove()}catch(error){text.textContent=error.message;confirmButton.disabled=false}};actions.append(cancel,confirmButton);card.append(heading,text,actions);overlay.append(card);overlay.addEventListener('click',event=>{if(event.target===overlay)overlay.remove()});document.body.append(overlay)}
    function openDetailsModal(title,record){const overlay=document.createElement('div');overlay.className='modal-overlay active';const card=document.createElement('section');card.className='modal-content';const heading=document.createElement('h2');heading.textContent=title;const list=document.createElement('dl');Object.entries(record).filter(([key,value])=>!['id','password','remember_token','created_at','updated_at','deleted_at'].includes(key)&&['string','number','boolean'].includes(typeof value)).forEach(([key,value])=>{const term=document.createElement('dt');term.textContent=key.replaceAll('_',' ');const detail=document.createElement('dd');detail.textContent=String(value??'');list.append(term,detail)});const close=document.createElement('button');close.type='button';close.className='btn btn-primary';close.textContent='Close';close.onclick=()=>overlay.remove();card.append(heading,list,close);overlay.append(card);overlay.addEventListener('click',event=>{if(event.target===overlay)overlay.remove()});document.body.append(overlay)}
    function categoryFields(endpoint,item={}) {
        const locale=window.SahteinLang?.getLanguage?.()||'ar',rtl=locale==='ar',nameLabel=t(rtl?'Name (Arabic)':'Name (English)'),descriptionLabel=t(rtl?'Description (Arabic)':'Description (English)');
        const fields=[{name:'name',label:nameLabel,dir:rtl?'rtl':'ltr'}];
        if(endpoint==='categories')fields.push({name:'description',label:descriptionLabel,type:'textarea',dir:rtl?'rtl':'ltr'});
        else {fields.push({name:'slug',label:t('Slug (URL-safe)')});if(endpoint==='dietary-preferences')fields.push({name:'description',label:descriptionLabel,type:'textarea',required:false,dir:rtl?'rtl':'ltr'});fields.push({name:'is_active',label:t('Active'),type:'checkbox',defaultValue:true});if(endpoint==='meal-types')fields.push({name:'sort_order',label:t('Display order'),type:'number',required:false,defaultValue:0})}
        return fields;
    }
    function ingredientFields(){const locale=window.SahteinLang?.getLanguage?.()||'ar';return [{name:'name',label:t(locale==='ar'?'Name (Arabic)':'Name (English)'),dir:locale==='ar'?'rtl':'ltr'},{name:'default_unit',label:t('Default unit')},{name:'calories_per_100g',label:t('Calories per 100g'),type:'number',required:false},{name:'protein_per_100g',label:t('Protein per 100g'),type:'number',required:false},{name:'carbohydrates_per_100g',label:t('Carbohydrates per 100g'),type:'number',required:false},{name:'fat_per_100g',label:t('Fat per 100g'),type:'number',required:false},{name:'fiber_per_100g',label:t('Fiber per 100g'),type:'number',required:false}]}
    async function categories(){ const tab=document.querySelector('.tab.active')?.dataset.tab||'cuisines';const [endpoint,gridId,countId]=categorySets[tab]||categorySets.cuisines; const d=await api.get('/admin/'+endpoint+'?page='+currentPage);const rows=d.data||[];const grid=document.getElementById(gridId);grid.innerHTML=rows.map(x=>`<article class="category-card"><h3>${esc(localValue(x))}</h3><p>${esc(localValue(x,'description'))}</p><small>${x.recipes_count??''} recipes</small><div><button class="btn btn-sm btn-outline" data-entity-edit="${x.id}" data-endpoint="${endpoint}">Edit</button> <button class="btn btn-sm btn-danger" data-entity-delete="${x.id}" data-endpoint="${endpoint}">Delete</button></div></article>`).join('')||'<p>No entries yet.</p>';const badge=document.getElementById(countId);if(badge)badge.textContent=d.total;const host=document.getElementById('tab-'+tab);pager(host,d); }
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
                return `<tr data-id="${item.id}">
                    <th scope="row"><bdi>${esc(name)}</bdi></th>
                    <td><bdi class="ingredient-unit">${esc(item.default_unit)}</bdi></td>
                    <td class="ingredient-calories">${nutrient(item.calories_per_100g)}</td>
                    <td>${nutrient(item.protein_per_100g)}</td>
                    <td>${nutrient(item.carbohydrates_per_100g)}</td>
                    <td>${nutrient(item.fat_per_100g)}</td>
                    <td>${nutrient(item.fiber_per_100g)}</td>
                    <td><div class="action-links">
                        <button type="button" data-ingredient-edit="${item.id}"><i class="fa-solid fa-pen" aria-hidden="true"></i> ${esc(t('Edit'))}</button>
                        <button type="button" class="delete" data-ingredient-delete="${item.id}"><i class="fa-regular fa-trash-can" aria-hidden="true"></i> ${esc(t('Delete'))}</button>
                    </div></td>
                </tr>`;
            }).join('') || `<tr><td colspan="8" class="ingredient-empty">${esc(t('No ingredients found.'))}</td></tr>`;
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
    async function recipeDetail(){
        const host=document.getElementById('recipeDetail');const id=new URLSearchParams(location.search).get('id');if(!id){setDetailError(host,'No recipe was selected. Return to recipe management and choose View.');return;}
        const {recipe:r}=await api.get(`/admin/recipes/${encodeURIComponent(id)}`);document.title=`${r.title} | Tabkha Admin`;
        const rows=(r.ingredients||[]).map(row=>{const i=row.ingredient||{};return `<tr><td><strong dir="auto">${esc(localValue(i)||t('Translation unavailable'))}</strong></td><td>${esc(row.quantity)} ${esc(row.unit||'')}</td><td>${esc(row.notes||'—')}</td><td>${nutritionValue(i.calories_per_100g,'kcal')} / ${nutritionValue(i.protein_per_100g,'g')} / ${nutritionValue(i.carbohydrates_per_100g,'g')} / ${nutritionValue(i.fat_per_100g,'g')} / ${nutritionValue(i.fiber_per_100g,'g')}</td></tr>`}).join('');
        const steps=value=>(value||'').split(/\r?\n+/).filter(Boolean).map(line=>`<li>${esc(line)}</li>`).join('')||'<li>—</li>';
        const imageUrl=r.image?recipeAssetUrl(r.image):'';const sourceLink=/^https?:\/\//i.test(r.source_url||'')?`<a href="${esc(r.source_url)}" target="_blank" rel="noopener noreferrer">${t('View recipe source')}</a>`:'';const videoLink=/^https?:\/\//i.test(r.video_url||'')?`<a href="${esc(r.video_url)}" target="_blank" rel="noopener noreferrer">${t('Watch recipe video')}</a>`:'';
        host.innerHTML=`<div class="detail-title"><div><span class="section-label">${esc(localValue(r.category)||t('Recipe'))}</span><h1 dir="auto">${esc(localValue(r,'title')||t('Translation unavailable'))}</h1></div><span class="status-badge ${r.status==='published'?'status-active':'status-pending'}">${esc(t(r.status))}</span></div>
        ${imageUrl?`<figure class="recipe-detail-image"><img src="${esc(imageUrl)}" alt="${esc(localValue(r,'title')||t('Recipe'))}"><figcaption>${sourceLink}</figcaption></figure>`:''}${videoLink?`<section class="detail-card"><h2>${t('Recipe video')}</h2>${videoLink}</section>`:''}
        <section class="detail-card"><h2>${t('Overview')}</h2><p dir="auto">${esc(localValue(r,'description')||t('Translation unavailable'))}</p><div class="detail-facts"><span><b>${t('Servings')}</b>${displayValue(r.servings)}</span><span><b>${t('Preparation')}</b>${displayValue(r.preparation_time)} min</span><span><b>${t('Cooking')}</b>${displayValue(r.cooking_time)} min</span><span><b>${t('Difficulty')}</b>${displayValue(r.difficulty)}</span><span><b>${t('Ratings')}</b>${displayValue(r.ratings_count)}</span></div><p><b>${t('Meal types')}:</b> ${esc((r.meal_types||[]).map(x=>localValue(x)).filter(Boolean).join(', ')||'—')} &nbsp; <b>${t('Dietary')}:</b> ${esc((r.dietary_preferences||[]).map(x=>localValue(x)).filter(Boolean).join(', ')||'—')}</p></section>
        <section class="detail-card"><h2>${t('Ingredients')}</h2><p class="text-muted">${t('Amounts below are for the full recipe.')} ${t('Ingredient nutrition is shown per 100 g when verified catalog data exists; a dash means that value has not been entered.')}</p><div class="detail-table-wrap"><table><thead><tr><th>${t('Ingredient')}</th><th>${t('Recipe amount')}</th><th>${t('Notes')}</th><th>${t('Nutrition per 100 g: kcal / protein / carbs / fat / fiber')}</th></tr></thead><tbody>${rows||`<tr><td colspan="4">${t('No ingredients recorded.')}</td></tr>`}</tbody></table></div></section>
        <section class="detail-card"><h2>${t('Instructions')}</h2><ol dir="auto">${steps(localValue(r,'instructions'))}</ol></section>
        <section class="detail-card"><h2>${t('Nutrition per serving')}</h2><div class="detail-facts"><span><b>${t('Calories')}</b>${nutritionValue(r.calories_per_serving,'kcal')}</span><span><b>${t('Protein')}</b>${nutritionValue(r.protein_per_serving,'g')}</span><span><b>${t('Carbohydrates')}</b>${nutritionValue(r.carbs_per_serving,'g')}</span><span><b>${t('Fat')}</b>${nutritionValue(r.fat_per_serving,'g')}</span><span><b>${t('Fiber')}</b>${nutritionValue(r.fiber_per_serving,'g')}</span></div></section>`;
        await renderTranslationPanel(host,id,r);
    }
    async function renderTranslationPanel(host,recipeId,recipeData,targetLocale=window.SahteinLang?.getLanguage?.()||'ar'){
        const locale=targetLocale==='en'?'en':'ar';
        const sourceLocale=locale==='ar'?'en':'ar';
        const [arResult,enResult]=await Promise.all(['ar','en'].map(language=>api.get(`/admin/recipes/${encodeURIComponent(recipeId)}/translations?locale=${language}`)));
        const selectedResult=locale==='ar'?arResult:enResult;
        const item=(selectedResult.translations||[])[0]||{};
        const source=(locale==='ar'?enResult:arResult).translations?.[0];
        const statuses={ar:(arResult.translations||[])[0]?.status||'missing',en:(enResult.translations||[])[0]?.status||'missing'};
        const panel=document.createElement('form');panel.className='translation-editor';panel.dataset.locale=locale;
        const lines=selectedResult.ingredient_lines||[];
        const [statusLabel,statusClass]=translationStatus(item.status||'missing');
        const sourceId=selectedResult.source_translation_id||'';
        const languageName=language=>t(language==='ar'?'Arabic':'English');
        panel.innerHTML=`<div class="detail-title"><div><span class="section-label">${t('Translation editor')}</span><h2>${esc(languageName(locale))}</h2></div><span class="status-badge ${statusClass}">${esc(t(statusLabel))}</span></div>
            <div class="translation-tabs" role="tablist" aria-label="${esc(t('Choose translation language'))}">${['ar','en'].map(language=>`<button type="button" role="tab" aria-selected="${language===locale?'true':'false'}" data-translation-locale="${language}">${esc(languageName(language))}<span class="status-badge ${translationStatus(statuses[language])[1]}">${esc(t(translationStatus(statuses[language])[0]))}</span></button>`).join('')}</div>
            <p class="text-muted">${t('Choose a language to inspect and edit its translation. Each translation stays separate.')}</p>
            <button class="btn btn-outline" type="button" data-translation-action="generate" ${sourceId?'':'disabled'}>${item.content_source==='AI'?t('Regenerate'):t('Generate')} ${t('translation from')} ${sourceLocale.toUpperCase()}</button>
            ${source?`<details><summary>${esc(t('Original'))} · ${esc(languageName(sourceLocale))}</summary><div dir="${sourceLocale==='ar'?'rtl':'ltr'}"><h3>${esc(source.title||'')}</h3><p>${esc(source.description||'')}</p><p style="white-space:pre-wrap">${esc(source.instructions||'')}</p><p>${esc(source.nutrition_note||'')}</p></div></details>`:''}
            <label>${t('Title')} <input class="input-field" name="title" required maxlength="255" value="${esc(item.title||'')}" dir="${locale==='ar'?'rtl':'ltr'}"></label>
            <label>${t('Description')} <textarea class="input-field" name="description" rows="3" dir="${locale==='ar'?'rtl':'ltr'}">${esc(item.description||'')}</textarea></label>
            <label>${t('Instructions (one step per line)')} <textarea class="input-field" name="instructions" rows="6" required dir="${locale==='ar'?'rtl':'ltr'}">${esc(item.instructions||'')}</textarea></label>
            <label>${t('Nutrition note')} <textarea class="input-field" name="nutrition_note" rows="2" dir="${locale==='ar'?'rtl':'ltr'}">${esc(item.nutrition_note||'')}</textarea></label>
            <div class="api-form-grid"><label>${t('Content source')}<select class="input-field" name="content_source"><option value="manual">${t('Manual')}</option><option value="original">${t('Original')}</option><option value="AI">AI</option></select></label><label>${t('Verified source language')}<select class="input-field" name="source_locale"><option value="${locale}">${locale.toUpperCase()}</option>${sourceId?`<option value="${sourceLocale}">${sourceLocale.toUpperCase()}</option>`:''}</select></label></div>
            <input type="hidden" name="source_translation_id" value="${esc(item.source_translation_id||'')}">
            <div class="translation-lines">${lines.map(line=>`<div class="translation-line" data-line="${line.id}"><strong dir="auto">${esc(line.name||t('Translation unavailable'))}</strong><span><bdi>${esc(line.quantity??'')} ${esc(line.unit??'')}</bdi></span><label>${t('Localized unit')} <input class="input-field" name="unit_label" maxlength="255" value="${esc(line.unit_label||'')}" required></label><label>${t('Localized note')} <input class="input-field" name="notes" maxlength="5000" value="${esc(line.notes||'')}" dir="${locale==='ar'?'rtl':'ltr'}"></label></div>`).join('')||`<p>${t('No ingredient lines.')}</p>`}</div>
            <div class="action-links"><button class="btn btn-outline" type="submit">${t('Save changes')}</button><button class="btn btn-outline" type="button" data-translation-action="submit">${t('Submit for review')}</button>${item.status==='pending_review'?`<button class="btn btn-primary" type="button" data-translation-action="approve">${t('Approve')}</button><button class="btn btn-outline" type="button" data-translation-action="reject">${t('Reject')}</button>`:''}</div>`;
        panel.elements.content_source.value=item.content_source||'manual';panel.elements.source_locale.value=item.source_locale||locale;
        panel.addEventListener('input',()=>{panel.dataset.dirty='true'});
        panel.addEventListener('submit',async event=>{event.preventDefault();const chosenSource=panel.elements.source_locale.value;const payload={title:panel.elements.title.value,description:panel.elements.description.value,instructions:panel.elements.instructions.value,nutrition_note:panel.elements.nutrition_note.value,content_source:panel.elements.content_source.value,source_locale:chosenSource,source_translation_id:chosenSource===locale?null:sourceId||null,ingredient_units:[...panel.querySelectorAll('.translation-line')].map(line=>({recipe_ingredient_id:Number(line.dataset.line),unit_label:line.querySelector('[name="unit_label"]').value,notes:line.querySelector('[name="notes"]').value}))};try{await api.put(`/admin/recipes/${recipeId}/translations/${locale}`,payload);notify(t('Translation saved.'));await renderTranslationPanel(host,recipeId,recipeData,locale)}catch(error){if(error.status===409&&await window.confirmDialog(t('This changes existing translated text or ingredient labels. Save and mark it for review?'))){try{await api.put(`/admin/recipes/${recipeId}/translations/${locale}`,{...payload,confirm_overwrite:true});notify(t('Saved and marked for review.'));await renderTranslationPanel(host,recipeId,recipeData,locale)}catch(next){notify(next.message)}}else notify(Object.values(error.errors||{}).flat().join(' ')||error.message)}});
        panel.addEventListener('click',async event=>{const languageButton=event.target.closest('[data-translation-locale]');if(languageButton){if(panel.dataset.dirty==='true'&&!await window.confirmDialog(t('Discard unsaved translation edits?')))return;await renderTranslationPanel(host,recipeId,recipeData,languageButton.dataset.translationLocale);return;}const button=event.target.closest('[data-translation-action]');if(!button)return;const action=button.dataset.translationAction;try{if(action==='generate'){const hasContent=[panel.elements.title.value,panel.elements.description.value,panel.elements.instructions.value].some(value=>value.trim());if(hasContent&&!await window.confirmDialog(t('Generate a new preview for this language? Existing saved content will not be changed until you review and save.')))return;button.disabled=true;let generated;try{generated=await api.post(`/admin/recipes/${recipeId}/translations/${locale}/generate`,{source_locale:sourceLocale})}finally{button.disabled=false}if(!panel.isConnected)return;const proposal=generated.proposal;panel.elements.title.value=proposal.title;panel.elements.description.value=proposal.description;panel.elements.instructions.value=proposal.instructions;panel.elements.nutrition_note.value=proposal.nutrition_note;panel.elements.content_source.value='AI';panel.elements.source_locale.value=sourceLocale;panel.elements.source_translation_id.value=sourceId;(proposal.ingredient_units||[]).forEach(unit=>{const line=panel.querySelector(`.translation-line[data-line="${unit.recipe_ingredient_id}"]`);if(line){line.querySelector('[name="unit_label"]').value=unit.unit_label;line.querySelector('[name="notes"]').value=unit.notes}});panel.dataset.dirty='true';notify(t('AI proposal loaded for review.'));return;}if(action==='reject'){const review_notes=await window.promptDialog(t('Reason for rejection:'),'',{title:t('Reject translation'),inputLabel:t('Reason'),confirmLabel:t('Reject')});if(!review_notes)return;await api.post(`/admin/recipes/${recipeId}/translations/${locale}/reject`,{review_notes})}else await api.post(`/admin/recipes/${recipeId}/translations/${locale}/${action}`,{});notify(t(action==='submit'?'Translation submitted.':action==='approve'?'Translation approved.':'Translation rejected.'));await renderTranslationPanel(host,recipeId,recipeData,locale)}catch(error){notify(Object.values(error.errors||{}).flat().join(' ')||error.message)}});
        host.querySelector('.translation-management')?.remove();const box=document.createElement('section');box.className='detail-card translation-management';box.append(panel);host.append(box);
    }
    async function userDetail(){
        const host=document.getElementById('userDetail');const id=new URLSearchParams(location.search).get('id');if(!id){setDetailError(host,'No user was selected. Return to user management and choose View profile.');return;}
        const {user:u}=await api.get(`/admin/users/${encodeURIComponent(id)}`);document.title=`${u.name} | Tabkha Admin`;
        const profile=u.profile||{};const details=[['Name',u.name],['Email',u.email],['Phone',u.phone],['Date of birth',u.date_of_birth],['Gender',u.gender],['Status',u.status],['Joined',u.created_at?new Date(u.created_at).toLocaleDateString():null],['Email verified',u.email_verified_at?'Yes':'No']];
        const profileFacts=[['Height',profile.height_cm==null?null:`${profile.height_cm} cm`],['Current weight',profile.current_weight==null?null:`${profile.current_weight} kg`],['Target weight',profile.target_weight==null?null:`${profile.target_weight} kg`],['Activity level',profile.activity_level],['Fitness goal',profile.fitness_goal],['Daily calorie target',profile.daily_calorie_target],['Daily water target',profile.daily_water_target==null?null:`${profile.daily_water_target} ml`]];
        host.innerHTML=`<div class="detail-title"><div><span class="section-label">Member profile</span><h1>${esc(u.name)}</h1><p>${esc(u.email)}</p></div><span class="status-badge status-${u.status==='active'?'active':u.status==='warned'?'pending':'suspended'}">${esc(u.status)}</span></div><section class="detail-card"><h2>Account details</h2><div class="detail-facts">${details.map(([label,value])=>`<span><b>${esc(label)}</b>${displayValue(value)}</span>`).join('')}</div></section><section class="detail-card"><h2>Health profile</h2><div class="detail-facts">${profileFacts.map(([label,value])=>`<span><b>${esc(label)}</b>${displayValue(value)}</span>`).join('')}</div></section><div class="detail-columns"><section class="detail-card"><h2>Allergies</h2><ul>${(u.allergies||[]).map(x=>`<li>${esc(localValue(x)||t('Translation unavailable'))}${x.severity?` · ${esc(x.severity)}`:''}</li>`).join('')||'<li>None recorded</li>'}</ul></section><section class="detail-card"><h2>Dietary preferences</h2><ul>${(u.dietary_preferences||[]).map(x=>`<li>${esc(localValue(x)||t('Translation unavailable'))}</li>`).join('')||'<li>None recorded</li>'}</ul></section></div><section class="detail-card"><h2>Activity summary</h2><p>${esc(u.saved_recipes_count)} saved recipes · ${esc(u.ratings_count??(u.ratings||[]).length)} ratings</p><ul>${(u.ratings||[]).map(x=>`<li>${esc(x.recipe||'Recipe')} · ${esc(x.rating)}/5${x.review?` — ${esc(x.review)}`:''}</li>`).join('')||'<li>No ratings yet</li>'}</ul></section>`;
    }
    let recipeLookups=null, editingRecipe=null;
    function field(name,label,type='text',required=true){const attr=required?'required':'';const control=type==='textarea'?`<textarea data-recipe-field="${name}" class="input-field" ${attr}></textarea>`:`<input data-recipe-field="${name}" type="${type}" class="input-field" ${type==='number'?'step="any" min="0"':''} ${attr}>`;return `<label class="api-form-field">${label}${control}</label>`}
    let recipeLookupLocale=null;
    async function prepareRecipeEditor(){const locale=window.SahteinLang?.getLanguage?.()||'ar';if(!recipeLookups||recipeLookupLocale!==locale){recipeLookups=await api.get(`/admin/lookups?locale=${locale}`);recipeLookupLocale=locale}const modal=document.getElementById('recipeModal'),content=modal?.querySelector('.modal-content');if(!content)return;const actions=content.querySelector('.modal-actions');content.querySelectorAll('.input-group').forEach(el=>el.hidden=true);const t=value=>window.SahteinLang?.t?.(value)||value;const intro=content.querySelector('p');if(intro)intro.textContent=t('Recipe fields use the currently selected language. Switch languages to edit the other version.');content.querySelector('.api-recipe-fields')?.remove();const holder=document.createElement('div');holder.className='api-recipe-fields';const rtl=locale==='ar'?'rtl':'ltr';holder.innerHTML=`<div class="api-form-grid"><label class="api-form-field">${t('Category')}<select data-recipe-field="category_id" class="input-field" required><option value="" disabled>${t('Choose a category')}</option>${recipeLookups.categories.map(x=>`<option value="${x.id}">${esc(x.name||t('Translation unavailable'))}</option>`).join('')}</select></label>${field('title',t(locale==='ar'?'Recipe title (Arabic)':'Recipe title (English)'))}${field('description',t(locale==='ar'?'Description (Arabic)':'Description (English)'),'textarea')}${field('instructions',t(locale==='ar'?'Instructions (Arabic)':'Instructions (English)'),'textarea')}${field('preparation_time',t('Prep minutes'),'number')}${field('cooking_time',t('Cook minutes'),'number')}${field('servings',t('Servings'),'number')}${field('calories_per_serving',t('Calories per serving'),'number',false)}${field('protein_per_serving',t('Protein per serving'),'number',false)}${field('carbs_per_serving',t('Carbohydrates per serving'),'number',false)}${field('fat_per_serving',t('Fat per serving'),'number',false)}${field('fiber_per_serving',t('Fiber per serving'),'number',false)}${field('source_url',t('Source URL (optional)'),'url',false)}${field('video_url',t('Recipe video URL (optional)'),'url',false)}<label class="api-form-field">${t('Difficulty')}<select data-recipe-field="difficulty" class="input-field"><option value="easy">easy</option><option value="medium">medium</option><option value="hard">hard</option></select></label><label class="api-form-field">${t('Status')}<select data-recipe-field="status" class="input-field"><option value="draft">draft</option><option value="published">published</option></select></label><div class="api-ingredients-editor"><h4>${t('Ingredients')}</h4><div id="apiIngredientRows"></div><button type="button" class="btn btn-sm btn-outline" id="apiAddIngredient">${t('Add ingredient')}</button><button type="button" class="btn btn-sm btn-outline" id="apiCreateIngredient">${locale === 'ar' ? 'إنشاء مكوّن جديد' : 'Create new ingredient'}</button></div></div><div class="api-checkbox-groups">${[['tag_ids','Tags',recipeLookups.tags],['meal_type_ids','Meal types',recipeLookups.meal_types],['dietary_preference_ids','Dietary preferences',recipeLookups.dietary_preferences]].map(([key,title,list])=>`<fieldset><legend>${t(title)}</legend>${(list||[]).map(x=>`<label><input type="checkbox" data-recipe-list="${key}" value="${x.id}"> ${esc(x.name||t('Translation unavailable'))}</label>`).join(' ')}</fieldset>`).join('')}</div>`;holder.querySelectorAll('input,textarea').forEach(el=>el.setAttribute('dir',rtl));content.insertBefore(holder,actions);document.getElementById('apiAddIngredient').onclick=()=>appendIngredientRow();document.getElementById('apiCreateIngredient').onclick=()=>createRecipeIngredient(locale);appendIngredientRow();}
    function createRecipeIngredient(locale) {
        openEntityForm({
            title: locale === 'ar' ? 'إنشاء مكوّن جديد' : 'Create new ingredient',
            fields: ingredientFields(),
            initial: {default_unit: 'g'},
            save: async payload => {
                const {ingredient} = await api.post('/admin/ingredients', {...payload, locale});
                const item = {id: ingredient.id, name: payload.name, default_unit: ingredient.default_unit};
                recipeLookups.ingredients.push(item);
                const selects = [...document.querySelectorAll('#apiIngredientRows [data-ingredient-id]')];
                for (const select of selects) {
                    const option = new Option(item.name, item.id);
                    option.dataset.unit = item.default_unit;
                    select.add(option);
                }
                const empty = selects.find(select => !select.value);
                if (empty) {
                    empty.value = item.id;
                    empty.closest('.api-ingredient-row').querySelector('[data-ingredient-unit]').value = item.default_unit;
                } else {
                    appendIngredientRow({ingredient_id: item.id, unit: item.default_unit});
                }
                notify(t('Ingredient added successfully.'));
            },
        });
    }

    function appendIngredientRow(value={}){const holder=document.getElementById('apiIngredientRows');if(!holder||!recipeLookups)return;const t=value=>window.SahteinLang?.t?.(value)||value;const row=document.createElement('div');row.className='api-ingredient-row';row.innerHTML=`<select class="input-field" data-ingredient-id aria-label="${t('Ingredient')}" required><option value="">${t('Ingredient')}</option>${recipeLookups.ingredients.map(x=>`<option value="${x.id}" data-unit="${esc(x.default_unit)}">${esc(x.name||t('Translation unavailable'))}</option>`).join('')}</select><input class="input-field" data-ingredient-quantity type="number" min="0.001" step="any" placeholder="${t('Quantity')}" aria-label="${t('Quantity')}" required><input class="input-field" data-ingredient-unit placeholder="${t('Unit')}" aria-label="${t('Unit')}" required><button type="button" class="btn btn-sm btn-outline" aria-label="${t('Remove ingredient')}">${t('Remove')}</button>`;const select=row.querySelector('[data-ingredient-id]'),quantity=row.querySelector('[data-ingredient-quantity]'),unit=row.querySelector('[data-ingredient-unit]');if(value.ingredient_id)select.value=value.ingredient_id;quantity.value=value.quantity??1;unit.value=value.unit??select.selectedOptions[0]?.dataset.unit??'g';select.onchange=()=>{if(!value.unit)unit.value=select.selectedOptions[0]?.dataset.unit||'g'};row.querySelector('button').onclick=()=>{if(holder.children.length>1)row.remove()};holder.append(row);}
    function showRecipeModal(recipe=null){editingRecipe=recipe?.id||null;prepareRecipeEditor().then(()=>{const modal=document.getElementById('recipeModal');modal.classList.add('active');const val={...recipe};document.querySelectorAll('[data-recipe-field]').forEach(el=>{const k=el.dataset.recipeField;el.value=val[k]??({status:'draft',difficulty:'medium'}[k]||'')});const rows=document.getElementById('apiIngredientRows');rows.innerHTML='';(recipe?.ingredients?.length?recipe.ingredients:[{}]).forEach(item=>appendIngredientRow(item));document.querySelectorAll('[data-recipe-list]').forEach(el=>{const rel={tag_ids:recipe?.tags,meal_type_ids:recipe?.meal_types,dietary_preference_ids:recipe?.dietary_preferences}[el.dataset.recipeList]||[];el.checked=rel.some(x=>String(x.id)===el.value)});document.getElementById('recipeModalTitle').textContent=recipe?'Edit Recipe':'Add New Recipe'}).catch(err=>notify(err.message));}
    async function saveRecipe(){const payload={locale:window.SahteinLang?.getLanguage?.()||'ar'};document.querySelectorAll('[data-recipe-field]').forEach(el=>{let v=el.value;const k=el.dataset.recipeField;if(['category_id','preparation_time','cooking_time','servings'].includes(k))v=Number(v);else if(['calories_per_serving','protein_per_serving','carbs_per_serving','fat_per_serving','fiber_per_serving'].includes(k))v=v===''?null:Number(v);else if(['source_url','video_url'].includes(k))v=v.trim()||null;payload[k]=v});payload.ingredients=[...document.querySelectorAll('.api-ingredient-row')].map(row=>({ingredient_id:Number(row.querySelector('[data-ingredient-id]').value),quantity:Number(row.querySelector('[data-ingredient-quantity]').value),unit:row.querySelector('[data-ingredient-unit]').value.trim()}));for(const key of ['tag_ids','meal_type_ids','dietary_preference_ids'])payload[key]=[...document.querySelectorAll(`[data-recipe-list="${key}"]:checked`)].map(el=>Number(el.value));try{if(editingRecipe)await api.put(`/admin/recipes/${editingRecipe}`,payload);else await api.post('/admin/recipes',payload);document.getElementById('recipeModal').classList.remove('active');notify('Recipe saved.');await recipes()}catch(err){notify(Object.values(err.errors||{}).flat().join(' ')||err.message)}}
    function drawChart(id, type, labels, values, colors) {
        const canvas = document.getElementById(id);
        if (!canvas) return;
        const wrapper = canvas.parentElement;
        if (!values.some(value => Number(value) > 0)) {
            const empty = document.createElement('p');
            empty.className = 'admin-chart-empty';
            empty.textContent = t('No recipe data for this chart yet.');
            wrapper.replaceWith(empty);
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
    async function dashboard(){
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
    async function aiRecipes(){const p=new URLSearchParams({page:String(currentPage),source_type:'ai'});const status=document.getElementById('aiStatusFilter')?.value;if(status)p.set('status',status);const d=await api.get('/admin/recipes?'+p);const table=document.getElementById('aiRecipeTable');if(!table)return;const body=table.querySelector('tbody');body.innerHTML=d.data.map(r=>`<tr><td><strong>${esc(localValue(r,'title'))}</strong></td><td>${esc(r.admin?.name||'Admin')}</td><td>${r.created_at?new Date(r.created_at).toLocaleDateString():''}</td><td><span class="status-badge ${r.status==='published'?'status-active':'status-pending'}">${esc(r.status)}</span></td><td class="action-links">${r.status==='published'?`<button data-ai-status="draft" data-id="${r.id}">Unpublish</button>`:`<button data-ai-status="published" data-id="${r.id}">Publish</button>`}<a href="admin-recipes.html?edit=${r.id}">Edit</a></td></tr>`).join('')||`<tr><td colspan="5" class="admin-table-empty">${esc(t('No AI generated recipes found.'))}</td></tr>`;const count=document.getElementById('aiRecipeCount');if(count)count.textContent=d.total;addApiControls(table);pager(table.closest('.table-container'),d);}
    let taxType='tags', taxEditId=null;
    async function taxonomies(){const t=value=>window.SahteinLang?.t?.(value)||value;const params=new URLSearchParams({page:String(currentPage)});const search=document.getElementById('taxSearch')?.value.trim(),status=document.getElementById('taxStatus')?.value;if(search)params.set('search',search);if(status!=='')params.set('is_active',status);const d=await api.get(`/admin/${taxType}?${params}`);const table=document.getElementById('taxTable');if(!table)return;const isTag=taxType==='tags';const labels={name:t('Name'),slug:t('Slug'),count:t(isTag?'Recipes':'Users'),status:t('Status'),actions:t('Actions')};document.getElementById('taxTitle').innerHTML=`${t(isTag?'Recipe tags':'Allergies')} (<span id="taxCount">${d.total}</span>)`;document.getElementById('taxHead').innerHTML=`<th>${labels.name}</th><th>${labels.slug}</th><th>${labels.count}</th><th>${labels.status}</th><th>${labels.actions}</th>`;table.querySelector('tbody').innerHTML=d.data.map(x=>`<tr><td data-label="${esc(labels.name)}" dir="auto">${esc(x.name||t('Translation unavailable'))}</td><td data-label="${esc(labels.slug)}"><bdi>${esc(x.slug)}</bdi></td><td data-label="${esc(labels.count)}"><bdi>${isTag?(x.recipes_count||0):(x.users_count||0)}</bdi></td><td data-label="${esc(labels.status)}"><span class="status-badge ${x.is_active?'status-active':'status-draft'}">${t(x.is_active?'Active':'Inactive')}</span></td><td data-label="${esc(labels.actions)}" class="action-links"><button data-tax-edit="${x.id}">${t('Edit')}</button><button class="delete" data-tax-delete="${x.id}">${t('Delete')}</button></td></tr>`).join('')||`<tr><td colspan="5">${t('No entries found.')}</td></tr>`;addApiControls(table);pager(table.closest('.table-container'),d);}
    function taxFormSetup(item=null){taxEditId=item?.id||null;const form=document.getElementById('taxForm');form.reset();form.elements.is_active.checked=item?Boolean(item.is_active):true;form.elements.name.value=item?.name||'';form.elements.slug.value=item?.slug||'';const language=window.SahteinLang?.getLanguage?.()||'ar';document.getElementById('taxNameLabel').firstChild.textContent=t(language==='ar'?'Name (Arabic)':'Name (English)');form.elements.name.dir=language==='ar'?'rtl':'ltr';const extraLabel=document.getElementById('taxExtraLabel');extraLabel.firstChild.textContent=t(taxType==='tags'?'Color (optional)':'Icon (optional)');extraLabel.querySelector('input').name=taxType==='tags'?'color':'icon';extraLabel.querySelector('input').value=item?.[taxType==='tags'?'color':'icon']||'';document.getElementById('taxDescriptionEn').hidden=taxType==='tags';document.getElementById('taxDescriptionEn').firstChild.textContent=t(language==='ar'?'Description (Arabic)':'Description (English)');form.elements.description.value=item?.description||'';form.elements.description.dir=language==='ar'?'rtl':'ltr';document.getElementById('taxFormTitle').textContent=t(item?(taxType==='tags'?'Edit recipe tag':'Edit allergy'):(taxType==='tags'?'Add recipe tag':'Add allergy'));document.getElementById('taxModal').classList.add('open');}
    const taxSlug=value=>value.toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    document.getElementById('taxSearchBtn')?.addEventListener('click',()=>{currentPage=1;taxonomies()});document.getElementById('taxStatus')?.addEventListener('change',()=>{currentPage=1;taxonomies()});document.getElementById('taxSearch')?.addEventListener('input',()=>{clearTimeout(window._taxTimer);window._taxTimer=setTimeout(()=>{currentPage=1;taxonomies()},250)});document.querySelectorAll('[data-tax-type]').forEach(btn=>btn.addEventListener('click',()=>{taxType=btn.dataset.taxType;currentPage=1;document.querySelectorAll('[data-tax-type]').forEach(x=>x.classList.toggle('active',x===btn));taxonomies()}));document.getElementById('taxAdd')?.addEventListener('click',()=>taxFormSetup());for (const id of ['taxCancel','taxClose']) document.getElementById(id)?.addEventListener('click',()=>dismissModal(document.getElementById('taxModal')));document.querySelector('#taxForm [name="name"]')?.addEventListener('input',e=>{if(!taxEditId)document.querySelector('#taxForm [name="slug"]').value=taxSlug(e.target.value)});document.getElementById('taxForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,locale=window.SahteinLang?.getLanguage?.()||'ar',body={locale,name:f.elements.name.value.trim(),slug:f.elements.slug.value.trim(),is_active:f.elements.is_active.checked};const extraInput=document.querySelector('#taxExtraLabel input'),extra=extraInput?.name;if(extra&&extraInput.value.trim())body[extra]=extraInput.value.trim();if(taxType==='allergies')body.description=f.elements.description.value;try{if(taxEditId)await api.put(`/admin/${taxType}/${taxEditId}`,body);else await api.post(`/admin/${taxType}`,body);document.getElementById('taxModal').classList.remove('open');await taxonomies();notify('Saved successfully.')}catch(err){notify(Object.values(err.errors||{}).flat().join(' ')||err.message)}});
    document.addEventListener('click',async e=>{const control=e.target.closest('[data-user-status],[data-ai-status],[data-tax-edit],[data-tax-delete],[data-entity-delete],[data-entity-edit],[data-ingredient-delete],[data-ingredient-edit],[data-recipe-delete],[data-recipe-view],[data-recipe-edit],[data-user-view]');if(!control)return;e.preventDefault();e.stopImmediatePropagation();try{
        if(control.dataset.userStatus){await api.patch(`/admin/users/${control.dataset.id}/status`,{status:control.dataset.userStatus});notify('User status updated.');await users();}
        else if(control.dataset.aiStatus){await api.patch(`/admin/recipes/${control.dataset.id}`,{status:control.dataset.aiStatus});await aiRecipes();}
        else if(control.dataset.taxEdit){const result=await api.get(`/admin/${taxType}/${control.dataset.taxEdit}`);taxFormSetup(result[taxType==='tags'?'tag':'allergy']);}
        else if(control.dataset.taxDelete){openConfirmModal('Delete this entry?','This entry will be removed if no records depend on it.',async()=>{await api.delete(`/admin/${taxType}/${control.dataset.taxDelete}`);await taxonomies()})}
        else if(control.dataset.userView){location.href=`admin-user-detail.html?id=${encodeURIComponent(control.dataset.userView)}`}
        else if(control.dataset.recipeView){location.href=`admin-recipe-detail.html?id=${encodeURIComponent(control.dataset.recipeView)}`}
        else if(control.dataset.entityDelete){openConfirmModal('Delete this entry?','This entry will be removed if no recipes depend on it.',async()=>{await api.delete(`/admin/${control.dataset.endpoint}/${control.dataset.entityDelete}`);await categories()})}
        else if(control.dataset.entityEdit){const endpoint=control.dataset.endpoint,id=control.dataset.entityEdit;const obj=await api.get(`/admin/${endpoint}/${id}`);const item=obj.category||obj.meal_type||obj.dietary_preference;openEntityForm({title:`Edit ${endpoint==='meal-types'?'meal type':endpoint==='dietary-preferences'?'dietary preference':'category'}`,fields:categoryFields(endpoint,item),initial:item,save:async payload=>{await api.put(`/admin/${endpoint}/${id}`,payload);await categories()}})}
        else if(control.dataset.ingredientDelete){openConfirmModal('Delete ingredient?','This ingredient cannot be deleted while recipes or substitutions use it.',async()=>{await api.delete(`/admin/ingredients/${control.dataset.ingredientDelete}`);await ingredients()})}
        else if(control.dataset.ingredientEdit){const d=await api.get(`/admin/ingredients/${control.dataset.ingredientEdit}`);const x=d.ingredient;openEntityForm({title:t('Edit ingredient'),fields:ingredientFields(),initial:x,save:async payload=>{await api.put(`/admin/ingredients/${x.id}`,payload);await ingredients()}})}
        else if(control.dataset.recipeDelete){openConfirmModal('Delete recipe?','This recipe will be removed from the site.',async()=>{await api.delete(`/admin/recipes/${control.dataset.recipeDelete}`);await recipes()})}
        else if(control.dataset.recipeEdit){const data=await api.get(`/admin/recipes/${control.dataset.recipeEdit}`);showRecipeModal(data.recipe)}
    }catch(err){notify(Object.values(err.errors||{}).flat().join(' ')||err.message,true)}
    },true);
    document.addEventListener('click',e=>{const b=e.target.closest('[data-api-page]');if(b){currentPage=Number(b.dataset.apiPage);load();}},true);
    document.querySelectorAll('[data-action="search-users"],[data-action="filter-ingredients"],[data-action="filter-recipes"]').forEach(b=>b.addEventListener('click',()=>{currentPage=1;load()}));
    ['userSearch','userStatusFilter','ingredientSearch','ingredientMinCalories','ingredientMaxCalories','recipeSearch'].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener('input',()=>{clearTimeout(el._apiTimer);el._apiTimer=setTimeout(()=>{currentPage=1;load()},300)});if(el&&el.tagName==='SELECT')el.addEventListener('change',()=>{currentPage=1;load()})});
    ['filterCuisine','filterMeal','filterDiet','aiStatusFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',()=>{currentPage=1;load()}));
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
        if(action==='export-ai-report'||action==='export-users'||action==='export-ingredients'){e.preventDefault();e.stopImmediatePropagation();const file=location.pathname.split('/').pop();const table=file==='admin-ai-recipes.html'?document.getElementById('aiRecipeTable'):file==='admin-users.html'?document.getElementById('usersTable'):file==='admin-ingredients.html'?document.getElementById('ingredientsTable'):document.getElementById('recipeTableBody')?.closest('table');if(table){const lines=[...table.querySelectorAll('tr')].map(row=>[...row.querySelectorAll('th,td')].map(cell=>'"'+(cell.innerText||'').replace(/\s+/g,' ').trim().replace(/"/g,'""')+'"').join(','));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));a.download='tabkha-'+file.replace('.html','')+'.csv';a.click();URL.revokeObjectURL(a.href)}return;}
    },true);
    document.addEventListener('click',e=>{if(e.target.closest('[data-action="exit-admin"]')){e.preventDefault();e.stopImmediatePropagation();api.logout().finally(()=>location.replace('admin-login.html'))}},true);
    api.requireAdmin().then(async user=>{if(!user)return;try{await load()}finally{document.body.classList.remove('admin-api-pending')}});
})();
