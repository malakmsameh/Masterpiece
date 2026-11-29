(function () {
    'use strict';
    const api = window.SahteinApi;
    const recipesHost = document.getElementById('healthyDayRecipes');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) || row?.[field] || row?.[`${field}_ar`] || '';

    async function loadTargets() {
        const name = document.getElementById('wellnessName');
        if (!api.token()) {
            if (name) name.innerHTML = 'Sign in to see your profile targets. <a href="login.html?return=healthy-day.html">Sign in</a>';
            return;
        }
        try {
            const response = await api.request('/user');
            const user = response.user;
            const profile = user.profile || {};
            if (name) name.textContent = user.name ? `${user.name}'s targets` : 'Your targets';
            document.getElementById('wellnessCalories').textContent = profile.daily_calorie_target || 'Not set';
            document.getElementById('wellnessWater').textContent = profile.daily_water_target || 'Not set';
        } catch (error) {
            if (name) name.textContent = 'Profile targets could not be loaded. Sign in again to refresh your account.';
        }
    }

    async function loadRecipes() {
        if (!recipesHost) return;
        try {
            const response = await api.request('/recipes?page=1');
            recipesHost.innerHTML = (response.data || []).slice(0, 6).map(recipe => {
                const siteBase = api.base.replace(/\/api\/?$/, '');
                const url = recipe.image ? (/^https?:\/\//i.test(recipe.image) ? recipe.image : `${siteBase}${recipe.image.startsWith('/') ? recipe.image : `/${recipe.image}`}`) : '';
                const image = url ? `<img src="${esc(url)}" alt="${esc(localeValue(recipe, 'title'))}" class="card-img" loading="lazy">` : '';
                const nutrition = recipe.nutrition_status === 'unverified' || recipe.calories_per_serving == null
                    ? 'Nutrition unverified' : `${recipe.nutrition_status === 'estimated' ? '~' : ''}${Math.round(recipe.calories_per_serving)} kcal`;
                return `<a class="recipe-card" href="recipe-detail.html?id=${encodeURIComponent(recipe.id)}"><div class="card-img-wrap ${image ? '' : 'image-missing'}">${image}<div class="card-badges"><span class="card-badge">${esc(nutrition)}</span></div></div><div class="card-body"><span class="card-tag">${esc(localeValue(recipe.category) || 'Sahtein')}</span><h3 class="card-title">${esc(localeValue(recipe, 'title'))}</h3><p class="card-desc">${esc(localeValue(recipe, 'description'))}</p></div></a>`;
            }).join('') || '<p class="recipe-empty">No published recipes are available yet.</p>';
        } catch (error) {
            recipesHost.innerHTML = `<p class="recipe-empty">Recipes could not be loaded from Laravel. <small>${esc(error.message)}</small></p>`;
        }
    }

    loadTargets();
    loadRecipes();
})();
