(function () {
    'use strict';
    const api = window.SahteinApi;
    const form = document.getElementById('mealPlanForm');
    if (!form) return;
    const $ = id => document.getElementById(id);
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const today = new Date();
    const dateInput = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
    const end = new Date(today); end.setDate(end.getDate()+6);
    form.elements.start_date.value = dateInput(today);
    form.elements.end_date.value = dateInput(end);
    let recipes = [], mealTypes = [];
    const params = new URLSearchParams(window.location.search);
    const requestedRecipe = params.get('recipe_id');
    const requestedServings = Number(params.get('servings'));
    let pendingSelection = /^\d+$/.test(requestedRecipe || '') ? requestedRecipe : null;
    let editingPlan = null;
    const rowSources = new WeakMap();
    const cancelEdit = document.createElement('button');
    cancelEdit.type = 'button';
    cancelEdit.className = 'btn btn-outline';
    cancelEdit.hidden = true;
    form.querySelector('[type="submit"]').after(cancelEdit);
    let agendaPlan = null;
    let agendaOffset = 0;
    const localDate = value => new Date(`${String(value).slice(0, 10)}T12:00:00`);
    const t = label => window.SahteinLang?.t(label) || label;
    const showMessage = (text, error = false) => { $('mealPlannerMessage').textContent = text; $('mealPlannerMessage').style.color = error ? '#b42318' : ''; };
    const recipeLabel = row => window.SahteinLang?.value(row, 'title') ?? '';
    const recipePhoto = recipe => {
        if (!recipe?.image) return '';
        const site = (window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/api\/?$/, '');
        const src = /^https?:\/\//i.test(recipe.image) ? recipe.image : `${site}/${recipe.image.replace(/^\/+/, '')}`;
        return `<img class="meal-agenda-photo" src="${esc(src)}" alt="" loading="lazy" width="96" height="64">`;
    };
    $('mealAgendaDays').addEventListener('error', event => {
        if (event.target.matches('.meal-agenda-photo')) event.target.remove();
    }, true);
    function addRow(meal = {}) {
        const wrap = document.createElement('div'); wrap.className = 'planned-meal-row';
        const opts = recipes.map(r => `<option value="${r.id}">${esc(recipeLabel(r))}</option>`).join('');
        const types = mealTypes.map(t => `<option value="${t.id}">${esc(window.SahteinLang?.value(t) || t.name)}</option>`).join('');
        wrap.innerHTML = `<label>Date<input type="date" class="input-field" data-date required value="${esc(form.elements.start_date.value)}"></label><label>Meal type<select class="input-field" data-type><option value="">Choose meal type</option>${types}</select></label><label>Recipe<select class="input-field" data-recipe><option value="">Choose a recipe</option>${opts}</select></label><label>Servings<input class="input-field" data-servings type="number" min="0.25" max="100" step="0.25" value="1" required></label><button class="btn btn-outline" type="button" data-remove aria-label="Remove meal">Remove</button>`;
        wrap.querySelector('[data-remove]').addEventListener('click', () => wrap.remove());
        $('plannedMealRows').append(wrap);
        if (meal.recipe_id) wrap.querySelector('[data-recipe]').value = meal.recipe_id;
        if (meal.meal_type_id) wrap.querySelector('[data-type]').value = meal.meal_type_id;
        if (meal.scheduled_date) wrap.querySelector('[data-date]').value = meal.scheduled_date.slice(0, 10);
        if (meal.servings != null) wrap.querySelector('[data-servings]').value = meal.servings;
        rowSources.set(wrap, meal);
    }
    function showAgenda() {
        const host = $('mealAgendaDays');
        const range = $('mealAgendaRange');
        const controls = $('mealAgendaControls');
        if (!agendaPlan) {
            controls.hidden = true;
            range.textContent = '';
            host.innerHTML = `<p class="meal-agenda-empty">${t('No active plan. Choose recipes and build your week below.')}</p>`;
            return;
        }
        const locale = window.SahteinLang?.getLanguage() || 'ar';
        const first = localDate(agendaPlan.start_date);
        const endDate = localDate(agendaPlan.end_date);
        first.setDate(first.getDate() + agendaOffset);
        const days = [];
        for (let index = 0; index < 7; index++) {
            const day = new Date(first);
            day.setDate(day.getDate() + index);
            if (day > endDate) break;
            days.push(day);
        }
        const dateFormat = new Intl.DateTimeFormat(locale, {month:'short', day:'numeric'});
        const weekdayFormat = new Intl.DateTimeFormat(locale, {weekday:'short'});
        const lastDay = days.at(-1);
        const nextDay = new Date(lastDay);
        nextDay.setDate(nextDay.getDate() + 1);
        controls.hidden = agendaOffset === 0 && nextDay > endDate;
        $('previousMealWeek').disabled = agendaOffset === 0;
        $('nextMealWeek').disabled = nextDay > endDate;
        range.textContent = `${agendaPlan.title} · ${dateFormat.formatRange(first, lastDay)}`;
        host.innerHTML = `<ol class="meal-agenda-days">${days.map(day => {
            const iso = dateInput(day);
            const meals = (agendaPlan.meals || []).filter(meal => String(meal.scheduled_date).slice(0,10) === iso);
            return `<li class="meal-agenda-day"><time datetime="${iso}" ${iso === dateInput(today) ? 'aria-current="date"' : ''}><strong>${weekdayFormat.format(day)}</strong>${dateFormat.format(day)}</time>${meals.length ? `<ul>${meals.map(meal => `<li>${recipePhoto(meal.recipe)}<bdi>${esc(meal.recipe?.title || meal.custom_meal_name || t('Meal'))}</bdi></li>`).join('')}</ul>` : `<span class="meal-agenda-empty">${t('No meals planned')}</span>`}</li>`;
        }).join('')}</ol>`;
    }
    function moveAgenda(event, offset) {
        agendaOffset += offset;
        showAgenda();
        if (event.currentTarget.disabled) {
            $(offset > 0 ? 'previousMealWeek' : 'nextMealWeek').focus();
        }
    }
    $('previousMealWeek').addEventListener('click', event => moveAgenda(event, -7));
    $('nextMealWeek').addEventListener('click', event => moveAgenda(event, 7));

    async function loadPlans() {
        const host = $('mealPlansList'); host.innerHTML = '<p class="recipe-loading">Loading your plans…</p>';
        try {
            const result = await api.request('/user/meal-plans');
            const available = (result.data || []).filter(plan => plan.status === 'active' &&
                localDate(plan.start_date) <= localDate(plan.end_date));
            const todayKey = dateInput(today);
            const active = available.find(plan => String(plan.start_date).slice(0,10) <= todayKey &&
                String(plan.end_date).slice(0,10) >= todayKey) || available[0] || null;
            if (active?.id !== agendaPlan?.id) agendaOffset = 0;
            agendaPlan = active;
            showAgenda();
            host.innerHTML = (result.data || []).map(plan => `<article class="meal-plan-card"><div class="meal-plan-card-head"><div><span class="meal-plan-status ${esc(plan.status)}">${esc(plan.status)}</span><h3>${esc(plan.title)}</h3><p><i class="fa-regular fa-calendar"></i> ${esc(plan.start_date)} – ${esc(plan.end_date)}</p></div><div class="meal-plan-card-actions"><button class="btn btn-outline btn-sm notranslate" data-edit="${plan.id}">${window.SahteinLang?.isArabic() ? 'تعديل الخطة' : 'Edit plan'}</button><button class="btn btn-outline btn-sm" data-toggle="${plan.id}" data-status="${plan.status === 'active' ? 'archived' : 'active'}">${plan.status === 'active' ? 'Archive' : 'Restore'}</button><button class="btn btn-outline btn-sm" data-delete="${plan.id}"><i class="fa-regular fa-trash-can"></i> Delete</button></div></div><div class="meal-plan-card-meals"><strong>${(plan.meals || []).length} planned meal${(plan.meals || []).length === 1 ? '' : 's'}</strong><ul class="planned-meal-list">${(plan.meals || []).map(meal => `<li><span class="planned-meal-date">${esc(meal.scheduled_date)}</span><span>${esc(meal.meal_type?.name || 'Meal')}</span><span>${esc(meal.recipe?.title || meal.custom_meal_name || 'Custom meal')} × ${esc(meal.servings)}${meal.portion_nutrition?.calories != null ? ` · ~${esc(meal.portion_nutrition.calories)} ${window.SahteinLang?.isArabic() ? 'سعرة' : 'kcal'}` : ''}</span></li>`).join('') || '<li>No meals added yet.</li>'}</ul></div></article>`).join('') || '<div class="meal-plan-empty"><span><i class="fa-regular fa-calendar"></i></span><h3>No plans saved yet</h3><p>Create your first meal plan above and it will appear here.</p></div>';
        } catch (error) {
            $('mealAgendaDays').textContent = t('Could not load your meal plans.');
            host.innerHTML = `<p class="recipe-empty">Could not load your plans: ${esc(error.message)}</p>`;
        }
    }
    function stopEditing() {
        editingPlan = null;
        cancelEdit.hidden = true;
        form.reset();
        form.elements.start_date.value = dateInput(today);
        form.elements.end_date.value = dateInput(end);
        $('plannedMealRows').replaceChildren();
        addRow();
    }
    cancelEdit.addEventListener('click', stopEditing);
    $('addPlannedMeal').addEventListener('click', () => addRow());
    form.elements.start_date.addEventListener('change', () => { $('plannedMealRows').querySelectorAll('[data-date]').forEach(input => { if (!input.value) input.value = form.elements.start_date.value; }); });
    form.addEventListener('submit', async event => {
        event.preventDefault(); const button = form.querySelector('[type="submit"]'); button.disabled = true;
        const meals = [...$('plannedMealRows').querySelectorAll('.planned-meal-row')].map(row => { const source = rowSources.get(row); return {custom_meal_name: source?.custom_meal_name, custom_calories: source?.custom_calories, custom_protein: source?.custom_protein, custom_carbs: source?.custom_carbs, custom_fat: source?.custom_fat, notes: source?.notes, scheduled_date: row.querySelector('[data-date]').value, meal_type_id: row.querySelector('[data-type]').value || null, recipe_id: row.querySelector('[data-recipe]').value || null, servings: Number(row.querySelector('[data-servings]').value)}; });
        if (!meals.length) { showMessage('Add at least one meal before saving your plan.', true); button.disabled = false; return; }
        if (meals.some(meal => !meal.recipe_id && !meal.custom_meal_name)) { showMessage('Choose a recipe for each planned meal.', true); button.disabled = false; return; }
        showMessage('Saving your meal plan…');
        $('mealPlannerMessage').classList.add('brand-working');
        try {
            await api.request(editingPlan ? `/user/meal-plans/${editingPlan}` : '/user/meal-plans', {method:editingPlan ? 'PUT' : 'POST', body:{title:form.elements.title.value.trim(),plan_type:(new Date(form.elements.end_date.value)-new Date(form.elements.start_date.value)) < 2*86400000 ? 'daily':'weekly',start_date:form.elements.start_date.value,end_date:form.elements.end_date.value,daily_calorie_target:form.elements.daily_calorie_target.value ? Number(form.elements.daily_calorie_target.value):null,meals}});
            stopEditing(); showMessage('Meal plan saved.'); await loadPlans();
        } catch (error) { showMessage(error.message, true); }
        finally { button.disabled = false; $('mealPlannerMessage').classList.remove('brand-working'); }
    });
    $('mealPlansList').addEventListener('click', async event => {
        const toggle = event.target.closest('[data-toggle]'), remove = event.target.closest('[data-delete]'); const edit = event.target.closest('[data-edit]'); if (!toggle && !remove && !edit) return;
        try {
            if (edit) {
                const {meal_plan: plan} = await api.request(`/user/meal-plans/${edit.dataset.edit}`);
                for (const meal of plan.meals) {
                    if (meal.recipe_id && !meal.recipe) {
                        showMessage(window.SahteinLang?.isArabic()
                            ? 'تحتوي الخطة على وصفة غير متاحة بهذه اللغة.'
                            : 'The plan contains a recipe unavailable in this language.', true);
                        return;
                    }
                    if (meal.recipe && !recipes.some(recipe => recipe.id === meal.recipe.id)) recipes.push(meal.recipe);
                }
                editingPlan = plan.id;
                form.elements.title.value = plan.title;
                form.elements.start_date.value = plan.start_date.slice(0, 10);
                form.elements.end_date.value = plan.end_date.slice(0, 10);
                form.elements.daily_calorie_target.value = plan.daily_calorie_target ?? '';
                $('plannedMealRows').replaceChildren();
                plan.meals.forEach(addRow);
                cancelEdit.textContent = window.SahteinLang?.isArabic() ? 'إلغاء التعديل' : 'Cancel edit';
                cancelEdit.hidden = false;
                form.elements.title.focus();
                return;
            }
            if (remove) {
                const prompt = window.SahteinLang?.isArabic() ? 'هل تريد حذف خطة الوجبات؟' : 'Delete this meal plan?';
                if (!await window.confirmDialog(prompt)) return;
                await api.request(`/user/meal-plans/${remove.dataset.delete}`, {method:'DELETE'});
                if (String(editingPlan) === remove.dataset.delete) stopEditing();
            }
            else { const id=toggle.dataset.toggle; const {meal_plan:p}=await api.request(`/user/meal-plans/${id}`); await api.request(`/user/meal-plans/${id}`,{method:'PUT',body:{title:p.title,plan_type:p.plan_type,start_date:String(p.start_date).slice(0,10),end_date:String(p.end_date).slice(0,10),status:toggle.dataset.status,daily_calorie_target:p.daily_calorie_target}}); }
            await loadPlans();
        } catch (error) { showMessage(error.message, true); }
    });
    async function refreshLocale() {
        try {
            const [recipeData, lookups] = await Promise.all([api.request('/recipes?per_page=100'), api.request('/lookups?groups=meal_types')]);
            recipes=recipeData.data||[]; mealTypes=lookups.meal_types||[];
            if (pendingSelection && !recipes.some(recipe => String(recipe.id) === pendingSelection)) {
                const {recipe} = await api.request(`/recipes/${pendingSelection}`).catch(() => ({}));
                if (recipe) recipes.unshift(recipe);
            }
            document.querySelectorAll('[data-recipe]').forEach(select=>{const selected=select.value;select.innerHTML='<option value="">Choose a recipe</option>'+recipes.map(r=>`<option value="${r.id}">${esc(recipeLabel(r))}</option>`).join('');select.value=selected;});
            document.querySelectorAll('[data-type]').forEach(select=>{const selected=select.value;select.innerHTML='<option value="">Choose meal type</option>'+mealTypes.map(t=>`<option value="${t.id}">${esc(window.SahteinLang?.value(t)||t.name)}</option>`).join('');select.value=selected;});
            if (!$('plannedMealRows').children.length) addRow();
            if (pendingSelection) {
                const select = $('plannedMealRows').querySelector('[data-recipe]');
                if (recipes.some(recipe => String(recipe.id) === pendingSelection)) {
                    select.value = pendingSelection;
                    if (requestedServings >= 0.25 && requestedServings <= 100 && Number.isInteger(requestedServings * 4)) {
                        select.closest('.planned-meal-row').querySelector('[data-servings]').value = requestedServings;
                    }
                }
                pendingSelection = null;
            }
            await loadPlans();
        } catch(error) { showMessage(error.message,true); }
    }
    refreshLocale();
    window.addEventListener('tabkha:language-changed', refreshLocale);
})();
