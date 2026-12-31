(function () {
    'use strict';
    const apiBase = (window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
    const siteBase = apiBase.replace(/\/api\/?$/, '');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const tr = value => window.SahteinLang?.t(value) || value;
    const isArabic = () => window.SahteinLang?.isArabic?.() === true;
    const ui = (english, arabic) => isArabic() ? arabic : english;
    const properIngredient = value => {
        const name = String(value ?? '').trim();
        return name !== '' && (isArabic() ? /\p{Script=Arabic}/u.test(name) : !/\p{Script=Arabic}/u.test(name));
    };
    const ingredientName = item => {
        const label = localeValue(item);
        return properIngredient(label) ? label : ui('Ingredient', 'مكوّن');
    };
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';
    const display = value => value == null || value === '' ? '—' : esc(value);
    const host = document.getElementById('publicRecipeDetail');
    if (!host) return;
    const id = new URLSearchParams(location.search).get('id');
    let recipe;
    let extras = [];
    let ingredientCatalog = [];
    let methodHost;

    if (!id) { host.innerHTML = '<p class="recipe-empty">Choose a recipe from the recipe list to view its details.</p>'; return; }

    updatePlanLink();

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
            ingredient: row,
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
            const unit = tr('kcal / serving');
            nutrition.innerHTML = [
                ['calories', unit, ''], ['protein', 'protein / serving', 'g'], ['carbs', 'carbs / serving', 'g'],
                ['fat', 'fat / serving', 'g'], ['fiber', 'fiber / serving', 'g'],
            ].map(([key, label, suffix]) => {
                const value = hasIncluded ? batchTotals[key] / servings + plateTotals[key] : 0;
                const shown = incomplete && value === 0 ? '—' : `${Math.round(value)}${suffix}`;
                return `<div class="nutrition-card"><strong>${shown}</strong><span>${incomplete ? `${tr('partial')} · ` : ''}${esc(tr(label))}</span></div>`;
            }).join('');
            nutrition.dataset.incomplete = String(incomplete);
        }
        const heading = document.getElementById('recipeNutritionNoteTitle');
        const note = document.getElementById('recipeWisdom');
        const extraNote = document.getElementById('recipeNutritionNoteExtra');
        if (heading) heading.textContent = ui('How we estimate nutrition', 'كيف حسبنا القيم الغذائية؟');
        if (note) {
            note.textContent = incomplete
                ? ui('This estimate is partial. Some weights or nutrition values are missing, so the total may be low.',
                    'التقدير جزئي. في أوزان أو قيم غذائية ناقصة، فالمجموع المعروض ممكن يكون أقل من الفعلي.')
                : ui('We use the weights of the selected ingredients and their reference values per 100 g. Brands, cooking, and serving sizes can change the result.',
                    'حسبنا القيم من أوزان المكونات المختارة وقيمها المرجعية لكل ١٠٠ غرام. النتيجة ممكن تختلف حسب المنتج وطريقة الطبخ وحجم الحصّة.');
        }
        if (extraNote) {
            const text = String(recipe.nutrition_note ?? '').trim();
            const locale = isArabic() ? 'ar' : 'en';
            const hasArabic = /\p{Script=Arabic}/u.test(text);
            const hasLatinWords = /\p{Script=Latin}{3,}/u.test(text);
            const matches = (!recipe.locale || recipe.locale === locale)
                && (isArabic() ? hasArabic && !hasLatinWords : hasLatinWords && !hasArabic);
            extraNote.textContent = matches ? text : '';
            extraNote.hidden = !matches;
        }
    }

    function renderIngredients() {
        const ingredients = document.getElementById('recipeIngredients');
        if (!ingredients) return;
        ingredients.innerHTML = (recipe.ingredients || []).map((row, index) => {
            const item = row;
            const amount = row.quantity_grams == null ? '' : row.quantity_grams;
            return `<div class="ingredient-item ingredient-calculator-item"><div class="ingredient-check"><input type="checkbox" id="recipeIng${index}" checked><label for="recipeIng${index}">${esc(ingredientName(item))} — ${display(row.quantity)} ${esc(row.unit || '')}</label></div><label class="ingredient-grams-label" for="recipeGrams${index}">${esc(ui('grams', 'غرام'))}<input type="number" min="0" step="0.1" inputmode="decimal" id="recipeGrams${index}" value="${esc(amount)}" placeholder="${esc(ui('Enter grams','\u0627\u0644\u0643\u0645\u064a\u0629 \u0628\u0627\u0644\u063a\u0631\u0627\u0645'))}"></label></div>`;
        }).join('') || '<p class="text-muted">No ingredient amounts recorded.</p>';
        ingredients.querySelectorAll('input').forEach(input => {
            input.addEventListener('input', () => { renderNutrition(); renderMethod(); });
            input.addEventListener('change', () => {
                renderNutrition();
                renderMethod();
                if (input.type === 'checkbox') {
                    const note = document.getElementById('customizerMessage');
                    if (note) note.textContent = window.SahteinLang?.isArabic()
                        ? 'تم تحديث خطوات التحضير لتطابق المكونات المحددة.'
                        : 'Cooking steps were updated to match the ingredients you selected.';
                }
            });
        });
        renderNutrition();
    }

    function renderMethod() {
        if (!recipe || !methodHost) return;
        const steps = String(recipe.instructions || '').split(/\r?\n+/).map(step => step.trim()).filter(Boolean);
        const unchecked = (recipe.ingredients || []).flatMap((row, index) => {
            if (document.getElementById(`recipeIng${index}`)?.checked !== false) return [];
            const ingredient = row;
            return [ingredient.name].filter(value => value && String(value).trim().length > 1);
        });
        const removeMention = (step, name) => {
            const escaped = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const containsArabic = /[\u0600-\u06FF]/.test(name);
            const phrase = containsArabic ? escaped : `\\b${escaped}\\b`;
            let text = step;
            if (containsArabic) {
                text = text.replace(new RegExp(`مع\\s+${phrase}`, 'g'), '')
                    .replace(new RegExp(`و\\s*${phrase}`, 'g'), '')
                    .replace(new RegExp(phrase, 'g'), '');
            } else {
                text = text.replace(new RegExp(`\\b(?:add|mix in|stir in|fold in|sprinkle|season with)\\s+(?:the\\s+)?${phrase}\\s+and\\s+`, 'ig'), '')
                    .replace(new RegExp(`\\bwith\\s+(?:the\\s+)?${phrase}`, 'ig'), '')
                    .replace(new RegExp(`,?\\s+and\\s+(?:the\\s+)?${phrase}`, 'ig'), '')
                    .replace(new RegExp(`,\\s*(?:the\\s+)?${phrase}`, 'ig'), '')
                    .replace(new RegExp(`${phrase}\\s*,\\s*`, 'ig'), '')
                    .replace(new RegExp(`\\b(?:the|a|an)\\s+${phrase}`, 'ig'), '')
                    .replace(new RegExp(phrase, 'ig'), '');
            }
            return text.replace(/\s+,/g, ',').replace(/,\s*(then|and|or)\b/gi, ' $1').replace(/,\s*,+/g, ',').replace(/\s{2,}/g, ' ').replace(/^[\s,،.;:]+|[\s,،.;:]+$/g, '').trim();
        };
        const visibleSteps = steps.map(step => unchecked.reduce(removeMention, step)).filter(Boolean);
        methodHost.innerHTML = visibleSteps.map((step, index) => `<article class="step-card"><div class="step-number">${index + 1}</div><div class="step-content"><p class="text-muted">${esc(step)}</p></div></article>`).join('') || `<p class="text-muted">${esc(tr('No cooking steps remain for the selected ingredients.'))}</p>`;
    }

    function render(recipeData) {
        recipe = recipeData;
        renderPortionPreview();
        updatePlanLink();
        document.title = `${recipe.title} | Tabkha`;
        let descriptionMeta = document.querySelector('meta[name="description"]');
        if (!descriptionMeta) { descriptionMeta = document.createElement('meta'); descriptionMeta.name = 'description'; document.head.append(descriptionMeta); }
        descriptionMeta.content = recipe.description || recipe.title;
        const photo = /^https?:\/\//i.test(recipe.image || '') ? recipe.image
            : recipe.image ? `${siteBase}${recipe.image.startsWith('/') ? recipe.image : `/${recipe.image}`}` : '';
        const image = document.getElementById('recipeImage');
        if (image) { image.src = photo; image.alt = recipe.title; image.hidden = !photo; image.onerror = () => { image.hidden = true; image.closest('.recipe-hero-img')?.classList.add('image-missing'); }; image.closest('.recipe-hero-img')?.classList.toggle('image-missing', !photo); }
        const lang = window.SahteinLang;
        const category = document.getElementById('recipeCategory'); if (category) category.textContent = localeValue(recipe.category) || recipe.category?.name || 'Tabkha recipe';
        const title = document.getElementById('recipeTitle'); if (title) title.textContent = localeValue(recipe, 'title');
        const titleAr = document.getElementById('recipeTitleAr'); if (titleAr) titleAr.textContent = '';
        const description = document.getElementById('recipeDescription'); if (description) description.textContent = localeValue(recipe, 'description');
        const tags = document.getElementById('recipeTags');
        if (tags) tags.innerHTML = [...(recipe.meal_types || []), ...(recipe.dietary_preferences || []), ...(recipe.tags || [])].map(item => `<span class="recipe-tag">${esc(lang?.value(item) || item.name)}</span>`).join('');
        const allergyHost=document.getElementById("recipeAllergyInfo");if(allergyHost)allergyHost.dataset.allergyRecipeId=Number(recipe.id);
        const totalTime = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
        const facts = document.getElementById('recipeMeta');
        if (facts) facts.innerHTML = `<div><strong>${display(recipe.preparation_time)} min</strong><span>Prep time</span></div><div><strong>${display(recipe.cooking_time)} min</strong><span>Cook time</span></div><div><strong>${totalTime} min</strong><span>Total time</span></div><div><strong>${display(recipe.servings)}</strong><span>Servings</span></div>`;
        const servings = document.getElementById('recipeServings'); if (servings) servings.textContent = `Servings: ${display(recipe.servings)}`;
        renderIngredients();
        const method = document.getElementById('recipeMethod');
        methodHost = method;
        if (method) {
            renderMethod();
        }
        const links = document.getElementById('recipeLinks');
        if (links) {
            const tutorial = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(recipe.video_url || '');
            const ar = recipe.locale === 'ar';
            const heading = ar ? 'شاهد طريقة التحضير' : 'Watch how to cook';
            const label = ar ? 'فيديو لطريقة تحضير مشابهة على يوتيوب' : 'Related cooking tutorial on YouTube';
            links.hidden = !tutorial;
            links.innerHTML = tutorial ? `<h2 id="recipeTutorialTitle">${heading}</h2><a class="btn btn-outline" href="${esc(recipe.video_url)}" rel="noreferrer">${label}</a>` : '';
        }
        populateIngredientChoices();
    }

    function updatePlanLink(portions) {
        const cook = document.getElementById('cookRecipeLink');
        if (cook && recipe) {
            const canCook = String(recipe.instructions || '').trim().length > 0;
            cook.hidden = !canCook;
            document.getElementById('cookRecipeLabel').textContent = recipe.locale === 'ar' ? 'ابدئي الطبخ' : 'Start cooking';
            if (canCook) {
                const query = new URLSearchParams({id: recipe.id});
                if (portions != null) query.set('portions', portions);
                cook.href = 'cook.html?' + query;
            } else cook.removeAttribute('href');
        }
        const plan = document.getElementById('planRecipeLink');
        if (!plan) return;
        const params = new URLSearchParams({recipe_id: recipe?.id ?? id});
        if (portions != null) params.set('servings', portions);
        const destination = `meal-planner.html?${params}#mealPlanForm`;
        plan.href = window.SahteinApi?.token() ? destination : `login.html?return=${encodeURIComponent(destination)}`;
    }

    function renderPortionPreview() {
        const anchor = document.getElementById('recipeServings');
        document.getElementById('recipePortionPreview')?.remove();
        const original = Number(recipe.servings);
        if (!anchor || !Number.isInteger(original) || original < 1 || original > 100) return;

        const ar = recipe.locale === 'ar';
        const form = document.createElement('form');
        form.id = 'recipePortionPreview';
        form.className = 'add-ingredient-panel notranslate';
        form.innerHTML = `<label for="portionCount">${ar ? 'حصص الوصفة الأصلية' : 'Original recipe portions'}</label>
            <div class="customizer-fields"><input id="portionCount" type="number" min="0.25" max="100" step="0.25" value="${original}" required>
            <button type="submit" class="btn btn-outline">${ar ? 'معاينة الكمية' : 'Preview portions'}</button></div>
            <p class="text-muted text-sm">${ar ? 'المعاينة تقدّر كمية التقديم. اتّبع الطريقة الأصلية واضبط التوابل حسب المذاق.' : 'Preview the amount to serve. Follow the original method and adjust seasoning to taste.'}</p>
            <p role="status"></p><ul hidden></ul>`;
        anchor.after(form);
        form.querySelector('input').addEventListener('input', () => {
            updatePlanLink();
            form.querySelector('[role="status"]').textContent = '';
            form.querySelector('ul').hidden = true;
        });
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const count = Number(form.querySelector('input').value);
            const button = form.querySelector('button');
            const status = form.querySelector('[role="status"]');
            const list = form.querySelector('ul');
            const current = recipe;
            button.disabled = true;
            list.hidden = true;
            status.textContent = ar ? 'جارٍ الحساب…' : 'Calculating…';
            try {
                const response = await fetch(`${apiBase}/recipes/${encodeURIComponent(id)}?locale=${current.locale}&portions=${count}`, {headers: {Accept: 'application/json'}});
                if (!response.ok) throw new Error();
                const { portion } = await response.json();
                if (!form.isConnected || Number(form.querySelector('input').value) !== count) return;
                updatePlanLink(portion.servings);
                const totals = portion.nutrition.portion;
                const format = new Intl.NumberFormat(current.locale, {maximumFractionDigits: 2});
                const show = value => value == null ? '—' : format.format(value);
                const labels = ar ? ['سعرة', 'بروتين (غ)', 'كربوهيدرات (غ)', 'دهون (غ)'] : ['kcal', 'protein (g)', 'carbs (g)', 'fat (g)'];
                status.textContent = (ar ? 'إجمالي الحصص المحددة: ' : 'Selected portion total: ') +
                    ['calories', 'protein', 'carbs', 'fat'].map((key, index) => `${show(totals[key])} ${labels[index]}`).join(' · ');
                list.replaceChildren(...current.ingredients.map(item => {
                    const line = document.createElement('li');
                    line.textContent = `${item.name || '—'}: ${item.quantity_grams > 0 ? show(item.quantity_grams * portion.servings / original) + (ar ? ' غ' : ' g') : '—'}`;
                    return line;
                }));
                list.hidden = false;
            } catch {
                status.textContent = ar ? 'تعذّر حساب الحصص الآن.' : 'Could not calculate portions right now.';
            } finally {
                button.disabled = false;
            }
        });
    }

    function populateIngredientChoices() {
        const select = document.getElementById('extraIngredient');
        if (!select) return;
        fetch(`${apiBase}/lookups?locale=${encodeURIComponent(window.SahteinLang?.getLanguage?.() || 'ar')}&groups=ingredients`, { headers: { Accept: 'application/json' } })
            .then(response => response.ok ? response.json() : Promise.reject())
            .then(data => {
                ingredientCatalog = (data.ingredients || []).filter(item => properIngredient(localeValue(item)));
                select.innerHTML = `<option value="">${esc(ui('Choose from ingredients','اختاري مكوّن'))}</option>` + ingredientCatalog.map(item => `<option value="${esc(item.id)}">${esc(localeValue(item))}</option>`).join('');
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
        name.textContent = `${localeValue(ingredient)} — ${grams} g (${window.SahteinLang?.isArabic() ? 'أضيف لهذا الطبق' : 'added for this plate'})`;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'remove-extra-ingredient';
        remove.dataset.removeExtra = String(extras.length - 1);
        remove.textContent = tr('Remove');
        row.append(name, remove);
        ingredients.appendChild(row);
        if (instruction) {
            const steps = document.getElementById('customStepList');
            const li = document.createElement('li');
            li.dataset.extraIndex = String(extras.length - 1);
            li.textContent = window.SahteinLang?.isArabic()
                ? `أضف ${localeValue(ingredient)} (${grams} غ): ${instruction}`
                : `Add ${localeValue(ingredient)} (${grams} g): ${instruction}`;
            steps.appendChild(li);
            document.getElementById('customCookingSteps').hidden = false;
        }
        document.getElementById('extraIngredient').value = '';
        document.getElementById('extraIngredientGrams').value = '';
        document.getElementById('extraIngredientInstruction').value = '';
        message.textContent = window.SahteinLang?.isArabic()
            ? `تمت إضافة ${localeValue(ingredient)} إلى قائمة المكونات وتقدير السعرات.`
            : `${localeValue(ingredient)} added to your ingredient list and calorie estimate.`;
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
        document.getElementById('customizerMessage').textContent = window.SahteinLang?.isArabic() ? 'تمت إزالة المكون من طبقك.' : 'Ingredient removed from your plate.';
        renderNutrition();
    });

    let recipeRequest=0;
    // Loading feedback must not remove the existing detail markup that render() fills.
    const feedbackHost=document.createElement('div');
    feedbackHost.className='container recipe-detail-feedback';feedbackHost.hidden=true;host.before(feedbackHost);
    async function loadRecipe() {
        const current=++recipeRequest,feedback=window.TabkhaFeedback;
        host.hidden=true;feedbackHost.hidden=false;feedback.skeleton(feedbackHost,1,'card');
        try {
            const payload=await window.SahteinApi.request('/recipes/'+encodeURIComponent(id));
            if(current!==recipeRequest)return;
            feedback.ready(feedbackHost);render(payload.recipe);feedbackHost.hidden=true;feedbackHost.replaceChildren();host.hidden=false;
        } catch(error) {
            if(current!==recipeRequest)return;
            feedback.state(feedbackHost,{error, retry:error.status===404?null:loadRecipe,action:error.status===404?'recipes.html':null});
        }
    }
    loadRecipe();
    window.addEventListener('tabkha:language-changed', loadRecipe);
})();
