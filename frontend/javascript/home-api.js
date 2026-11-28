(function () {
    'use strict';
    const api = window.SahteinApi;
    const recipeGrid = document.getElementById('homeRecipeGrid');
    const extraGrid = document.getElementById('homeMoreRecipes');
    const cuisines = document.getElementById('homeCuisineGrid');
    if (!recipeGrid && !cuisines) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const siteBase = api.base.replace(/\/api\/?$/, '');

    function card(recipe) {
        const image = recipe.image ? `${siteBase}${recipe.image.startsWith('/') ? recipe.image : `/${recipe.image}`}` : '';
        const photo = image ? `<img src="${esc(image)}" alt="${esc(recipe.title)}" class="card-img" loading="lazy" onerror="this.remove();this.parentElement.classList.add('image-missing')">` : '';
        const calorieText = recipe.calories_per_serving == null || recipe.nutrition_status === 'unverified'
            ? 'Nutrition unverified' : `${recipe.nutrition_status === 'estimated' ? '~' : ''}${Math.round(recipe.calories_per_serving)} kcal${recipe.nutrition_status === 'estimated' ? ' estimate' : ''}`;
        const time = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
        return `<a href="pages/recipe-detail.html?id=${encodeURIComponent(recipe.id)}" class="recipe-card"><div class="card-img-wrap ${photo ? '' : 'image-missing'}">${photo}<div class="card-cta"><span>Go to recipe</span><i class="fa-solid fa-arrow-right"></i></div><div class="card-badges"><span class="card-badge"><i class="fa-solid fa-fire"></i> ${esc(calorieText)}</span></div></div><div class="card-body"><span class="card-tag">${esc(recipe.category?.name || 'Sahtein recipe')}</span><h3 class="card-title">${esc(recipe.title)}</h3>${recipe.title_ar ? `<p class="recipe-card-ar" dir="rtl">${esc(recipe.title_ar)}</p>` : ''}<p class="card-desc">${esc(recipe.description || '')}</p><div class="card-meta"><span><i class="fa-regular fa-clock"></i> ${time} min</span><span>${esc(recipe.difficulty || '—')}</span></div></div></a>`;
    }

    async function load() {
        if (recipeGrid) recipeGrid.innerHTML = '<p class="recipe-loading">Loading recipes from Sahtein…</p>';
        if (extraGrid) extraGrid.replaceChildren();
        if (cuisines) cuisines.innerHTML = '<p class="recipe-loading">Loading cuisines…</p>';
        try {
            const [recipes, lookups] = await Promise.all([
                api.request('/recipes?page=1'),
                api.request('/lookups')
            ]);
            const data = recipes.data || [];
            if (recipeGrid) recipeGrid.innerHTML = data.slice(0, 4).map(card).join('') || '<p class="recipe-empty">No published recipes yet.</p>';
            if (extraGrid) extraGrid.innerHTML = data.slice(4, 7).map(card).join('');
            if (cuisines) cuisines.innerHTML = (lookups.categories || []).map((category, index) =>
                `<a href="pages/recipes.html?category_id=${category.id}" class="cuisine-item"><span class="num">${String(index + 1).padStart(2, '0')}</span> ${esc(category.name)} <span class="arrow"><i class="fa-solid fa-arrow-right"></i></span></a>`
            ).join('') || '<p class="recipe-empty">No cuisines have been added yet.</p>';
        } catch (error) {
            if (recipeGrid) recipeGrid.innerHTML = `<p class="recipe-empty">Recipes are unavailable until the Laravel API is running. <small>${esc(error.message)}</small></p>`;
            if (extraGrid) extraGrid.replaceChildren();
            if (cuisines) cuisines.innerHTML = `<p class="recipe-empty">Cuisines could not be loaded. <small>${esc(error.message)}</small></p>`;
        }
    }

    load();
})();
