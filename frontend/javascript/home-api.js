(function () {
    'use strict';

    const api = window.SahteinApi;
    const featured = document.getElementById('homeFeatured');
    const recipes = document.getElementById('homeRecipeGrid');
    const heroScroll = document.querySelector('.home-hero-scroll');
    const more = document.getElementById('homeMoreRecipes');
    const cuisines = document.getElementById('homeCuisineGrid');
    const siteBase = api.base.replace(/\/api\/?$/, '');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
    const local = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';

    function recipeCard(recipe, lead = false) {
        const image = !recipe.image ? '' : /^https?:\/\//i.test(recipe.image)
            ? recipe.image
            : siteBase + '/' + recipe.image.replace(/^\/+/, '');
        const title = local(recipe, 'title');
        const category = local(recipe.category);
        const time = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);

        return `<a href="pages/recipe-detail.html?id=${encodeURIComponent(recipe.id)}" class="home-recipe${lead ? ' home-recipe-lead' : ''}">
            <div class="home-recipe-media">
                ${image ? `<img src="${esc(image)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
            </div>
            <div class="home-recipe-copy">
                <div class="home-recipe-meta">
                    ${category ? `<span class="section-label notranslate">${esc(category)}</span>` : ''}
                    ${time > 0 ? `<span class="home-recipe-time"><i class="fa-regular fa-clock" aria-hidden="true"></i> <bdi>${esc(time)}</bdi> <span>minutes</span></span>` : ''}
                </div>
                <h3 class="notranslate">${esc(title)}</h3>
                ${lead && local(recipe, 'description') ? `<p class="notranslate">${esc(local(recipe, 'description'))}</p>` : ''}
            </div>
        </a>`;
    }

    function message(host, copy) {
        const element = document.createElement('p');
        element.className = 'home-empty';
        element.textContent = copy;
        host.replaceChildren(element);
    }

    api.request('/recipes?page=1').then(({data = []}) => {
        if (!data.length) return;
        recipes.innerHTML = data.slice(0, 3).map((recipe, index) => recipeCard(recipe, index === 0)).join('');
        const additional = data.slice(3, 7);
        more.innerHTML = additional.map(recipe => recipeCard(recipe)).join('');
        more.hidden = additional.length === 0;
        featured.hidden = false;
        heroScroll?.setAttribute('href', '#homeFeatured');
    }).catch(() => { featured.hidden = true; });

    api.request('/lookups?groups=categories').then(({categories = []}) => {
        const visible = categories
            .map(category => ({ id: category.id, name: (local(category) || '').trim() }))
            // Keep the legacy test category off the homepage without deleting stored data.
            .filter(category => category.name && category.name.toLowerCase() !== 'rr');
        if (!visible.length) {
            message(cuisines, 'No cuisines have been added yet.');
            return;
        }
        cuisines.innerHTML = visible.map(category => `<a class="home-cuisine-link" href="pages/recipes.html?category_id=${encodeURIComponent(category.id)}"><span class="notranslate">${esc(category.name)}</span><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>`).join('');
    }).catch(() => message(cuisines, 'Cuisines could not be loaded.'));
})();
