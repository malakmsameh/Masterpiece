(function () {
    'use strict';
    const apiBase = (window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
    const siteBase = apiBase.replace(/\/api\/?$/, '');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const display = value => value == null || value === '' ? '—' : esc(value);
    const host = document.getElementById('publicRecipeDetail');
    if (!host) return;
    const id = new URLSearchParams(location.search).get('id');
    let recipe;
    let extras = [];
    let ingredientCatalog = [];

    if (!id) { host.innerHTML = '<p class="recipe-empty">Choose a recipe from the recipe list to view its details.</p>'; return; }

    function renderNutrition() {
        if (!recipe) return;
        const nutrition = document.getElementById('recipeNutrition');
        const servings = Math.max(1, Number(recipe.servings) || 1);
        let batchTotals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
        let plateTotals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
        let incomplete = false;
        const included = (recipe.ingredients || []).map((row, index) => ({
            checked: document.getElementById(`recipeIng${index}`)?.checked !== false,
            grams: Number(document.getElementById(`recipeGrams${index}`)?.value || row.quantity_grams || 0),
            ingredient: row.ingredient || {},
        }));

        included.filter(item => item.checked).forEach(item => {
            const grams = item.grams;
            const values = [item.ingredient.calories_per_100g, item.ingredient.protein_per_100g,
                item.ingredient.carbohydrates_per_100g, item.ingredient.fat_per_100g, item.ingredient.fiber_per_100g];
            if (!(grams > 0) || values.some(value => value == null || !Number.isFinite(Number(value)))) {
                incomplete = true;
                return;
            }
            values.forEach((value, index) => { batchTotals[['calories','protein','carbs','fat','fiber'][index]] += Number(value) * grams / 100; });
        });
        extras.forEach(item => {
            const values = [item.ingredient.calories_per_100g, item.ingredient.protein_per_100g,
                item.ingredient.carbohydrates_per_100g, item.ingredient.fat_per_100g, item.ingredient.fiber_per_100g];
            if (!(item.grams > 0) || values.some(value => value == null || !Number.isFinite(Number(value)))) {
                incomplete = true;
                return;
            }
            values.forEach((value, index) => { plateTotals[['calories','protein','carbs','fat','fiber'][index]] += Number(value) * item.grams / 100; });
        });

        // When every selected item has a measured weight and nutrition record,
        // compute the plate from ingredient data. Otherwise show only a labelled
        // partial sum (never substitute an unsupported recipe-level figure).
        if (nutrition) {
            const hasIncluded = included.some(item => item.checked) || extras.length > 0;
            const unit = 'kcal / serving';
            nutrition.innerHTML = [
                ['calories', unit, ''], ['protein', 'protein / serving', 'g'], ['carbs', 'carbs / serving', 'g'],
                ['fat', 'fat / serving', 'g'], ['fiber', 'fiber / serving', 'g'],
            ].map(([key, label, suffix]) => {
                const value = hasIncluded ? batchTotals[key] / servings + plateTotals[key] : 0;
                const shown = incomplete && value === 0 ? '—' : `${Math.round(value)}${suffix}`;
                return `<div class="nutrition-card"><strong>${shown}</strong><span>${incomplete ? 'partial · ' : ''}${label}</span></div>`;
            }).join('');
            nutrition.dataset.incomplete = String(incomplete);
        }
        const note = document.getElementById('recipeWisdom');
        if (note) {
            const recipeNote = recipe.nutrition_note ? ` ${recipe.nutrition_note}` : '';
            note.textContent = incomplete
                ? `Partial estimate: enter grams for each selected ingredient with known nutrition. Some ingredients or nutrient values are missing, so the total shown may be lower than the real amount.${recipeNote}`
                : `Calculated from the checked ingredients and their entered gram weights using the catalog values per 100 g. Actual brands, cooking yield, and portion sizes can change the result.${recipeNote}`;
        }
    }

    function renderIngredients() {
        const ingredients = document.getElementById('recipeIngredients');
        if (!ingredients) return;
        ingredients.innerHTML = (recipe.ingredients || []).map((row, index) => {
            const item = row.ingredient || {};
            const amount = row.quantity_grams == null ? '' : row.quantity_grams;
            return `<div class="ingredient-item ingredient-calculator-item"><div class="ingredient-check"><input type="checkbox" id="recipeIng${index}" checked><label for="recipeIng${index}">${esc(item.name || 'Ingredient')}${item.name_ar ? ` <span dir="rtl">(${esc(item.name_ar)})</span>` : ''} — ${display(row.quantity)} ${esc(row.unit || '')}</label></div><label class="ingredient-grams-label" for="recipeGrams${index}">grams<input type="number" min="0" step="0.1" inputmode="decimal" id="recipeGrams${index}" value="${esc(amount)}" placeholder="enter g"></label></div>`;
        }).join('') || '<p class="text-muted">No ingredient amounts recorded.</p>';
        ingredients.querySelectorAll('input').forEach(input => input.addEventListener('input', renderNutrition));
        renderNutrition();
    }

    function render(recipeData) {
        recipe = recipeData;
        document.title = `${recipe.title} | Sahtein`;
        const photo = recipe.image ? `${siteBase}${recipe.image.startsWith('/') ? recipe.image : `/${recipe.image}`}` : '';
        const image = document.getElementById('recipeImage');
        if (image) { image.src = photo; image.alt = recipe.title; image.hidden = !photo; image.onerror = () => { image.hidden = true; image.closest('.recipe-hero-img')?.classList.add('image-missing'); }; image.closest('.recipe-hero-img')?.classList.toggle('image-missing', !photo); }
        const category = document.getElementById('recipeCategory'); if (category) category.textContent = recipe.category?.name || 'Sahtein recipe';
        const title = document.getElementById('recipeTitle'); if (title) title.textContent = recipe.title;
        const titleAr = document.getElementById('recipeTitleAr'); if (titleAr) titleAr.textContent = recipe.title_ar || '';
        const description = document.getElementById('recipeDescription'); if (description) description.textContent = recipe.description || '';
        const tags = document.getElementById('recipeTags');
        if (tags) tags.innerHTML = [...(recipe.meal_types || []).map(item => item.name), ...(recipe.dietary_preferences || []).map(item => item.name), ...(recipe.tags || []).map(item => item.name)].map(item => `<span class="recipe-tag">${esc(item)}</span>`).join('');
        const totalTime = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
        const facts = document.getElementById('recipeMeta');
        if (facts) facts.innerHTML = `<div><strong>${display(recipe.preparation_time)} min</strong><span>Prep time</span></div><div><strong>${display(recipe.cooking_time)} min</strong><span>Cook time</span></div><div><strong>${totalTime} min</strong><span>Total time</span></div><div><strong>${display(recipe.servings)}</strong><span>Servings</span></div>`;
        const servings = document.getElementById('recipeServings'); if (servings) servings.textContent = `Servings: ${display(recipe.servings)}`;
        renderIngredients();
        const method = document.getElementById('recipeMethod');
        if (method) method.innerHTML = (recipe.instructions || '').split(/\r?\n+/).filter(Boolean).map((step,index) => `<article class="step-card"><div class="step-number">${index+1}</div><div class="step-content"><p class="text-muted">${esc(step)}</p></div></article>`).join('') || '<p class="text-muted">Cooking instructions have not been added yet.</p>';
        const links = document.getElementById('recipeLinks');
        if (links) links.innerHTML = `${/^https?:\/\//i.test(recipe.source_url||'')?`<a class="btn btn-outline" href="${esc(recipe.source_url)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square"></i> Recipe source</a>`:''}${/^https?:\/\//i.test(recipe.video_url||'')?`<a class="btn btn-outline" href="${esc(recipe.video_url)}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-youtube"></i> Watch recipe video</a>`:''}`;
        populateIngredientChoices();
    }

    function populateIngredientChoices() {
        const select = document.getElementById('extraIngredient');
        if (!select) return;
        fetch(`${apiBase}/lookups`, { headers: { Accept: 'application/json' } })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => {
                ingredientCatalog = data.ingredients || [];
                select.innerHTML = '<option value="">Choose from ingredients</option>' + ingredientCatalog.map(item => `<option value="${esc(item.id)}">${esc(item.name)}${item.name_ar ? ` — ${esc(item.name_ar)}` : ''}</option>`).join('');
            }).catch(() => { document.getElementById('customizerMessage').textContent = 'Ingredient options could not be loaded right now.'; });
    }

    document.getElementById('addExtraIngredient')?.addEventListener('click', () => {
        const message = document.getElementById('customizerMessage');
        const ingredient = ingredientCatalog.find(item => String(item.id) === document.getElementById('extraIngredient').value);
        const grams = Number(document.getElementById('extraIngredientGrams').value);
        const instruction = document.getElementById('extraIngredientInstruction').value.trim();
        if (!ingredient || !(grams > 0) || !instruction) { message.textContent = 'Choose an ingredient, enter its amount in grams, and describe how to use it.'; return; }
        extras.push({ ingredient, grams, instruction });
        const ingredients = document.getElementById('recipeIngredients');
        const row = document.createElement('div');
        row.className = 'ingredient-item added-ingredient-item';
        row.dataset.extraIndex = String(extras.length - 1);
        const name = document.createElement('span');
        name.textContent = `${ingredient.name}${ingredient.name_ar ? ` (${ingredient.name_ar})` : ''} — ${grams} g (added for this plate)`;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'remove-extra-ingredient';
        remove.dataset.removeExtra = String(extras.length - 1);
        remove.textContent = 'Remove';
        row.append(name, remove);
        ingredients.appendChild(row);
        if (instruction) {
            const steps = document.getElementById('customStepList');
            const li = document.createElement('li');
            li.dataset.extraIndex = String(extras.length - 1);
            li.textContent = `Add ${ingredient.name} (${grams} g): ${instruction}`;
            steps.appendChild(li);
            document.getElementById('customCookingSteps').hidden = false;
        }
        document.getElementById('extraIngredient').value = '';
        document.getElementById('extraIngredientGrams').value = '';
        document.getElementById('extraIngredientInstruction').value = '';
        message.textContent = `${ingredient.name} added to your ingredient list and calorie estimate.`;
        renderNutrition();
    });

    document.getElementById('recipeIngredients')?.addEventListener('click', event => {
        const button = event.target.closest('[data-remove-extra]');
        if (!button) return;
        const index = Number(button.dataset.removeExtra);
        extras.splice(index, 1);
        const list = document.getElementById('recipeIngredients');
        list.querySelectorAll('[data-extra-index]').forEach(node => {
            const rowIndex = Number(node.dataset.extraIndex);
            if (rowIndex === index) node.remove();
            else if (rowIndex > index) {
                node.dataset.extraIndex = String(rowIndex - 1);
                node.querySelectorAll('[data-remove-extra]').forEach(control => { control.dataset.removeExtra = String(rowIndex - 1); });
            }
        });
        const steps = document.getElementById('customStepList');
        steps?.querySelectorAll('[data-extra-index]').forEach(node => {
            const rowIndex = Number(node.dataset.extraIndex);
            if (rowIndex === index) node.remove();
            else if (rowIndex > index) node.dataset.extraIndex = String(rowIndex - 1);
        });
        const wrapper = document.getElementById('customCookingSteps');
        if (wrapper && !steps?.children.length) wrapper.hidden = true;
        document.getElementById('customizerMessage').textContent = 'Ingredient removed from your plate.';
        renderNutrition();
    });

    fetch(`${apiBase}/recipes/${encodeURIComponent(id)}`, { headers: { Accept: 'application/json' } })
        .then(async response => { const payload = await response.json().catch(() => ({})); if (!response.ok) throw new Error(response.status === 404 ? 'This recipe is not published yet or could not be found.' : payload.message || 'Could not load recipe.'); return payload.recipe; })
        .then(render)
        .catch(error => { host.innerHTML = `<p class="recipe-empty">${esc(error.message)} <a href="recipes.html">Browse published recipes</a></p>`; });
})();
