(function () {
    'use strict';

    const form = document.getElementById('aiGeneratorIngredients');
    if (!form) return;
    const list = document.getElementById('generatorIngredientRows');
    const resultHost = document.getElementById('generatedRecipe');
    const api = window.SahteinApi;
    const storageKey = 'sahtein_ai_ingredient_handoff';
    let quota = null;
    const quickCopy={allowance:['Daily recipe generations','حصتك اليومية من الوصفات'],suggestions:['Need inspiration?','تحتاج إلى فكرة؟'],soup:['Comforting soup','شوربة دافئة'],breakfast:['15-minute breakfast','فطور في ١٥ دقيقة'],mezze:['Fresh mezze','مقبلات طازجة'],vegetarian:['Vegetarian','نباتي'],vegan:['Vegan','نباتي صرف'],dairyFree:['Dairy-free','خالٍ من الألبان'],glutenFree:['Gluten-free','خالٍ من الغلوتين'],highProtein:['High protein','غني بالبروتين'],ideas:['Popular Levantine ideas','أفكار شامية مميزة'],lunch:['A quick weekday lunch with chickpeas and eggplant','غداء سريع بالحمص والباذنجان'],jordan:['Traditional Jordanian breakfast in under 20 minutes','فطور أردني تقليدي في أقل من ٢٠ دقيقة'],dinner:['A high-protein Levantine dinner without meat','عشاء شامي غني بالبروتين دون لحوم'],apply:['+ Apply prompt','+ استخدام الفكرة'],reset:['Reset fields','إعادة ضبط الحقول']};
    const qc=key=>window.SahteinLang?.uiCopy?.(...quickCopy[key])??quickCopy[key][window.SahteinLang?.isArabic()?1:0];
    function localizeQuick(){const ar=window.SahteinLang?.isArabic?.();document.getElementById("generatorQuotaBar")?.setAttribute("aria-label",ar?"الوصفات المتبقية اليوم":"Generations remaining today");form.querySelector("[data-serving-step=\"-1\"]")?.setAttribute("aria-label",ar?"تقليل عدد الحصص":"Decrease servings");form.querySelector("[data-serving-step=\"1\"]")?.setAttribute("aria-label",ar?"زيادة عدد الحصص":"Increase servings");document.querySelectorAll('[data-gen-copy]').forEach(n=>{n.dataset.noTranslate='';n.textContent=qc(n.dataset.genCopy);});}
    localizeQuick();window.addEventListener('tabkha:language-ready',localizeQuick);
    form.addEventListener('click',event=>{
        const button=event.target.closest('button');if(!button)return;
        if(button.dataset.genPrompt){const mode=form.querySelector('[name="generatorMode"][value="describe"]');mode.checked=true;setMode('describe');const description=document.getElementById('generatorDescription');description.value=qc(button.dataset.genPrompt);description.focus();}
        if(button.dataset.genDiet){const input=document.getElementById('generatorDietary'),value=qc(button.dataset.genDiet);let terms=input.value.split(/[,،]/).map(s=>s.trim()).filter(Boolean);terms=terms.includes(value)?terms.filter(t=>t!==value):[...terms,value];input.value=terms.join(', ').slice(0,500);button.setAttribute('aria-pressed',String(terms.includes(value)));}
        if(button.dataset.servingStep){const input=document.getElementById('generatorServings');input.value=Math.max(1,Math.min(30,(Number(input.value)||2)+Number(button.dataset.servingStep)));}
        if(button.id==='generatorReset'){form.reset();list.replaceChildren();setMode('describe');form.querySelectorAll('[data-gen-diet]').forEach(b=>b.setAttribute('aria-pressed','false'));}
    });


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
        const bar=document.getElementById("generatorQuotaBar");if(bar){bar.max=Math.max(1,Number(data.limit)||1);bar.value=Math.max(0,Number(data.remaining)||0);}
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
        let quantity = (item.quantity || '').replace(/[٠-٩]/gu, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).replace('٫', '.');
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

    function platingPreview(plating, isArabic) {
        const colors = {
            greens: '#608042', legumes: '#ddaa56', red_vegetables: '#b74932',
            grains: '#e5c889', golden_pieces: '#b77837', pale_pieces: '#f4e6c9'
        };
        const components = plating?.elements?.filter(key => Object.hasOwn(colors, key));
        if (!components?.length) return null;

        const figure = element('figure', undefined, 'generator-plating');
        const svg = (tag, attributes, parent) => {
            const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
            for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
            parent.append(node);
            return node;
        };
        const canvas = svg('svg', { viewBox: '0 0 400 280', 'aria-hidden': 'true', focusable: 'false' }, figure);
        const deep = plating.style === 'bowl';
        svg('rect', { width: 400, height: 280, fill: '#e9dfcb' }, canvas);
        svg('path', { d: 'M290 0h110v280H190z', fill: '#d6bca5' }, canvas);
        svg('ellipse', { cx: 207, cy: 153, rx: 130, ry: 115, fill: '#baa48c' }, canvas);
        svg('ellipse', { cx: 200, cy: 138, rx: 130, ry: 114, fill: deep ? '#963f2e' : '#fff5de' }, canvas);
        svg('ellipse', { cx: 200, cy: 138, rx: 108, ry: 92, fill: deep ? '#d09265' : '#e7d6b7', stroke: deep ? '#f0b58a' : '#bb9f7c', 'stroke-width': 2 }, canvas);
        for (let i = 0; i < 86; i += 1) {
            const radius = Math.sqrt((i + 0.5) / 86);
            const angle = i * 2.39996;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const index = plating.style === 'layered' ? Math.min(components.length - 1, Math.floor((y + 1) * components.length / 2)) : i % components.length;
            const part = components[index];
            const cx = 200 + 94 * x;
            const cy = 138 + 77 * y;
            const fill = colors[part];
            if (part === 'golden_pieces' || part === 'pale_pieces') {
                svg('rect', { x: cx - 8, y: cy - 6, width: 16, height: 12, rx: 3, fill, transform: `rotate(${i * 29 % 180} ${cx} ${cy})` }, canvas);
            } else {
                svg('ellipse', { cx, cy, rx: part === 'grains' ? 5 : 9, ry: part === 'legumes' ? 7 : 4, fill, stroke: '#433524', 'stroke-opacity': 0.22, transform: `rotate(${i * 29 % 180} ${cx} ${cy})` }, canvas);
            }
        }
        figure.append(element('figcaption', isArabic ? 'رسم توضيحي لشكل التقديم المقترح بالذكاء الاصطناعي' : 'Illustration of the AI-suggested plating'));
        return figure;
    }

    function renderRecipe(recipe, locale) {
        resultHost.replaceChildren();
        resultHost.hidden = false;
        resultHost.dir = locale === 'ar' ? 'rtl' : 'ltr';
        const isArabic = locale === 'ar';
        const hero = element('header', undefined, 'generator-result-header');
        hero.dir = resultHost.dir;
        const intro = document.createElement('div');
        intro.append(element('p', 'AI-generated suggestion', 'generator-ai-badge'));
        intro.append(element('h2', recipe.title));
        intro.append(element('p', recipe.description));
        const facts = element('p', undefined, 'generator-facts');
        const difficulty = isArabic ? { easy: 'سهل', medium: 'متوسط', hard: 'صعب' }[recipe.difficulty] : recipe.difficulty;
        facts.textContent = isArabic
            ? `التحضير ${recipe.preparation_time} د · الطهي ${recipe.cooking_time} د · ${difficulty}`
            : `${recipe.preparation_time} min prep · ${recipe.cooking_time} min cook · ${difficulty}`;
        if (recipe.category?.name) facts.textContent += ` · ${recipe.category.name}`;
        intro.append(facts);
        hero.append(intro);
        const plating = platingPreview(recipe.plating, isArabic);
        if (plating) hero.append(plating);
        resultHost.append(hero);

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
                line.append(element('span', ingredientText(item, validServings(), recipe.servings)));
                if (item.availability === 'available') {
                    const available = element('small', undefined, 'generator-availability');
                    if (item.availability_source === 'configured_pantry_staple') available.textContent = ' Pantry staple';
                    else if (item.available_quantity) {
                        available.append(document.createTextNode(' You have: '));
                        const amount = document.createElement('bdi');
                        amount.dir = 'auto';
                        amount.textContent = item.available_quantity;
                        available.append(amount);
                    } else available.textContent = isArabic ? 'متوفّر لديك' : 'On hand';
                    line.append(available);
                } else if (item.availability === 'additional') line.append(element('small', ' Additional ingredient to buy', 'generator-additional'));
                ingredientList.append(line);
            });
        }
        function validServings() {
            return servingInput.value && servingInput.validity.valid ? Number(servingInput.value) : recipe.servings;
        }
        renderIngredients();
        servingInput.addEventListener('input', renderIngredients);
        ingredientsSection.append(ingredientList);

        if (recipe.dietary_information?.length) {
            ingredientsSection.append(element('h3', 'Dietary information'));
            ingredientsSection.append(element('p', recipe.dietary_information.join(', ')));
        }
        resultHost.append(ingredientsSection);
        resultHost.append(element('p', 'AI ingredient quantities are estimates; user-entered available amounts are shown separately. Check labels and ingredients for allergies.', 'generator-facts'));
        if (recipe.nutrition) {
            const nutrition = document.createElement('section');
            nutrition.className = 'generator-nutrition';
            nutrition.append(element('h3', isArabic ? 'القيم الغذائية التقديرية' : 'Estimated nutrition'));
            const metrics = document.createElement('dl');
            const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
            const labels = isArabic
                ? {calories: 'السعرات الحرارية', protein: 'البروتين', carbs: 'الكربوهيدرات', fat: 'الدهون', fiber: 'الألياف'}
                : {calories: 'Calories', protein: 'Protein', carbs: 'Carbohydrates', fat: 'Fat', fiber: 'Fiber'};
            const totals = [];
            for (const [key, name] of Object.entries(labels)) {
                const value = recipe.nutrition[key];
                if (!Number.isFinite(value)) continue;
                const unit = key === 'calories' ? (isArabic ? 'سعرة' : 'kcal') : (isArabic ? 'غ' : 'g');
                const metric = document.createElement('div');
                const total = element('small', undefined);
                const amount = element('strong', `${number.format(value)} ${unit}`);
                const detail = element('dd', undefined);
                detail.append(amount, total);
                metric.append(element('dt', name), detail);
                metrics.append(metric);
                totals.push(() => { total.textContent = `${number.format(value * validServings())} ${unit}`; });
            }
            const renderTotals = () => totals.forEach(update => update());
            renderTotals();
            servingInput.addEventListener('input', renderTotals);
            nutrition.append(element('p', isArabic ? 'القيمة الكبيرة لكل حصّة، والصغيرة لكل الكمية المختارة.' : 'Large values are per serving. Smaller values are for the selected batch.', 'generator-facts'), metrics);
            resultHost.append(nutrition);
        }
        if (recipe.nutrition_highlights?.length) {
            const highlights = document.createElement('section');
            const list = document.createElement('ul');
            recipe.nutrition_highlights.forEach(note => list.append(element('li', note)));
            highlights.append(element('h3', isArabic ? 'ماذا تضيف المكوّنات غذائيًا؟' : 'What the ingredients contribute'), list);
            resultHost.append(highlights);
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
        resultHost.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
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
                avoid: document.getElementById('generatorAvoid').value.split(/[,،]/u).map(value => value.trim()).filter(Boolean),
                dietary_preferences: document.getElementById('generatorDietary').value.split(/[,،]/u).map(value => value.trim()).filter(Boolean),
                ingredient_policy: document.getElementById('ingredientPolicy').value
            }});
            renderRecipe(response.recipe, response.locale);
            message.textContent = response.locale === 'ar' ? 'وصفة مقترحة جاهزة.' : 'Your recipe suggestion is ready.';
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
