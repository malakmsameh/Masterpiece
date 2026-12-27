(function () {
    'use strict';
    const grid = document.getElementById('favoritesGrid');
    if (!grid) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';
    const api = window.SahteinApi;
    const empty = document.getElementById('favoritesEmpty');
    const count = document.getElementById('favoritesCount');
    const pager = document.getElementById('favoritesPagination');
    let pageNumber = 1;

    function imageUrl(value) {
        if (!value) return '';
        if (/^https?:\/\//i.test(value)) return value;
        return `${api.base.replace(/\/api\/?$/, '')}${value.startsWith('/') ? value : `/${value}`}`;
    }

    function draw(payload) {
        const recipes = payload.data || [];
        grid.innerHTML = recipes.map(recipe => {
            const photo = recipe.image ? `<img src="${esc(imageUrl(recipe.image))}" alt="${esc(recipe.title)}" class="card-img" loading="lazy" onerror="this.closest('.card-img-wrap').classList.add('image-missing');this.remove()">` : '';
            const category = localeValue(recipe.category) || 'Tabkha recipe';
            const calories = recipe.nutrition_status === 'unverified' || recipe.calories_per_serving == null
                ? 'Nutrition unverified'
                : `${recipe.nutrition_status === 'estimated' ? '~' : ''}${Math.round(recipe.calories_per_serving)} kcal${recipe.nutrition_status === 'estimated' ? ' estimate' : ''}`;
            const time = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
            const title = localeValue(recipe, 'title');
            return `<article class="recipe-card saved-recipe-card"><a href="recipe-detail.html?id=${encodeURIComponent(recipe.id)}"><div class="card-img-wrap ${photo ? '' : 'image-missing'}">${photo}<div class="card-badges"><span class="card-badge"><i class="fa-solid fa-fire"></i> ${esc(calories)}</span></div></div><div class="card-body"><span class="card-tag notranslate">${esc(category)}</span><h3 class="card-title notranslate">${esc(title)}</h3><p class="card-desc notranslate">${esc(localeValue(recipe, 'description'))}</p><div class="card-meta"><span>${time} <bdi>${esc(window.SahteinLang?.t('minutes') || 'minutes')}</bdi></span><span class="notranslate">${esc(recipe.difficulty || '—')}</span></div></div></a><button type="button" class="btn btn-outline remove-favorite" data-recipe-id="${recipe.id}">${esc(window.SahteinLang?.t('Remove') || 'Remove')} ${window.SahteinLang?.isArabic() ? 'من المفضلة' : 'from favorites'}</button></article>`;
        }).join('');
        if (count) count.textContent = String(payload.total || 0);
        if (empty) { empty.hidden = (payload.total || 0) > 0; empty.style.display = (payload.total || 0) > 0 ? 'none' : ''; }
        if (pager) pager.innerHTML = `<button class="page-num" data-page="${Math.max(1, pageNumber - 1)}" ${pageNumber <= 1 ? 'disabled' : ''}>Previous</button><span>Page ${pageNumber} of ${Math.max(1, payload.last_page || 1)}</span><button class="page-num" data-page="${pageNumber + 1}" ${pageNumber >= (payload.last_page || 1) ? 'disabled' : ''}>Next</button>`;
    }

    async function load() {
        grid.innerHTML = '<p class="recipe-loading">Loading your saved recipes…</p>';
        try {
            draw(await api.request(`/user/favorites?page=${pageNumber}`));
        } catch (error) {
            grid.innerHTML = `<p class="recipe-empty">Saved recipes could not be loaded. Please sign in again. <small>${esc(error.message)}</small></p>`;
        }
    }

    grid.addEventListener('click', async event => {
        const button = event.target.closest('[data-recipe-id]');
        if (!button) return;
        button.disabled = true;
        try {
            await api.request(`/user/favorites/${button.dataset.recipeId}`, { method: 'DELETE' });
            load();
        } catch (error) {
            button.disabled = false;
            window.showToast?.(error.message, true);
        }
    });
    pager?.addEventListener('click', event => {
        const button = event.target.closest('[data-page]');
        if (!button || button.disabled) return;
        pageNumber = Number(button.dataset.page);
        load();
    });

    grid.replaceChildren();
    if (!api.token()) {
        grid.innerHTML = '<p class="recipe-empty">Sign in to see recipes saved to your account. <a href="login.html?return=favorites.html">Sign in</a></p>';
        return;
    }
    load();
    window.addEventListener('tabkha:language-changed', load);
})();
