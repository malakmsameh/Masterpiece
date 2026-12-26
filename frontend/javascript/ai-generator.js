(function () {
    'use strict';

    const form = document.getElementById('aiGeneratorIngredients');
    if (!form) return;
    const list = document.getElementById('generatorIngredientRows');
    const resultHost = document.getElementById('generatedRecipe');
    const api = window.SahteinApi;
    const storageKey = 'sahtein_ai_ingredient_handoff';
    let quota = null;

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        node.dir = 'auto';
        return node;
    }

    function label(text, control) {
        const wrapper = document.createElement('label');
        wrapper.append(document.createTextNode(text), control);
        return wrapper;
    }

    function addRow(item = {}) {
        const row = document.createElement('div');
        row.className = 'ai-generator-row';
        const name = Object.assign(document.createElement('input'), { className: 'input-field', maxLength: 100, required: true, value: item.name || '' });
        const qty = Object.assign(document.createElement('input'), { className: 'input-field', maxLength: 40, value: item.qty || '', placeholder: 'Optional' });
        const unit = Object.assign(document.createElement('input'), { className: 'input-field', maxLength: 30, value: item.unit || '' });
        name.dataset.name = '';
        qty.dataset.qty = '';
        unit.dataset.unit = '';
        row.append(label('Ingredient', name), label('Amount available', qty), label('Unit', unit));
        const remove = element('button', 'Remove', 'btn btn-outline');
        remove.type = 'button';
        remove.dataset.remove = '';
        remove.setAttribute('aria-label', 'Remove ingredient');
        remove.addEventListener('click', () => row.remove());
        row.append(remove);
        list.append(row);
        window.SahteinLang?.localize?.(row);
    }

    function setMode(mode) {
        const ingredientsMode = mode === 'ingredients';
        document.getElementById('generatorDescribeFields').hidden = ingredientsMode;
        document.getElementById('generatorIngredientFields').hidden = !ingredientsMode;
        document.getElementById('generatorDescription').required = !ingredientsMode;
        list.querySelectorAll('[data-name]').forEach(input => { input.required = ingredientsMode; });
        if (ingredientsMode && !list.children.length) addRow();
    }

    function updateQuota(data) {
        quota = data;
        const host = document.getElementById('generatorQuota');
        const register = document.getElementById('generatorRegisterLink');
        host.replaceChildren(document.createTextNode('Generations remaining today: '));
        const count = document.createElement('bdi');
        count.dir = 'ltr';
        count.textContent = `${data.remaining} / ${data.limit}`;
        host.append(count);
        register.hidden = data.tier !== 'guest' || data.remaining > 1;
        const button = document.getElementById('generateRecipeButton');
        button.disabled = data.remaining <= 0;
        window.SahteinLang?.localize?.(document.querySelector('.ai-generator-quota'));
    }

    async function loadQuota() {
        try {
            const data = await api.request(`/ai-recipes/quota?locale=${encodeURIComponent(window.SahteinLang?.getLanguage?.() || 'ar')}`);
            updateQuota(data.quota);
        } catch (_) {
            document.getElementById('generatorQuota').textContent = 'Usage allowance could not be loaded.';
            document.getElementById('generateRecipeButton').disabled = true;
        }
    }

    function ingredientText(item, servings, baseServings) {
        let quantity = item.quantity || '';
        const match = quantity.match(/^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(.*)$/u);
        if (match && servings !== baseServings) {
            const token = match[1].trim();
            const mixed = token.match(/^(\d+)\s+(\d+)\/(\d+)$/u);
            const fraction = token.match(/^(\d+)\/(\d+)$/u);
            const amount = mixed ? Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
                : fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(token);
            if (Number.isFinite(amount) && !/^\s*[-–—]/u.test(match[2])) {
                const scaled = amount * servings / baseServings;
                quantity = `${Number(scaled.toFixed(2))}${match[2]}`;
            }
        }
        const parts = [quantity, item.unit, item.name].filter(Boolean);
        if (item.approximate && quantity) parts[0] = `≈ ${parts[0]}`;
        return parts.join(' ');
    }

    function renderRecipe(recipe, locale) {
        resultHost.replaceChildren();
        resultHost.hidden = false;
        resultHost.dir = locale === 'ar' ? 'rtl' : 'ltr';
        resultHost.append(element('p', 'AI-generated suggestion', 'generator-ai-badge'));
        resultHost.append(element('h2', recipe.title));
        resultHost.append(element('p', recipe.description));
        const facts = element('p', undefined, 'generator-facts');
        const isArabic = locale === 'ar';
        facts.textContent = isArabic
            ? `التحضير ${recipe.preparation_time} د · الطهي ${recipe.cooking_time} د · ${recipe.difficulty} · ${recipe.category?.name || ''}`
            : `${recipe.preparation_time} min prep · ${recipe.cooking_time} min cook · ${recipe.difficulty} · ${recipe.category?.name || ''}`;
        resultHost.append(facts);

        const servingInput = Object.assign(document.createElement('input'), { className: 'input-field generator-serving-input', type: 'number', min: 1, max: 30, value: recipe.servings });
        const servingLabel = label('Servings', servingInput);
        const servingControl = document.createElement('div');
        servingControl.className = 'generator-serving-control';
        servingControl.append(servingLabel, element('small', 'Numeric amounts scale proportionally and remain estimates.'));
        resultHost.append(servingControl);

        const ingredientsSection = document.createElement('section');
        ingredientsSection.append(element('h3', 'Ingredients'));
        const ingredientList = document.createElement('ul');
        function renderIngredients() {
            ingredientList.replaceChildren();
            recipe.ingredients.forEach(item => {
                const line = element('li', undefined);
                line.dataset.availability = item.availability || 'unspecified';
                if (item.availability === 'additional') line.dataset.shoppingListItem = '';
                line.append(document.createTextNode(ingredientText(item, Number(servingInput.value), recipe.servings)));
                if (item.availability === 'available') {
                    const available = element('small', undefined, 'generator-availability');
                    if (item.availability_source === 'configured_pantry_staple') available.textContent = ' Pantry staple';
                    else {
                        available.append(document.createTextNode(' You have: '));
                        const amount = document.createElement('bdi');
                        amount.dir = 'auto';
                        amount.textContent = item.available_quantity || 'available';
                        available.append(amount);
                    }
                    line.append(available);
                } else if (item.availability === 'additional') line.append(element('small', ' Additional ingredient to buy', 'generator-additional'));
                ingredientList.append(line);
            });
        }
        renderIngredients();
        servingInput.addEventListener('input', renderIngredients);
        ingredientsSection.append(ingredientList);

        if (recipe.dietary_information?.length) {
            ingredientsSection.append(element('h3', 'Dietary information'));
            ingredientsSection.append(element('p', recipe.dietary_information.join(', ')));
        }
        resultHost.append(ingredientsSection);
        resultHost.append(element('p', 'AI ingredient quantities are estimates; user-entered available amounts are shown separately. Check labels and ingredients for allergies.'));
        if (recipe.nutrition) {
            const ar = window.SahteinLang?.isArabic();
            const n = recipe.nutrition;
            resultHost.append(element('p', ar
                ? `التغذية التقديرية لكل حصة: ${n.calories} سعرة · بروتين ${n.protein} غ · كربوهيدرات ${n.carbs} غ · دهون ${n.fat} غ. هذه معاينة غير محفوظة.`
                : `Estimated per serving: ${n.calories} kcal · ${n.protein} g protein · ${n.carbs} g carbs · ${n.fat} g fat. This preview is unsaved.`));
        } else {
            resultHost.append(element('p', 'Nutrition information is not available. This preview is not saved or published.'));
        }
        resultHost.append(element('h3', 'Instructions'));
        const instructions = document.createElement('ol');
        recipe.instructions.forEach(step => instructions.append(element('li', step)));
        resultHost.append(instructions);
        const again = element('button', 'Generate another suggestion', 'btn btn-outline');
        again.type = 'button';
        again.addEventListener('click', () => form.requestSubmit());
        resultHost.append(again);
        window.SahteinLang?.localize?.(resultHost);
        resultHost.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
        const handoff = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (handoff) {
            if (Array.isArray(handoff.ingredients) && handoff.ingredients.length) {
                document.querySelector('input[name="generatorMode"][value="ingredients"]').checked = true;
                handoff.ingredients.forEach(addRow);
            }
            if (handoff.source_message) document.getElementById('generatorGuidance').value = handoff.source_message;
            localStorage.removeItem(storageKey);
        }
    } catch (_) { localStorage.removeItem(storageKey); }

    document.querySelectorAll('input[name="generatorMode"]').forEach(input => input.addEventListener('change', () => setMode(input.value)));
    setMode(document.querySelector('input[name="generatorMode"]:checked').value);
    document.getElementById('addGeneratorIngredient').addEventListener('click', () => addRow());
    document.getElementById('generatorAvoid').addEventListener('input', event => {
        event.currentTarget.value = event.currentTarget.value.slice(0, 500);
    });
    document.getElementById('generatorDietary').addEventListener('input', event => {
        event.currentTarget.value = event.currentTarget.value.slice(0, 500);
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = document.getElementById('generateRecipeButton');
        const mode = document.querySelector('input[name="generatorMode"]:checked').value;
        const ingredients = mode === 'ingredients' ? [...list.querySelectorAll('.ai-generator-row')].map(row => ({ name: row.querySelector('[data-name]').value.trim(), qty: row.querySelector('[data-qty]').value.trim(), unit: row.querySelector('[data-unit]').value.trim() })).filter(item => item.name) : [];
        const message = document.getElementById('generatorMessage');
        if (mode === 'ingredients' && !ingredients.length) { message.textContent = 'Add at least one ingredient you have.'; return; }
        if (mode === 'describe' && document.getElementById('generatorDescription').value.trim().length < 3) { message.textContent = 'Describe the recipe you want.'; return; }
        if (quota?.remaining <= 0) { message.textContent = 'You have reached today’s generation allowance.'; return; }
        button.disabled = true;
        message.classList.add('brand-working');
        message.textContent = 'Generating your recipe suggestion…';
        resultHost.hidden = true;
        try {
            const response = await api.request('/ai-recipes/generate', { method: 'POST', body: {
                locale: window.SahteinLang?.getLanguage?.() || 'ar', mode,
                description: document.getElementById('generatorDescription').value.trim(),
                guidance: document.getElementById('generatorGuidance').value.trim(),
                ...(mode === 'ingredients' ? { ingredients } : {}),
                servings: Number(document.getElementById('generatorServings').value) || 2,
                max_time: document.getElementById('generatorMaxTime').value || null,
                avoid: document.getElementById('generatorAvoid').value.split(',').map(value => value.trim()).filter(Boolean),
                dietary_preferences: document.getElementById('generatorDietary').value.split(',').map(value => value.trim()).filter(Boolean),
                ingredient_policy: document.getElementById('ingredientPolicy').value
            }});
            renderRecipe(response.recipe, response.locale);
            message.textContent = response.message;
            updateQuota(response.quota);
        } catch (error) {
            message.textContent = error.message || 'The recipe could not be generated. Please try again.';
            if (error.status === 429) await loadQuota();
        } finally {
            message.classList.remove('brand-working');
            button.disabled = quota?.remaining <= 0;
            window.SahteinLang?.localize?.(document.body);
        }
    });
    loadQuota();
    window.addEventListener('tabkha:language-ready', loadQuota);
    window.addEventListener('tabkha:language-changed', () => { window.SahteinLang?.localize?.(document.body); });
})();
