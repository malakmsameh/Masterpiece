(function () {
    'use strict';

    const apiBase = (window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
    const siteBase = apiBase.replace(/\/api\/?$/, '');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';
    const tr = value => window.SahteinLang?.t(value) || value;
    const imageUrl = value => /^https?:\/\//i.test(value || '') ? value : `${siteBase}${value?.startsWith('/') ? value : `/${value || ''}`}`;
    const grid = document.getElementById('publicRecipeGrid');
    if (!grid) return;

    const state = { page: 1, lastPage: 1 };
    const feedback=window.TabkhaFeedback, api=window.SahteinApi;
    let listRequest=0;
    const search = document.getElementById('recipeSearch');
    const initialQuery = new URLSearchParams(window.location.search).get('search');
    if (search && initialQuery) search.value = initialQuery.trim().slice(0, 255);
    const category = document.getElementById('recipeCategoryFilter');
    const dietary = document.getElementById('recipeDietFilter');
    const meal = document.getElementById('recipeMealFilter');
    const minCalories = document.getElementById('recipeMinCalories');
    const maxCalories = document.getElementById('recipeMaxCalories');
    const meta = document.getElementById('recipesMeta');
    const filterDialog = document.getElementById('recipeFilterDialog');
    const filters = document.getElementById('recipeFilters');
    const mobileFilters = window.matchMedia('(max-width: 900px)');
    if (filterDialog && filters) {
        const position = document.createComment('Recipe filters position');
        filters.before(position);
        function placeFilters() {
            if (mobileFilters.matches) filterDialog.append(filters);
            else {
                if (filterDialog.open) filterDialog.close();
                position.after(filters);
            }
        }
        placeFilters();
        mobileFilters.addEventListener('change', placeFilters);
        document.getElementById('openRecipeFilters').addEventListener('click', () => filterDialog.showModal());
        document.getElementById('closeRecipeFilters').addEventListener('click', () => filterDialog.close());
    }

    function renderPager(page) {
        const host = document.getElementById('recipePagination');
        if (!host) return;
        state.lastPage = Math.max(1, Number(page.last_page || 1));
        host.innerHTML = `<button class="page-num" data-page="${Math.max(1, page.current_page - 1)}" ${page.current_page <= 1 ? 'disabled' : ''} aria-label="${esc(tr('Previous page'))}"><i class="fa-solid fa-arrow-left"></i></button><span><bdi>${page.current_page}</bdi> ${esc(tr('of'))} <bdi>${state.lastPage}</bdi></span><button class="page-num" data-page="${Math.min(state.lastPage, page.current_page + 1)}" ${page.current_page >= state.last_page ? 'disabled' : ''} aria-label="${esc(tr('Next page'))}"><i class="fa-solid fa-arrow-right"></i></button>`;
    }

    function renderNutrition(recipe) {
        const arabic = window.SahteinLang?.isArabic?.() === true;
        const unavailable = arabic ? '\u0627\u0644\u0642\u064a\u0645 \u0627\u0644\u063a\u0630\u0627\u0626\u064a\u0629 \u063a\u064a\u0631 \u0645\u062a\u0627\u062d\u0629' : 'Nutrition unavailable';
        const empty = () => `<div class="catalog-card-nutrition notranslate"><small>${esc(unavailable)}</small></div>`;
        if (!recipe.nutrition_status || recipe.nutrition_status === 'unverified') return empty();
        const format = (raw, digits) => {
            const value = Number(raw);
            if (raw == null || raw === '' || !Number.isFinite(value) || value < 0) return null;
            return new Intl.NumberFormat(arabic ? 'ar-JO' : 'en', {maximumFractionDigits: digits}).format(value);
        };
        const calories = format(recipe.calories_per_serving, 0);
        const protein = format(recipe.protein_per_serving, 1);
        if (calories === null && protein === null) return empty();
        const estimated = recipe.nutrition_status === 'estimated';
        const serving = arabic
            ? (estimated ? '\u062a\u0642\u0631\u064a\u0628\u064a\u064b\u0627 \u0644\u0643\u0644 \u062d\u0635\u0629' : '\u0644\u0643\u0644 \u062d\u0635\u0629')
            : (estimated ? 'Estimated per serving' : 'Per serving');
        const pill = (amount, unit) => `<span><bdi>${amount ?? '—'}</bdi> ${unit}</span>`;
        return `<div class="catalog-card-nutrition notranslate"><small>${serving}</small><div class="catalog-card-macros">${pill(calories, arabic ? '\u0633\u0639\u0631\u0629' : 'kcal')}${pill(protein, arabic ? '\u063a \u0628\u0631\u0648\u062a\u064a\u0646' : 'g protein')}</div></div>`;
    }

    function renderRecipes(page) {
        const recipes = page.data || [];
        feedback.ready(grid);
        grid.innerHTML = recipes.map(recipe => {
            const photo = recipe.image ? `<img src="${esc(imageUrl(recipe.image))}" alt="${esc(recipe.title)}" class="card-img" loading="lazy" onerror="this.closest('.card-img-wrap').classList.add('image-missing');this.remove()">` : '';
            const categoryName = localeValue(recipe.category) || 'Tabkha recipe';
            const title = localeValue(recipe, 'title');
            const description = localeValue(recipe, 'description');
            const totalTime = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
            return `<a href="recipe-detail.html?id=${encodeURIComponent(recipe.id)}" class="recipe-card" data-allergy-recipe-id="${Number(recipe.id)}"><div class="card-img-wrap ${recipe.image ? '' : 'image-missing'}">${photo}<div class="catalog-card-overlay">${renderNutrition(recipe)}<div class="catalog-card-cta"><span>${esc(tr('Go to recipe'))}</span><svg class="catalog-card-arrow" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h13m-5-5 5 5-5 5"/></svg></div></div></div><div class="card-body"><span class="card-tag notranslate">${esc(categoryName)}</span><h3 class="card-title notranslate">${esc(title)}</h3><p class="card-desc notranslate">${esc(description)}</p><div class="card-meta"><span><i class="fa-regular fa-clock" aria-hidden="true"></i> <bdi>${totalTime}</bdi> ${esc(tr('min'))}</span><span class="catalog-difficulty notranslate">${esc(tr(recipe.difficulty || '—'))}</span></div></div></a>`;
        }).join('') || `<p class="recipe-empty">${esc(tr('No recipes match your search. Try a different term or clear the filters.'))}</p>`;
        if(!recipes.length)feedback.state(grid,{title:feedback.copy('No recipes match your search','لا توجد وصفات مطابقة للبحث','ما لقينا وصفات بتطابق بحثك'),description:feedback.copy('Try a different search or clear the filters.','جرّب بحثاً آخر أو امسح عوامل التصفية.','جرّب كلمة تانية أو امسح الفلاتر.'),retry:()=>document.getElementById('clearRecipeFilters')?.click(),label:feedback.copy('Clear filters','مسح عوامل التصفية','امسح الفلاتر')});
        const from = page.from || 0;
        const to = page.to || 0;
        if (meta) meta.innerHTML = `<span><bdi>${page.total || 0}</bdi> ${esc(tr('published recipes'))}</span><span>${esc(tr('Showing'))} <bdi>${from}–${to}</bdi> ${esc(tr('of'))} <bdi>${page.total || 0}</bdi></span>`;
        renderPager(page);
    }

    async function loadLookups() {
        try {
            const lookups=await api.request('/lookups?groups=categories,dietary_preferences,meal_types');
            [[category, lookups.categories, 'All cuisines'], [dietary, lookups.dietary_preferences, 'Any dietary preference'], [meal, lookups.meal_types, 'Any meal type']].forEach(([select, values, label]) => {
                if (!select) return;
                select.innerHTML = `<option value="">${esc(tr(label))}</option>` + (values || []).map(item => `<option value="${item.id}">${esc(localeValue(item))}</option>`).join('');
            });
            const requestedCategory = new URLSearchParams(window.location.search).get('category_id');
            if (requestedCategory && category && (lookups.categories || []).some(item => String(item.id) === requestedCategory)) {
                category.value = requestedCategory;
            }
        } catch (_) { /* The recipe request below shows the connection error. */ }
    }

    async function loadRecipes() {
        const current=++listRequest;feedback.skeleton(grid,6);
        const params = new URLSearchParams({ page: String(state.page), locale: window.SahteinLang?.getLanguage?.() || 'ar' });
        if (search?.value.trim()) params.set('search', search.value.trim());
        if (category?.value) params.set('category_id', category.value);
        if (dietary?.value) params.set('dietary_preference_id', dietary.value);
        if (meal?.value) params.set('meal_type_id', meal.value);
        if (minCalories?.value) params.set('min_calories', minCalories.value);
        if (maxCalories?.value) params.set('max_calories', maxCalories.value);
        try {
            const payload=await api.request('/recipes?'+params);
            if(current!==listRequest)return;
            renderRecipes(payload);
        } catch (error) {
            if(current!==listRequest)return;
            feedback.state(grid,{error,retry:loadRecipes});
            if (meta) meta.textContent = '';
            document.getElementById('recipePagination')?.replaceChildren();
        }
    }

    document.getElementById('recipeSearchBtn')?.addEventListener('click', () => { state.page = 1; loadRecipes(); });
    search?.addEventListener('keydown', event => { if (event.key === 'Enter') { state.page = 1; loadRecipes(); } });
    document.getElementById('applyRecipeFilters')?.addEventListener('click', () => {
        state.page = 1;
        if (filterDialog?.open) filterDialog.close();
        loadRecipes();
    });
    document.getElementById('clearRecipeFilters')?.addEventListener('click', () => { [category, dietary, meal, minCalories, maxCalories, search].forEach(input => { if (input) input.value = ''; }); state.page = 1; loadRecipes(); });
    document.getElementById('recipePagination')?.addEventListener('click', event => { const button = event.target.closest('[data-page]'); if (button && !button.disabled) { state.page = Number(button.dataset.page); loadRecipes(); window.scrollTo({ top: grid.offsetTop - 120, behavior: 'smooth' }); } });

    const reloadLocale = () => { state.page = 1; feedback.skeleton(grid,6);loadLookups().finally(loadRecipes); };
    reloadLocale();
    window.addEventListener('tabkha:language-changed', reloadLocale);
})();
