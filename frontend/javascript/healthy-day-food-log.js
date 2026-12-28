(function () {
    'use strict';
    const api = window.SahteinApi;
    if (!api.token()) return;

    const $ = id => document.getElementById(id);
    const form = $('foodLogForm');
    const recipe = $('foodRecipe');
    const servings = $('foodServings');
    const mealType = $('foodMealType');
    const ingredientRows = $('foodIngredientRows');
    const preview = $('foodRecipePreview');
    const message = $('foodLogMessage');
    const openButton = $('openFoodLog');
    const saveButton = $('saveFoodLog');
    const list = $('foodLogList');
    const locale = () => window.SahteinLang?.getLanguage() || 'ar';
    const t = (en, ar) => locale() === 'ar' ? ar : en;
    const digits = (value, places = 2) => new Intl.NumberFormat(locale(), { maximumFractionDigits: places }).format(value);
    const node = (tag, text = '', className = '') => {
        const element = document.createElement(tag);
        element.textContent = text;
        if (className) element.className = className;
        return element;
    };
    const button = (text, className = 'btn btn-outline') => {
        const element = node('button', text, className);
        element.type = 'button';
        return element;
    };
    const fields = [
        ['calories', 'Calories', 'السعرات'],
        ['protein', 'Protein', 'البروتين'],
        ['carbohydrates', 'Carbs', 'الكربوهيدرات'],
        ['fat', 'Fat', 'الدهون'],
    ];
    const copy = {
        foodSummaryTitle: ['Nutrition today', 'تغذية اليوم'],
        openFoodLog: ['Log a meal', 'سجّل وجبة'],
        closeFoodLog: ['Cancel', 'إلغاء'],
        foodLogModeLabel: ['How are you logging this meal?', 'كيف بدك تسجّل وجبتك؟'],
        foodLogRecipeMode: ['From a Tabkha recipe', 'من وصفة طبخة'],
        foodLogIngredientsMode: ['From my ingredients', 'من مكوّناتي'],
        foodRecipeLabel: ['Recipe', 'الوصفة'],
        foodServingsLabel: ['Servings', 'عدد الحصص'],
        foodIngredientHint: ['Enter the total weight you ate in grams.', 'أدخل الوزن اللي أكلته من كل مكوّن بالجرام.'],
        addFoodIngredient: ['Add ingredient', 'أضف مكوّن'],
        foodMealTypeLabel: ['Meal type (optional)', 'نوع الوجبة (اختياري)'],
        foodLogTitle: ['Food diary', 'سجل الأكل'],
        foodDiaryDay: ['Day', 'اليوم'],
        foodDiaryWeek: ['Week', 'الأسبوع'],
        foodDiaryToday: ['Go to today', 'تاريخ اليوم'],
        foodDiaryDateLabel: ['Diary date', 'تاريخ السجل'],
        foodLogDateLabel: ['Meal date', 'تاريخ الوجبة'],
        foodAddSelected: ['Log a meal here', 'سجّلي وجبة لهاليوم'],
    };
    let ingredients = new Map();
    let recipes = new Map();
    let logs = null;
    let editing = null;
    let mode = 'recipe';
    let opener = openButton;
    let busy = false;
    let ready = false;
    let catalogLocale = '';
    let catalogRequest = 0;
    let logRequest = 0;
    let previewRequest = 0;
    let previewTimer;
    let recipeReady = false;
    let rowNumber = 0;

    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Amman';
    const calendar = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone, calendar: 'gregory', numberingSystem: 'latn',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });
    function clock() {
        const parts = Object.fromEntries(calendar.formatToParts(new Date()).map(p => [p.type, p.value]));
        return [parts.year, parts.month, parts.day].join('-') + 'T' +
            [parts.hour, parts.minute, parts.second].join(':');
    }
    const today = () => clock().slice(0, 10);
    const asDate = date => new Date(date + 'T00:00:00Z');
    function shiftDay(date, delta) {
        const day = asDate(date);
        day.setUTCDate(day.getUTCDate() + delta);
        return day.toISOString().slice(0, 10);
    }
    function validDay(date) {
        return /^\d{4}-\d{2}-\d{2}$/.test(date || '') && date >= '1000-01-01' &&
            date <= today() && Number.isFinite(asDate(date).valueOf()) &&
            asDate(date).toISOString().startsWith(date);
    }
    const displayDay = (date, small = false) => new Intl.DateTimeFormat(locale(), {
        timeZone: 'UTC', weekday: small ? 'short' : 'long', month: 'short', day: 'numeric',
    }).format(asDate(date));

    const diaryDate = $('foodDiaryDate');
    const mealDate = $('foodLogDate');
    let selectedDate = today();
    let diaryMode = 'day';
    let rangeRows = [];
    let dayTotals = new Map();
    let currentTotals = null;
    let loadedRange = '';
    const weekStart = date => shiftDay(date, -asDate(date).getUTCDay());
    const range = () => diaryMode === 'day' ? [selectedDate, selectedDate] :
        [weekStart(selectedDate), shiftDay(weekStart(selectedDate), 6)];

    function renderDiary(focus = false) {
        const [from, to] = range();
        diaryDate.max = mealDate.max = today();
        diaryDate.value = selectedDate;
        $('foodDiaryRange').textContent = from === to ? displayDay(from) :
            displayDay(from, true) + ' – ' + displayDay(to, true);
        $('foodDiaryDay').setAttribute('aria-pressed', String(diaryMode === 'day'));
        $('foodDiaryWeek').setAttribute('aria-pressed', String(diaryMode === 'week'));
        $('foodDiaryNext').disabled = (diaryMode === 'week' ? to : from) >= today();
        $('foodDiaryPrev').setAttribute('aria-label', diaryMode === 'week' ? t('Previous week', 'الأسبوع السابق') : t('Previous day', 'اليوم السابق'));
        $('foodDiaryNext').setAttribute('aria-label', diaryMode === 'week' ? t('Next week', 'الأسبوع التالي') : t('Next day', 'اليوم التالي'));
        $('foodSelectedTitle').textContent = t('Meals · ', 'وجبات · ') + displayDay(selectedDate);
        const week = $('foodWeekDays');
        week.hidden = diaryMode !== 'week';
        week.replaceChildren();
        if (week.hidden) return;
        for (let i = 0; i < 7; i++) {
            const date = shiftDay(from, i);
            const day = dayTotals.get(date);
            const choice = button('', 'food-week-day');
            choice.disabled = date > today();
            choice.setAttribute('aria-pressed', String(date === selectedDate));
            const summary = choice.disabled ? t('Upcoming', 'قادم') : !day ? '…' :
                !day.count ? t('No entries', 'ما في تسجيل') : measure(day.calories, 'calories');
            choice.setAttribute('aria-label', displayDay(date) + ': ' + summary);
            const shortDay = new Intl.DateTimeFormat(locale(), { timeZone: 'UTC', weekday: 'short' }).format(asDate(date));
            choice.append(node('strong', shortDay), node('bdi', digits(asDate(date).getUTCDate(), 0), 'food-diary-day-number'), node('small', summary));
            choice.addEventListener('click', () => selectDiary(date, 'week', true));
            week.append(choice);
            if (focus && date === selectedDate) choice.focus({ preventScroll: true });
        }
    }

    function selectDiary(date, view = diaryMode, focus = false) {
        if (!validDay(date)) return;
        selectedDate = date;
        diaryMode = view;
        if (loadedRange === range().join(':')) {
            logs = rangeRows.filter(log => log.local_date === selectedDate);
            setLogStatus('');
            renderDiary(focus);
            renderLogs();
            return;
        }
        loadLogs();
    }

    function measure(value, key = '') {
        if (value == null || value === '' || !Number.isFinite(Number(value))) return t('Unavailable', 'غير متاح');
        return `${digits(Number(value))} ${key === 'calories' ? t('kcal', 'سعرة') : t('g', 'غ')}`;
    }

    function nutritionList(values) {
        const list = node('dl', '', 'daily-nutrients');
        for (const [key, en, ar] of fields) {
            const cell = node('div');
            cell.append(node('dt', t(en, ar)));
            const value = node('dd');
            value.append(node('bdi', measure(values?.[key], key)));
            cell.append(value);
            list.append(cell);
        }
        return list;
    }

    function refreshSummary() {
        $('foodLogTotals').replaceChildren(...nutritionList(currentTotals).children);
        if (currentTotals?.count === 0) {
            for (const value of $('foodLogTotals').querySelectorAll('dd')) value.textContent = '—';
        }
        window.dispatchEvent(new CustomEvent('tabkha:food-log-total', { detail: currentTotals }));
        const selected = dayTotals.get(selectedDate);
        $('foodSelectedTotals').replaceChildren(...(selected?.count ? [nutritionList(selected)] : []));
    }

    function title(log) {
        if (log.recipe?.title) return log.recipe.title;
        if (log.items?.length) return t('Weighed meal', 'وجبة من مكوّناتي');
        return log.notes || t('Meal', 'وجبة');
    }

    function setLogStatus(text) { $('foodLogStatus').textContent = text; }

    function renderLogs() {
        refreshSummary();
        list.replaceChildren();
        if (!logs) return;
        if (!logs.length) {
            list.append(node('p', t('No meals logged for this date yet.', 'ما في وجبات مسجّلة لهالتاريخ.'), 'food-log-empty'));
        }
        for (const log of logs) {
            const card = node('article', '', 'food-log-card');
            const header = node('div', '', 'food-heading');
            const intro = node('div');
            const name = node('h3', title(log));
            name.dir = 'auto';
            const time = log.local_time && new Date('2000-01-01T' + log.local_time + ':00Z');
            const meta = [log.meal_type?.name, time && Number.isFinite(time.valueOf()) ?
                time.toLocaleTimeString(locale(), { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' }) : null].filter(Boolean);
            intro.append(name, node('p', meta.join(' · '), 'text-muted'));
            header.append(intro, node('strong', measure(log.calories, 'calories'), 'food-log-calories'));
            const actions = node('div', '', 'food-log-actions');
            const details = node('details', '', 'food-log-details');
            details.append(node('summary', t('Details', 'التفاصيل')));
            if (log.items?.length) {
                const items = node('ul', '', 'food-log-breakdown');
                for (const item of log.items) {
                    const saved = item.ingredient_snapshot || {};
                    const itemLine = node('li');
                    const itemName = t(saved.name, saved.name_ar) || saved.name || saved.name_ar || t('Ingredient', 'مكوّن');
                    itemLine.append(node('strong', itemName), node('bdi', measure(item.grams)), nutritionList(saved.nutrition));
                    items.append(itemLine);
                }
                details.append(items);
            } else if (log.recipe_id) {
                details.append(node('p', `${t('Servings', 'الحصص')} · ${digits(log.servings)}`, 'text-muted'));
                if (log.recipe?.ingredients?.length && log.recipe.servings > 0) {
                    const items = node('ul', '', 'food-log-breakdown');
                    const scale = log.servings / log.recipe.servings;
                    for (const ingredient of log.recipe.ingredients) {
                        const line = node('li');
                        const grams = ingredient.quantity_grams == null ? null : ingredient.quantity_grams * scale;
                        line.append(node('span', ingredient.name || t('Ingredient', 'مكوّن')), node('bdi', measure(grams)));
                        items.append(line);
                    }
                    details.append(node('p', t('Weights from the current recipe', 'الأوزان حسب الوصفة الحالية'), 'text-muted'), items);
                }
            }
            details.append(nutritionList(log));
            if (log.recipe || log.items?.length) {
                const edit = button(log.items?.length ? t('Edit ingredients', 'عدّل المكوّنات') : t('Edit servings', 'عدّل الحصص'));
                edit.addEventListener('click', () => openEditor(log, edit));
                actions.append(edit);
            } else if (!log.recipe_id && fields.every(([key]) => log[key] != null) && log.servings > 0) {
                const edit = button(t('Edit servings', 'عدّل الحصص'));
                edit.addEventListener('click', () => editManualTotal(log, edit));
                actions.append(edit);
            }
            const remove = button(t('Remove', 'إزالة'));
            remove.classList.add('food-log-remove');
            remove.addEventListener('click', async () => {
                if (!await window.confirmDialog('Remove this meal from the log?')) return;
                remove.disabled = true;
                try {
                    await api.request(`/user/food-logs/${log.id}`, { method: 'DELETE' });
                    await loadLogs(t('Meal removed.', 'انحذفت الوجبة.'));
                    openButton.focus();
                } catch (error) {
                    setLogStatus(errorText(error));
                    remove.disabled = false;
                }
            });
            actions.append(remove);
            header.append(actions);
            card.append(header, details);
            list.append(card);
        }
    }

    async function editManualTotal(log, trigger) {
        const input = await window.promptDialog('Update the servings logged for this meal.', log.servings, {
            title: 'Edit logged meal', inputLabel: 'Servings', inputType: 'number', min: '0.25', max: '100', step: '0.01',
        });
        if (input === null) return;
        const quantity = Number(input);
        if (!(quantity >= 0.25 && quantity <= 100)) {
            setLogStatus(t('Enter a serving size between 0.25 and 100.', 'أدخل عدد حصص بين 0.25 و100.'));
            return;
        }
        trigger.disabled = true;
        try {
            const factor = quantity / log.servings;
            const body = { servings: quantity };
            for (const [key] of fields) body[key] = Math.round(Number(log[key]) * factor * 100) / 100;
            await api.request('/user/food-logs/' + log.id, { method: 'PATCH', body });
            await loadLogs(t('Meal updated.', 'تعدّلت الوجبة.'));
            openButton.focus();
        } catch (error) {
            trigger.disabled = false;
            setLogStatus(errorText(error));
        }
    }

    async function loadLogs(notice = '') {
        const request = ++logRequest;
        const [from, to] = range();
        loadedRange = '';
        dayTotals = new Map();
        logs = null;
        renderDiary();
        renderLogs();
        setLogStatus(t('Loading meals…', 'عم نحمّل الوجبات…'));
        try {
            const query = new URLSearchParams({ from, to, timezone: zone });
            const result = await api.request('/user/food-logs?' + query);
            if (request !== logRequest) return;
            rangeRows = result.logs;
            dayTotals = new Map(result.days.map(day => [day.date, day]));
            currentTotals = result.today_totals;
            loadedRange = [from, to].join(':');
            logs = rangeRows.filter(log => log.local_date === selectedDate);
            renderDiary();
            renderLogs();
            setLogStatus(notice);
        } catch (error) {
            if (request !== logRequest) return;
            setLogStatus(errorText(error, t('Could not load this date.', 'ما قدرنا نحمّل هالتاريخ.')));
            const retry = button(t('Try again', 'جرّبي مرة ثانية'));
            retry.addEventListener('click', () => loadLogs());
            list.append(retry);
        }
    }

    function errorText(error, fallback = t('Could not save this change. Try again.', 'تعذّر حفظ التعديل. حاول مرة ثانية.')) {
        if (error.status === 401) return t('Sign in again, then retry.', 'سجّل الدخول مرة ثانية وحاول.');
        if (error.status === 403) return t('This account cannot perform this action.', 'هذا الحساب ما بقدر ينفّذ العملية.');
        if (error.status === 429) return t('Too many requests. Wait a moment and retry.', 'الطلبات كثيرة. استنّى شوي وحاول مرة ثانية.');
        if (error.status === 503 && mode === 'ingredients') return t('Weighed logging is unavailable on this database.', 'تسجيل الأوزان غير متاح على قاعدة البيانات الحالية.');
        return fallback;
    }

    function options(select, values, placeholder, chosen = select.value) {
        select.replaceChildren(new Option(placeholder, ''));
        for (const [id, label] of values) select.add(new Option(label, id));
        select.value = chosen;
    }

    function setRecipeOptions(chosen = recipe.value) {
        options(recipe, [...recipes].map(([id, row]) => [id, row.title]), t('Choose a recipe', 'اختار وصفة'), chosen);
        if (chosen && !recipes.has(chosen)) {
            recipe.add(new Option(t('Previously selected recipe · Unavailable', 'الوصفة المحددة سابقًا غير متاحة'), chosen));
            recipe.value = chosen;
        }
    }

    function setIngredientOptions(row, chosen = row.querySelector('select').value) {
        const select = row.querySelector('select');
        options(select, [...ingredients].map(([id, item]) => [id, item.name]), t('Choose an ingredient', 'اختار مكوّن'), chosen);
        if (chosen && !ingredients.has(chosen)) {
            select.add(new Option(t('Previously saved ingredient · Unavailable', 'المكوّن المحفوظ سابقًا غير متاح'), chosen));
            select.value = chosen;
        }
    }

    async function loadCatalog() {
        if (catalogLocale === locale()) return;
        const language = locale();
        const request = ++catalogRequest;
        ready = false;
        updateControls();
        message.textContent = t('Loading meal choices…', 'جارٍ تحميل خيارات الوجبة…');
        const [lookupResult, recipeResult] = await Promise.allSettled([
            api.request('/lookups?groups=ingredients,meal_types'),
            loadRecipeChoices(),
        ]);
        if (request !== catalogRequest) return;
        ready = lookupResult.status === 'fulfilled' && recipeResult.status === 'fulfilled';
        if (ready) {
            catalogLocale = language;
            ingredients = new Map(lookupResult.value.ingredients.map(item => [String(item.id), item]));
            recipes = new Map(recipeResult.value.map(item => [String(item.id), item]));
            options(mealType, lookupResult.value.meal_types.map(item => [item.id, item.name]), t('Choose meal type', 'اختار النوع'));
            setRecipeOptions();
            for (const row of ingredientRows.children) setIngredientOptions(row);
            message.textContent = '';
            queuePreview();
        } else {
            message.replaceChildren(document.createTextNode(t('Could not load meal choices. ', 'تعذّر تحميل خيارات الوجبة. ')));
            const retry = button(t('Try again', 'حاول مرة ثانية'));
            retry.addEventListener('click', loadCatalog);
            message.append(retry);
        }
        updateControls();
    }

    async function loadRecipeChoices() {
        const first = await api.request('/recipes?per_page=100');
        const choices = [...first.data];
        for (let page = 2; page <= first.last_page; page++) {
            const response = await api.request(`/recipes?per_page=100&page=${page}`);
            choices.push(...response.data);
        }
        return choices;
    }

    function addIngredient(item = null, focus = false) {
        const row = node('div', '', 'food-ingredient-row');
        const select = node('select', '', 'input-field');
        const weight = node('input', '', 'input-field');
        const errors = node('p', '', 'food-field-error');
        const remove = button(t('Remove', 'إزالة'));
        errors.id = `foodIngredientError${++rowNumber}`;
        select.setAttribute('aria-describedby', errors.id);
        weight.setAttribute('aria-describedby', errors.id);
        weight.type = 'text';
        weight.inputMode = 'decimal';
        weight.value = item?.grams ?? '';
        for (const [control, caption, key] of [[select, t('Ingredient', 'المكوّن'), 'ingredient'], [weight, t('Weight in grams', 'الوزن بالجرام'), 'weight']]) {
            const label = node('label');
            const text = node('span', caption);
            text.dataset.foodField = key;
            label.append(text, control);
            row.append(label);
        }
        remove.dataset.removeIngredient = '';
        remove.setAttribute('aria-label', t('Remove ingredient row', 'أزل سطر المكوّن'));
        row.append(remove, errors);
        ingredientRows.append(row);
        setIngredientOptions(row, item?.ingredient_id ? String(item.ingredient_id) : '');
        remove.addEventListener('click', () => {
            const adjacent = row.nextElementSibling || row.previousElementSibling;
            row.remove();
            updateControls();
            (adjacent?.querySelector('select') || $('addFoodIngredient')).focus();
        });
        if (focus) select.focus();
        updateControls();
    }

    function normalizedWeight(text) {
        const value = text.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 0x0f)).replace(/[٫,]/g, '.');
        return /^\d+(?:\.\d{1,2})?$/.test(value) ? Number(value) : NaN;
    }

    function showRowError(row, field, text) {
        const control = row.querySelector(field === 'grams' ? 'input' : 'select');
        control.setAttribute('aria-invalid', 'true');
        const error = row.querySelector('.food-field-error');
        error.textContent = [error.textContent, text].filter(Boolean).join(' · ');
        return control;
    }

    function ingredientPayload() {
        const items = [];
        const seen = new Set();
        let firstInvalid = null;
        if (!ingredientRows.children.length) {
            message.textContent = t('Add at least one ingredient.', 'أضف مكوّن واحد على الأقل.');
            $('addFoodIngredient').focus();
            return null;
        }
        for (const row of ingredientRows.children) {
            const id = row.querySelector('select').value;
            const grams = normalizedWeight(row.querySelector('input').value);
            const ingredient = ingredients.get(id);
            let ingredientError = '';
            if (!ingredient) ingredientError = t('Choose an available ingredient.', 'اختار مكوّن متوفر.');
            else if (seen.has(id)) ingredientError = t('Use each ingredient once.', 'استخدم كل مكوّن مرة واحدة.');
            else if (fields.some(([key]) => ingredient[`${key}_per_100g`] == null)) {
                ingredientError = t('Complete nutrition is unavailable for this ingredient.', 'القيم الغذائية الكاملة غير متاحة لهالمكوّن.');
            }
            if (ingredientError) {
                const field = showRowError(row, 'ingredient_id', ingredientError);
                firstInvalid ||= field;
            }
            if (!(grams >= 0.01 && grams <= 10000)) {
                const field = showRowError(row, 'grams', t('Enter 0.01–10,000 g, with up to two decimal places.', 'أدخل وزن بين 0.01 و10,000 غرام، لحد منزلتين عشريتين.'));
                firstInvalid ||= field;
            }
            seen.add(id);
            items.push({ ingredient_id: Number(id), grams });
        }
        if (firstInvalid) {
            firstInvalid.focus();
            return null;
        }
        return items;
    }

    function updateControls() {
        saveButton.disabled = busy || !ready || (mode === 'recipe' && !recipeReady);
        $('addFoodIngredient').disabled = busy || !ready || ingredientRows.children.length >= 30;
        $('closeFoodLog').disabled = busy;
        form.setAttribute('aria-busy', String(busy));
        saveButton.textContent = busy ? t('Saving…', 'جارٍ الحفظ…') : t('Save meal', 'احفظ الوجبة');
    }

    function queuePreview() {
        const request = ++previewRequest;
        clearTimeout(previewTimer);
        recipeReady = false;
        preview.replaceChildren();
        updateControls();
        if (form.hidden || mode !== 'recipe' || !ready || !recipe.value || !servings.value || !servings.checkValidity()) return;
        const id = recipe.value;
        const quantity = Number(servings.value);
        preview.textContent = t('Calculating portion…', 'جارٍ حساب الحصّة…');
        previewTimer = setTimeout(async () => {
            try {
                const response = await api.request(`/recipes/${id}?portions=${quantity}`);
                if (request !== previewRequest) return;
                const portion = response.portion.nutrition.portion;
                let values = { ...portion, carbohydrates: portion.carbs };
                const stored = response.recipe;
                if (fields.some(([key]) => values[key] == null) && stored.nutrition_status !== 'unverified') {
                    const keys = { calories: 'calories', protein: 'protein', carbohydrates: 'carbs', fat: 'fat' };
                    if (fields.every(([key]) => stored[`${keys[key]}_per_serving`] != null)) {
                        values = Object.fromEntries(fields.map(([key]) => [key, Number(stored[`${keys[key]}_per_serving`]) * quantity]));
                    }
                }
                recipeReady = fields.every(([key]) => values[key] != null);
                preview.replaceChildren(
                    node('p', recipeReady ? t('Nutrition for your selected portion', 'تغذية الحصّة اللي اخترتها') : t('Complete nutrition is unavailable for this recipe.', 'القيم الغذائية الكاملة غير متاحة لهالوصفة.')),
                    nutritionList(values),
                );
            } catch (error) {
                if (request !== previewRequest) return;
                preview.replaceChildren(node('p', t('Could not load portion nutrition.', 'تعذّر تحميل تغذية الحصّة.')));
                const retry = button(t('Try again', 'حاول مرة ثانية'));
                retry.addEventListener('click', queuePreview);
                preview.append(retry);
            } finally {
                if (request === previewRequest) updateControls();
            }
        }, 180);
    }

    function syncMode() {
        $('foodRecipeFields').hidden = mode !== 'recipe';
        preview.hidden = mode !== 'recipe';
        $('foodIngredientFields').hidden = mode !== 'ingredients';
        if (mode === 'ingredients' && !ingredientRows.children.length) addIngredient();
        queuePreview();
    }

    function openEditor(log = null, trigger = openButton, draft = {}) {
        if (busy) return;
        editing = log;
        opener = trigger;
        form.reset();
        ingredientRows.replaceChildren();
        message.textContent = '';
        mode = log?.items?.length || draft.ingredients ? 'ingredients' : 'recipe';
        form.elements.entryMode.value = mode;
        $('foodLogModes').hidden = Boolean(log);
        form.hidden = false;
        openButton.setAttribute('aria-expanded', 'true');
        $('foodLogFormTitle').textContent = log ? t('Edit meal', 'عدّل الوجبة') : t('Log a meal', 'سجّل وجبة');
        const chosen = log?.recipe_id || draft.recipe;
        setRecipeOptions(chosen ? String(chosen) : '');
        servings.value = log?.servings ?? draft.servings ?? 1;
        const chosenType = log?.meal_type_id || draft.type;
        mealType.value = chosenType || '';
        mealDate.max = today();
        mealDate.value = log?.local_date ?? draft.date ?? selectedDate;
        $('foodPlanHint').hidden = !draft.planned;
        $('foodPlanHint').textContent = draft.ingredients ?
            t('Add the ingredients you actually ate, then confirm.', 'ضيفي المكوّنات اللي أكلتيها فعليًا وبعدين احفظي.') :
            t('From your plan. Check the portion and date before saving.', 'من خطّتك. تأكدي من الحصّة والتاريخ قبل الحفظ.');
        for (const item of log?.items || []) addIngredient(item);
        syncMode();
        loadCatalog().then(() => {
            if (!form.hidden && editing === log && chosenType) mealType.value = chosenType;
        });
        $('foodLogFormTitle').focus();
    }

    function closeEditor() {
        form.hidden = true;
        previewRequest++;
        clearTimeout(previewTimer);
        openButton.setAttribute('aria-expanded', 'false');
        (opener.isConnected ? opener : openButton).focus();
    }

    function showSaveError(error) {
        let invalid = null;
        for (const [key, messages] of Object.entries(error.errors || {})) {
            const match = key.match(/^items\.(\d+)\.(ingredient_id|grams)$/);
            const row = match && ingredientRows.children[Number(match[1])];
            if (!row) continue;
            const text = t(messages[0], match[2] === 'grams' ? 'تحقّق من الوزن المُدخل.' : 'تحقّق من المكوّن وتوفّر قيمه الغذائية.');
            const control = showRowError(row, match[2], text);
            invalid ||= control;
        }
        if (invalid) invalid.focus();
        message.textContent = invalid ? t('Check the highlighted ingredients.', 'تحقّق من الأسطر المحدّدة.')
            : errorText(error, error.status === 422 ? t('Check the recipe, serving size, and meal type.', 'تحقّق من الوصفة وعدد الحصص ونوع الوجبة.') : undefined);
    }

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (saveButton.disabled) return;
        message.textContent = '';
        for (const row of ingredientRows.children) {
            row.querySelector('.food-field-error').textContent = '';
            row.querySelectorAll('[aria-invalid]').forEach(control => control.removeAttribute('aria-invalid'));
        }
        const body = { meal_type_id: mealType.value ? Number(mealType.value) : null };
        if (!validDay(mealDate.value)) {
            message.textContent = t('Choose today or an earlier date.', 'اختاري اليوم أو تاريخ أقدم.');
            mealDate.focus();
            return;
        }
        if (!editing || mealDate.value !== editing.local_date) {
            body.consumed_at = mealDate.value + 'T' + (editing?.local_time ? editing.local_time + ':00' : clock().slice(11));
            body.timezone = zone;
        }
        if (mode === 'recipe') {
            body.recipe_id = Number(recipe.value);
            body.servings = Number(servings.value);
        } else {
            body.items = ingredientPayload();
            if (!body.items) return;
            if (!editing) body.servings = 1;
        }
        busy = true;
        updateControls();
        try {
            const path = editing ? `/user/food-logs/${editing.id}` : '/user/food-logs';
            const { log } = await api.request(path, { method: editing ? 'PATCH' : 'POST', body });
            const updated = Boolean(editing);
            selectedDate = log.local_date;
            await loadLogs(updated ? t('Meal updated.', 'تعدّلت الوجبة.') : t('Meal saved to the diary.', 'انحفظت الوجبة بالسجل.'));
            closeEditor();
        } catch (error) {
            showSaveError(error);
        } finally {
            busy = false;
            updateControls();
        }
    });

    openButton.addEventListener('click', () => form.hidden ? openEditor(null, openButton, { date: today() }) : $('foodLogFormTitle').focus());
    $('foodAddSelected').addEventListener('click', event => form.hidden ? openEditor(null, event.currentTarget) : $('foodLogFormTitle').focus());
    $('foodDiaryDay').addEventListener('click', () => selectDiary(selectedDate, 'day'));
    $('foodDiaryWeek').addEventListener('click', () => selectDiary(selectedDate, 'week'));
    $('foodDiaryToday').addEventListener('click', () => selectDiary(today()));
    $('foodDiaryPrev').addEventListener('click', () => selectDiary(shiftDay(selectedDate, diaryMode === 'week' ? -7 : -1)));
    $('foodDiaryNext').addEventListener('click', () => selectDiary([today(), shiftDay(selectedDate, diaryMode === 'week' ? 7 : 1)].sort()[0]));
    diaryDate.addEventListener('change', () => {
        if (validDay(diaryDate.value)) selectDiary(diaryDate.value);
        else diaryDate.value = selectedDate;
    });
    $('closeFoodLog').addEventListener('click', closeEditor);
    $('addFoodIngredient').addEventListener('click', () => addIngredient(null, true));
    form.addEventListener('change', event => {
        if (event.target.name === 'entryMode') {
            mode = event.target.value;
            message.textContent = '';
            syncMode();
        } else if (event.target === recipe) queuePreview();
    });
    servings.addEventListener('input', queuePreview);
    ingredientRows.addEventListener('input', event => {
        const row = event.target.closest('.food-ingredient-row');
        if (!row) return;
        row.querySelector('.food-field-error').textContent = '';
        row.querySelectorAll('[aria-invalid]').forEach(control => control.removeAttribute('aria-invalid'));
    });

    function localize() {
        for (const [id, labels] of Object.entries(copy)) $(id).textContent = t(...labels);
        $('foodDiaryViews').setAttribute('aria-label', t('Diary view', 'عرض سجل الأكل'));
        renderDiary();
        $('foodLogFormTitle').textContent = editing ? t('Edit meal', 'عدّل الوجبة') : t('Log a meal', 'سجّل وجبة');
        for (const row of ingredientRows.children) {
            row.querySelector('[data-food-field=ingredient]').textContent = t('Ingredient', 'المكوّن');
            row.querySelector('[data-food-field=weight]').textContent = t('Weight in grams', 'الوزن بالجرام');
            const remove = row.querySelector('[data-remove-ingredient]');
            remove.textContent = t('Remove', 'إزالة');
            remove.setAttribute('aria-label', t('Remove ingredient row', 'أزل سطر المكوّن'));
        }
        updateControls();
    }

    localize();
    const handoff = new URLSearchParams(location.search);
    const incoming = handoff.get('recipe_id');
    const fromPlan = handoff.get('from_plan') === '1';
    const custom = fromPlan && handoff.get('entry') === 'ingredients';
    const date = handoff.get('date');
    if (validDay(date)) selectedDate = date;
    if (/^\d+$/.test(incoming || '') || custom) {
        const quantity = Number(handoff.get('servings'));
        openEditor(null, $('foodAddSelected'), {
            date: selectedDate, recipe: incoming, ingredients: custom, planned: fromPlan,
            servings: quantity >= 0.25 && quantity <= 100 ? quantity : 1,
            type: /^\d+$/.test(handoff.get('meal_type_id') || '') ? handoff.get('meal_type_id') : null,
        });
        if (fromPlan) {
            const url = new URL(location.href);
            for (const key of ['recipe_id', 'from_plan', 'entry', 'servings', 'meal_type_id', 'date']) url.searchParams.delete(key);
            history.replaceState(null, '', url.pathname + url.search);
        }
    }
    loadLogs();
    window.addEventListener('tabkha:language-changed', () => {
        localize();
        renderLogs();
        loadLogs();
        if (!form.hidden) loadCatalog();
    });
})();
