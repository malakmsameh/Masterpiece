(function () {
    'use strict';
    const api = window.SahteinApi;
    const form = document.getElementById('mealPlanForm');
    if (!form) return;
    const $ = id => document.getElementById(id);
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const today = new Date();
    const dateInput = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
    const end = new Date(today); end.setDate(end.getDate()+6);
    form.elements.start_date.value = dateInput(today);
    form.elements.end_date.value = dateInput(end);
    let recipes = [], mealTypes = [];
    const params = new URLSearchParams(window.location.search);
    const requestedRecipe = params.get('recipe_id');
    const requestedServings = Number(params.get('servings'));
    let pendingSelection = /^\d+$/.test(requestedRecipe || '') ? requestedRecipe : null;
    let editingPlan = null;
    let handoffRecipe = null;
    const handoff = $('mealPlanHandoff');
    const destination = $('mealPlanDestination');
    const rowSources = new WeakMap();
    const cancelEdit = document.createElement('button');
    cancelEdit.type = 'button';
    cancelEdit.className = 'btn btn-outline';
    cancelEdit.hidden = true;
    form.querySelector('[type="submit"]').after(cancelEdit);

    const localDate = value => new Date(`${String(value).slice(0, 10)}T12:00:00`);
    const t = label => window.SahteinLang?.t(label) || label;
    const showMessage = (text, error = false) => { $('mealPlannerMessage').textContent = text; $('mealPlannerMessage').style.color = error ? '#b42318' : ''; };
    const recipeLabel = row => window.SahteinLang?.value(row, 'title') ?? '';
    const agendaSelector = $('mealAgendaPlan');
    let agendaChoices = [];
    let calendarMode = 'week';
    let dayPicked = false;
    let agendaLoaded = false;
    let agendaFailed = false;
    let calendarDay = dateInput(today);
    const shiftDay = (day, delta) => {
        const next = localDate(day);
        next.setDate(next.getDate() + delta);
        return dateInput(next);
    };
    const ui = (english, arabic) => window.SahteinLang?.isArabic() ? arabic : english;
    function setPlannerLabels(isEditing = false) {
        const heading = $('mealPlanHeading');
        if (heading) heading.textContent = isEditing
            ? ui('Edit meal plan','تعديل خطة الوجبات')
            : ui('Create a custom meal plan','خطة وجبات جديدة');
        const start = document.querySelector('[data-planner-start]');
        if (start) start.textContent = ui('Create new plan','خطّطي وجباتك');
        const label = $('mealAgendaPlanLabel');
        if (label) label.textContent = ui('Plan','الخطة');
        form.elements.title.placeholder = ui('e.g. My weekly meals','مثال: وجبات الأسبوع');
        form.elements.daily_calorie_target.placeholder = ui('e.g. 2,000','مثال: ٢٠٠٠');
        function setCopy(id, en, ar) {
            const node = $(id);
            if (node) node.textContent = ui(en, ar);
        }
        setCopy('mealAgendaTitle', 'Meal calendar', 'تقويم الوجبات');
        setCopy('mealAgendaDaily', 'Daily', 'يومي');
        setCopy('mealAgendaWeekly', 'Weekly', 'أسبوعي');
        setCopy('mealAgendaToday', 'Today', 'اليوم');
        setCopy('mealAgendaDateLabel', 'Go to date', 'اذهبي لتاريخ');
        $('mealAgendaView')?.setAttribute('aria-label', ui('Calendar view', 'طريقة عرض التقويم'));
    }
    const defaultPlanTitle = () => ui('Weekly meals', 'وجبات الأسبوع');
    const genericTitles = new Set(['my meal plan','weekly meals','suggested week','خطة وجباتي','خطة وجبات','وجبات الأسبوع','أسبوع مقترح']);
    const planTitle = plan => {
        const title = String(plan.title ?? '').trim();
        return genericTitles.has(title.toLowerCase().replace(/\s*(?:·\s*)?#\d+$/u, '')) ? '' : title;
    };
    setPlannerLabels();
    window.addEventListener('tabkha:language-ready', () => setPlannerLabels(editingPlan !== null));

    function handoffMessage(message) {
        if (!handoff) return;
        handoff.hidden = !message;
        $('mealPlanHandoffMessage').textContent = message;
    }
    function explainHandoff() {
        if (!handoffRecipe) return;
        handoffMessage(ui(
            'Recipe ready: ' + recipeLabel(handoffRecipe) + '. Save the plan to keep it.',
            'انحطّت الوصفة: ' + recipeLabel(handoffRecipe) + '. احفظي الخطة عشان تظلّ فيها.'
        ));
    }
    function handoffMeal(date = form.elements.start_date.value) {
        return {
            recipe_id: handoffRecipe.id,
            scheduled_date: date,
            servings: requestedServings >= 0.25 && requestedServings <= 100 && Number.isInteger(requestedServings * 4) ? requestedServings : 1
        };
    }
    function syncDestination(plans) {
        if (!handoffRecipe || !destination) return;
        const selected = editingPlan == null ? '' : String(editingPlan);
        const active = plans.filter(plan => plan.status === 'active');
        $('mealPlanDestinationField').hidden = active.length === 0;
        handoff.querySelector('[data-plan-destination-label]').textContent = ui('Add to', 'أضيفي إلى');
        destination.replaceChildren(new Option(ui('New meal plan', 'خطة جديدة'), ''));
        for (const plan of active) destination.add(new Option(planOption(plan), String(plan.id)));
        destination.value = selected;
    }
    const recipePhoto = recipe => {
        if (!recipe?.image) return '';
        const site = (window.SAHTEIN_API_URL || 'http://127.0.0.1:8000/api').replace(/\/api\/?$/, '');
        const src = /^https?:\/\//i.test(recipe.image) ? recipe.image : `${site}/${recipe.image.replace(/^\/+/, '')}`;
        return `<img class="meal-agenda-photo" src="${esc(src)}" alt="" loading="lazy" width="96" height="64">`;
    };
    $('mealAgendaDays').addEventListener('error', event => {
        if (event.target.matches('.meal-agenda-photo')) event.target.remove();
    }, true);
    let dateNoteCount = 0;
    function addRow(meal = {}) {
        const wrap = document.createElement('div'); wrap.className = 'planned-meal-row';
        const opts = recipes.map(r => `<option value="${r.id}">${esc(recipeLabel(r))}</option>`).join('');
        const types = mealTypes.map(t => `<option value="${t.id}">${esc(window.SahteinLang?.value(t) || t.name)}</option>`).join('');
        wrap.innerHTML = `<label>${esc(ui('Date','\u0627\u0644\u062a\u0627\u0631\u064a\u062e'))}<input type="date" class="input-field" data-date required value="${esc(form.elements.start_date.value)}"></label><label>Meal type<select class="input-field" data-type><option value="">Choose meal type</option>${types}</select></label><label>Recipe<select class="input-field" data-recipe><option value="">${esc(ui('Choose a recipe','\u0627\u062e\u062a\u0627\u0631\u064a \u0648\u0635\u0641\u0629'))}</option>${opts}</select></label><label>Servings<input class="input-field" data-servings type="number" min="0.25" max="100" step="0.25" value="1" required></label><button class="btn btn-outline" type="button" data-remove aria-label="Remove meal">Remove</button>`;
        const dateNote = document.createElement('small');
        dateNote.className = 'planned-meal-date-error';
        dateNote.hidden = true;
        dateNote.id = 'planned-meal-date-error-' + (++dateNoteCount);
        const dateInput = wrap.querySelector('[data-date]');
        dateInput.setAttribute('aria-describedby', dateNote.id);
        dateInput.parentElement.append(dateNote);
        wrap.querySelector('[data-remove]').addEventListener('click', () => {
            wrap.remove();
            updateDateLimits();
        });
        $('plannedMealRows').append(wrap);
        if (meal.recipe_id) wrap.querySelector('[data-recipe]').value = meal.recipe_id;
        if (meal.meal_type_id) wrap.querySelector('[data-type]').value = meal.meal_type_id;
        if (meal.scheduled_date) wrap.querySelector('[data-date]').value = meal.scheduled_date.slice(0, 10);
        if (meal.servings != null) wrap.querySelector('[data-servings]').value = meal.servings;
        rowSources.set(wrap, meal);
        syncMealDates();
    }
    function planOption(plan) {
        const dateLabel = formatPlanDate(plan.start_date);
        const title = planTitle(plan);
        const peers = agendaChoices.filter(other => planTitle(other) === title);
        if (title && peers.length < 2) return title;
        const sameDay = peers.filter(other => String(other.start_date).slice(0,10) === String(plan.start_date).slice(0,10));
        const label = title ? title + ' · ' + dateLabel : dateLabel || defaultPlanTitle();
        const index = sameDay.findIndex(other => String(other.id) === String(plan.id));
        return sameDay.length > 1 && index >= 0
            ? label + ' (' + new Intl.NumberFormat(ui('en','ar-JO')).format(index + 1) + ')'
            : label;
    }
    function updateAgendaPicker() {
        if (!agendaSelector) return;
        const current = agendaSelector.value;
        $('mealAgendaPlanField').hidden = agendaChoices.length < 2;
        agendaSelector.replaceChildren(
            new Option(ui('All active plans','\u0643\u0644 \u0627\u0644\u062e\u0637\u0637 \u0627\u0644\u0646\u0634\u0637\u0629'), ''),
            ...agendaChoices.map(plan => new Option(planOption(plan), String(plan.id)))
        );
        agendaSelector.value = agendaChoices.some(plan => String(plan.id) === current) ? current : '';
    }
    const formatPlanDate = value => {
        if (!value) return '';
        const day = localDate(value);
        return Number.isNaN(day.valueOf()) ? '' : new Intl.DateTimeFormat(window.SahteinLang?.getLanguage() || 'ar', {month:'short', day:'numeric',year:'numeric'}).format(day);
    };

    function mealCount(n) {
        const ar = window.SahteinLang?.isArabic();
        const amount = new Intl.NumberFormat(ar ? 'ar-JO' : 'en').format(n);
        if (!ar) return amount + (n === 1 ? ' meal' : ' meals');
        if (n === 1) return '\u0648\u062c\u0628\u0629 \u0648\u0627\u062d\u062f\u0629';
        if (n === 2) return '\u0648\u062c\u0628\u062a\u0627\u0646';
        return amount + (n >= 3 && n <= 10 ? ' \u0648\u062c\u0628\u0627\u062a' : ' \u0648\u062c\u0628\u0629');
    }

    function renderCalendarMeal(item) {
        const {meal,plan}=item;
        const label = meal.recipe?.title || meal.custom_meal_name || ui('Meal','\u0648\u062c\u0628\u0629');
        const portions = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar',{maximumFractionDigits:2}).format(Number(meal.servings) || 1);
        const origin = !agendaSelector?.value && agendaChoices.length > 1 && planTitle(plan)
            ? `<small class="calendar-meal-source" data-no-translate><bdi>${esc(planTitle(plan))}</bdi></small>` : '';
        const details = [meal.meal_type?.name, portions + ' ' + ui('servings','حصص')];
        const calories = meal.portion_nutrition?.calories;
        if (calories != null && Number.isFinite(Number(calories))) {
            const rounded = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar',{maximumFractionDigits:0}).format(Number(calories));
            details.push(rounded + ' ' + ui('kcal','سعرة'));
        }
        const metadata = `<small class="calendar-meal-meta" data-no-translate>${details.filter(Boolean).map(value=>`<bdi>${esc(value)}</bdi>`).join(' <span aria-hidden="true">·</span> ')}</small>`;
        const contents = `${recipePhoto(meal.recipe)}<span class="calendar-meal-copy"><strong data-no-translate><bdi>${esc(label)}</bdi></strong>${metadata}${origin}</span>`;
        const recipeCard = meal.recipe?.id
            ? '<a class="calendar-meal" href="recipe-detail.html?id=' + encodeURIComponent(meal.recipe.id) + '">' + contents + '</a>'
            : '<div class="calendar-meal">' + contents + '</div>';
        const date = String(meal.scheduled_date).slice(0, 10);
        if (date > dateInput(new Date()) || (!meal.recipe?.id && !meal.custom_meal_name)) return '<div class="calendar-meal-entry calendar-meal-readonly">' + recipeCard + '</div>';
        const query = new URLSearchParams({ from_plan: '1', date, servings: String(meal.servings || 1) });
        if (meal.recipe?.id) query.set('recipe_id', meal.recipe.id);
        else query.set('entry', 'ingredients');
        if (meal.meal_type_id) query.set('meal_type_id', meal.meal_type_id);
        return '<div class="calendar-meal-entry">' + recipeCard +
            '<a class="calendar-log-meal" data-no-translate href="healthy-day.html?' + esc(query.toString()) +
            '" aria-label="' + esc(ui('I ate this: ', 'أكلتها: ') + label) + '"><span aria-hidden="true">+</span> ' +
            esc(ui('I ate this', 'أكلتها')) + '</a></div>';

    }

    function showAgenda() {
        const host = $('mealAgendaDays'), controls = $('mealAgendaControls');
        const daily = calendarMode === 'day';
        const locale = window.SahteinLang?.getLanguage() || 'ar';
        $('mealAgendaDaily')?.setAttribute('aria-pressed', String(daily));
        $('mealAgendaWeekly')?.setAttribute('aria-pressed', String(!daily));
        $('previousMealWeek').setAttribute('aria-label', daily ? ui('Previous day','\u0627\u0644\u064a\u0648\u0645 \u0627\u0644\u0633\u0627\u0628\u0642') : ui('Previous week','\u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u0633\u0627\u0628\u0642'));
        $('nextMealWeek').setAttribute('aria-label', daily ? ui('Next day','\u0627\u0644\u064a\u0648\u0645 \u0627\u0644\u062a\u0627\u0644\u064a') : ui('Next week','\u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u062a\u0627\u0644\u064a'));
        controls.hidden = !agendaLoaded;
        if (!agendaLoaded) {
            host.innerHTML = agendaFailed
                ? `<div class="calendar-empty-state"><p>${esc(ui('Could not load the calendar.','ما قدرنا نحمّل التقويم.'))}</p><button type="button" class="btn btn-outline" data-calendar-retry>${esc(ui('Retry','حاولي مرة ثانية'))}</button></div>`
                : `<p class="calendar-empty-state" role="status">${esc(ui('Loading your meals…','عم نحمّل وجباتك…'))}</p>`;
            return;
        }
        if ($('mealAgendaDate')) $('mealAgendaDate').value = calendarDay;
        const filter = agendaSelector?.value;
        const source = filter ? agendaChoices.filter(plan => String(plan.id) === filter) : agendaChoices;
        const byDay = new Map();
        for (const plan of source) {
            for (const meal of plan.meals || []) {
                const date = String(meal.scheduled_date).slice(0,10);
                if (!byDay.has(date)) byDay.set(date, []);
                byDay.get(date).push({meal,plan});
            }
        }
        const first = shiftDay(calendarDay, -localDate(calendarDay).getDay());
        const dateKeys = Array.from({length:7}, (_,i)=>shiftDay(first,i));
        const hasSelection = daily && dayPicked;
        const visibleDays = hasSelection ? [calendarDay] : dateKeys;
        const shortDay = new Intl.DateTimeFormat(locale,{weekday:'short'});
        const narrowDay = new Intl.DateTimeFormat(locale,{weekday:'narrow'});
        const weekday = new Intl.DateTimeFormat(locale,{weekday:'long'});
        const monthDay = new Intl.DateTimeFormat(locale,{month:'short',day:'numeric'});
        const full = new Intl.DateTimeFormat(locale,{dateStyle:'long'});
        const numbers = new Intl.NumberFormat(locale);
        const total = visibleDays.reduce((sum,date)=>sum+(byDay.get(date)?.length || 0),0);
        const range = hasSelection ? full.format(localDate(calendarDay)) : full.formatRange(localDate(first),localDate(dateKeys.at(-1)));
        $('mealAgendaRange').textContent = range + ' · ' + mealCount(total);
        const strip = `<ol class="calendar-date-strip" aria-label="${esc(ui('Days of the week','أيام الأسبوع'))}">${dateKeys.map(date=>{
            const day = localDate(date);
            const count = byDay.get(date)?.length || 0;
            const current = date === dateInput(new Date());
            const selected = hasSelection && date === calendarDay;
            const label = `${weekday.format(day)}، ${full.format(day)} · ${mealCount(count)}`;
            return `<li><button type="button" class="calendar-day-open" data-calendar-day="${date}"
                aria-label="${esc(label)}" data-planned="${Boolean(count)}" aria-pressed="${selected}" ${current?'aria-current="date"':''} data-no-translate>
                <span class="calendar-day-name">${esc(shortDay.format(day))}</span>
                <span class="calendar-day-narrow" aria-hidden="true">${esc(narrowDay.format(day))}</span>
                <time datetime="${date}">${esc(numbers.format(day.getDate()))}</time>
                ${current?'<span class="calendar-today-badge">'+esc(ui("Today","اليوم"))+'</span>':''}
                <span class="calendar-count-pill" aria-hidden="true">${count ? esc(numbers.format(count)) : '·'}</span>
            </button></li>`;
        }).join('')}</ol>`;
        const daysWithMeals = visibleDays.filter(date=>(byDay.get(date)?.length || 0)>0);
        const emptyArt = "<span class=\"planner-empty-art\" aria-hidden=\"true\"><svg viewBox=\"0 0 96 82\" fill=\"none\"><rect x=\"22\" y=\"10\" width=\"50\" height=\"63\" rx=\"8\" fill=\"#efe0bf\" stroke=\"#a47b56\" stroke-width=\"2\" transform=\"rotate(-8 48 40)\"/><rect x=\"28\" y=\"15\" width=\"41\" height=\"56\" rx=\"5\" fill=\"#fffdf2\" stroke=\"#a47b56\" stroke-width=\"1.5\" transform=\"rotate(5 48 40)\"/><path d=\"M35 30l3 3 5-6m-8 15 3 3 5-6m-8 15 3 3 5-6M48 31h13M48 43h13M48 55h13\" stroke=\"#55745a\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M15 69C9 54 14 42 21 34M14 55C4 51 3 42 4 40c8 0 12 7 10 15M16 62c8-1 13-6 13-12-8-1-12 5-13 12M80 71V31m-6-9v12c0 7 12 7 12 0V22m-6 0v18\" stroke=\"#79896b\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg></span>";
        const content = !hasSelection
            ? `<div class="calendar-empty-state planner-empty-illustrated">${emptyArt}<h3>${esc(ui("Choose a day to plan", "اختر يوماً للتخطيط"))}</h3><p>${esc(ui("Select any date to view its meals or add something new.", "اختر أي تاريخ لعرض وجباته أو إضافة وجبة جديدة."))}</p></div>`
            : daysWithMeals.length ? daysWithMeals.map(date=>{
            const day=localDate(date), meals=byDay.get(date);
            return `<section class="calendar-day-group">
                <div class="calendar-group-head">
                    <h3 data-no-translate>${esc(weekday.format(day))} <span>${esc(monthDay.format(day))}</span></h3>
                    <span class="calendar-group-count" data-no-translate>${esc(mealCount(meals.length))}</span>
                </div>
                <ul class="calendar-day-list">${meals.map(meal=>`<li>${renderCalendarMeal(meal)}</li>`).join('')}</ul>
            </section>`;
        }).join('') : `<div class="calendar-empty-state planner-empty-illustrated" data-no-translate>
            ${emptyArt}<h3>${esc(full.format(localDate(calendarDay)))}</h3><p>${esc(daily ? ui('No meals for this day.','ما في وجبات مخطّطة لهاليوم.') : ui('No meals for this week.','ما في وجبات مخطّطة لهالأسبوع.'))}</p>
            <a href="#mealPlanForm" data-plan-from-calendar>${esc(ui('Plan a meal','خطّطي وجبة'))}</a>
        </div>`;
        host.innerHTML = strip + '<div id="mealAgendaSelection" class="calendar-meal-groups" aria-live="polite">'+content+'</div>';
    }

    function setCalendar(mode, day, picked = false) {
        calendarMode = mode;
        dayPicked = picked;
        if (day && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(localDate(day).valueOf())) calendarDay = day;
        showAgenda();
    }
    $('mealAgendaDaily')?.addEventListener('click', () => setCalendar('day'));
    $('mealAgendaWeekly')?.addEventListener('click', () => setCalendar('week'));
    $('mealAgendaToday')?.addEventListener('click', () => setCalendar('day',dateInput(new Date()),true));
    $('mealAgendaDate')?.addEventListener('change', event => event.currentTarget.value && setCalendar('day',event.currentTarget.value,true));
    agendaSelector?.addEventListener('change', showAgenda);
    $('previousMealWeek').addEventListener('click', () => setCalendar(calendarMode,shiftDay(calendarDay,calendarMode === 'day' ? -1 : -7),dayPicked));
    $('nextMealWeek').addEventListener('click', () => setCalendar(calendarMode,shiftDay(calendarDay,calendarMode === 'day' ? 1 : 7),dayPicked));
    $('mealAgendaDays').addEventListener('click', event => {
        if (event.target.closest('[data-calendar-retry]')) {
            agendaFailed=false;showAgenda();loadPlans();return;
        }
        if (event.target.closest('[data-plan-from-calendar]')) {
            const rows=$('plannedMealRows');
            const selections=[...rows.querySelectorAll('[data-recipe]')];
            const hasDraft=editingPlan!==null || selections.some(select=>select.value) ||
                form.elements.title.value.trim() || form.elements.daily_calorie_target.value ||
                selections.length>1 || rows.querySelector('[data-type]')?.value ||
                Number(rows.querySelector('[data-servings]')?.value || 1)!==1 ||
                form.elements.start_date.value!==dateInput(today) || form.elements.end_date.value!==dateInput(end);
            if (!hasDraft) {
                form.elements.start_date.value=calendarDay;
                form.elements.end_date.value=calendarMode==='day' ? calendarDay : shiftDay(calendarDay,6);
                const rowDate=rows.querySelector('[data-date]');
                if(rowDate) rowDate.value=calendarDay;
                syncMealDates();
            }
            (selections[0] || form.elements.start_date).focus({preventScroll:true});
            return;
        }
        const day = event.target.closest('[data-calendar-day]');
        if (!day) return;
        setCalendar('day', day.dataset.calendarDay, true);
        $('mealAgendaDays').querySelector('[data-calendar-day][aria-pressed="true"]')?.focus({preventScroll:true});
    });
    window.addEventListener('tabkha:language-ready', () => {
        updateAgendaPicker();
        showAgenda();
    });

    let listRequest = 0;
    async function loadPlans(preferred = null, mealDate = null) {
        const request = ++listRequest;
        const host = $('mealPlansList');
        if (!preferred && !host.querySelector('.meal-plan-card')) {
            window.TabkhaFeedback.skeleton(host,2,'row');
        }
        let records = [];
        try {
            const result = await api.request('/user/meal-plans', {cache: 'no-store'});
            records = result.data || [];
            const last = Math.max(1, Number(result.last_page) || 1);
            for (let page = 2; page <= last; page++) {
                if (request !== listRequest) return;
                const next = await api.request('/user/meal-plans?page=' + page, {cache: 'no-store'});
                records.push(...(next.data || []));
            }
        } catch (error) {
            if (request !== listRequest) return;
            if (!preferred) {
                window.TabkhaFeedback.state(host,{error,retry:()=>loadPlans()});
                agendaFailed=true;showAgenda();
                return;
            }
            showMessage(ui('Plan saved. Other plans could not be refreshed.', 'انحفظت الخطة، بس تعذّر تحديث باقي الخطط.'));
        }
        if (request !== listRequest) return;
        window.TabkhaFeedback.ready(host);
        const saved = preferred && (records.find(plan => String(plan.id) === String(preferred.id)) || preferred);
        const data = saved ? [saved, ...records.filter(plan => String(plan.id) !== String(saved.id))] : records;
        agendaChoices = data.filter(plan => plan.status === 'active' && localDate(plan.start_date) <= localDate(plan.end_date));
        if (preferred && mealDate) {
            const savedDate = String(mealDate).slice(0,10);
            if (savedDate !== calendarDay) dayPicked = false;
            calendarDay = savedDate;
            if (agendaSelector && agendaSelector.value !== String(preferred.id)) agendaSelector.value = '';
        }
        agendaLoaded=true;agendaFailed=false;
        updateAgendaPicker();
        showAgenda();
        syncDestination(data);
        host.innerHTML = data.map(plan => `<article class="meal-plan-card" tabindex="-1"${String(plan.id) === String(preferred?.id) ? ' data-just-saved="true"' : ''}><div class="meal-plan-card-head"><div><span class="meal-plan-status ${esc(plan.status)}">${esc(plan.status === 'active' ? ui('Active', 'نشطة') : ui('Archived', 'مؤرشفة'))}</span>${planTitle(plan) ? `<h3 data-no-translate><bdi>${esc(planTitle(plan))}</bdi></h3>` : ''}<p><i class="fa-regular fa-calendar"></i> ${esc(formatPlanDate(plan.start_date))} – ${esc(formatPlanDate(plan.end_date))}</p></div><div class="meal-plan-card-actions"><button class="btn btn-outline btn-sm notranslate" data-edit="${plan.id}">${window.SahteinLang?.isArabic() ? 'تعديل الخطة' : 'Edit plan'}</button><button class="btn btn-outline btn-sm" data-no-translate data-toggle="${plan.id}" data-status="${plan.status === 'active' ? 'archived' : 'active'}">${plan.status === 'active' ? ui('Archive','أرشفة') : ui('Restore','استعادة')}</button><button class="btn btn-outline btn-sm" data-delete="${plan.id}"><i class="fa-regular fa-trash-can"></i> Delete</button></div></div><div class="meal-plan-card-meals"><strong>${esc(ui('Planned meals:','الوجبات المخططة:'))} <bdi>${(plan.meals || []).length}</bdi></strong><ul class="planned-meal-list">${(plan.meals || []).map(meal => `<li><span class="planned-meal-date">${esc(formatPlanDate(meal.scheduled_date))}</span><span>${esc(meal.meal_type?.name || ui('Meal','وجبة'))}</span><span>${esc(meal.recipe?.title || meal.custom_meal_name || 'Custom meal')} × ${esc(meal.servings)}${meal.portion_nutrition?.calories != null ? ` · ~${esc(meal.portion_nutrition.calories)} ${window.SahteinLang?.isArabic() ? 'سعرة' : 'kcal'}` : ''}</span></li>`).join('') || '<li>No meals added yet.</li>'}</ul></div></article>`).join('') || `<div class="meal-plan-empty"><span class="planner-empty-art" aria-hidden="true"><svg viewBox="0 0 96 82" fill="none"><rect x="22" y="10" width="50" height="63" rx="8" fill="#efe0bf" stroke="#a47b56" stroke-width="2" transform="rotate(-8 48 40)"/><rect x="28" y="15" width="41" height="56" rx="5" fill="#fffdf2" stroke="#a47b56" stroke-width="1.5" transform="rotate(5 48 40)"/><path d="M35 30l3 3 5-6m-8 15 3 3 5-6m-8 15 3 3 5-6M48 31h13M48 43h13M48 55h13" stroke="#55745a" stroke-width="2" stroke-linecap="round"/><path d="M15 69C9 54 14 42 21 34M14 55C4 51 3 42 4 40c8 0 12 7 10 15M16 62c8-1 13-6 13-12-8-1-12 5-13 12M80 71V31m-6-9v12c0 7 12 7 12 0V22m-6 0v18" stroke="#79896b" stroke-width="1.8" stroke-linecap="round"/></svg></span><h3>${esc(ui('No plans saved yet','\u0644\u0633\u0651\u0627 \u0645\u0627 \u0641\u064a \u062e\u0637\u0637 \u0645\u062d\u0641\u0648\u0638\u0629'))}</h3><p>${esc(ui('Create a plan above and save it to see it here.','\u0627\u0639\u0645\u0644\u064a \u062e\u0637\u0629 \u0641\u0648\u0642 \u0648\u0627\u062d\u0641\u0638\u064a\u0647\u0627 \u0639\u0634\u0627\u0646 \u062a\u0638\u0647\u0631 \u0647\u0648\u0646.'))}</p><a class="btn btn-primary" href="#mealPlanForm">${esc(ui("Create a custom plan","إنشاء خطة مخصصة"))}</a></div>`;
        const savedCard = host.querySelector('[data-just-saved]');
        savedCard?.focus?.({preventScroll: true});
        savedCard?.scrollIntoView?.({block:'nearest'});
    }
    function stopEditing() {
        editingPlan = null;
        setPlannerLabels();
        cancelEdit.hidden = true;
        form.reset();
        form.elements.title.value = '';
        form.elements.start_date.value = dateInput(today);
        form.elements.end_date.value = dateInput(end);
        $('plannedMealRows').replaceChildren();
        addRow();
    }
    function clearHandoff() {
        handoffRecipe = null; pendingSelection = null;
        if (destination) destination.value = '';
        if (handoff) $('mealPlanDestinationField').hidden = true;
        handoffMessage('');
        const url = new URL(location.href);
        url.searchParams.delete('recipe_id');
        url.searchParams.delete('servings');
        history.replaceState(history.state, '', url);
    }
    cancelEdit.addEventListener('click', () => {
        stopEditing();
        if (!handoffRecipe) return;
        $('plannedMealRows').replaceChildren();
        addRow(handoffMeal());
        destination.value = '';
        explainHandoff();
    });
    $('addPlannedMeal').addEventListener('click', () => {
        addRow();
        $('plannedMealRows').lastElementChild?.querySelector('[data-recipe]')?.focus();
    });
    function syncMealDates() {
        const first = form.elements.start_date.value;
        const last = form.elements.end_date.value;
        form.elements.end_date.min = first;
        for (const input of $('plannedMealRows').querySelectorAll('[data-date]')) {
            input.min = first;
            input.max = last;
            const invalid = Boolean(input.value && ((first && input.value < first) || (last && input.value > last)));
            if (invalid) input.setAttribute('aria-invalid', 'true');
            else input.removeAttribute('aria-invalid');
            const note = input.parentElement.querySelector('.planned-meal-date-error');
            note.hidden = !invalid;
            note.textContent = invalid ? ui('Move this meal inside the plan dates.', 'انقلي الوجبة لتاريخ ضمن الخطة.') : '';
        }
    }
    function updateDateLimits() {
        syncMealDates();
        const start = form.elements.start_date.value;
        const end = form.elements.end_date.value;
        const outOfRange = [...$('plannedMealRows').querySelectorAll('[data-date]')].some(input =>
            input.value && (input.value < start || input.value > end));
        const reversed = Boolean(start && end && end < start);
        showMessage(reversed
            ? ui('The end date must be on or after the start date.', 'تاريخ النهاية لازم يكون بنفس يوم البداية أو بعده.')
            : outOfRange ? ui('A meal date is outside this plan. Adjust it before saving.', 'في وجبة تاريخها برّا أيام الخطة. عدّلي التاريخ قبل الحفظ.') : '', reversed || outOfRange);
    }
    form.elements.start_date.addEventListener('change', updateDateLimits);
    form.elements.end_date.addEventListener('change', updateDateLimits);
    $('plannedMealRows').addEventListener('change', event => {
        if (event.target.matches('[data-date]')) updateDateLimits();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault(); const button = form.querySelector('[type="submit"]'); button.disabled = true;
        const meals = [...$('plannedMealRows').querySelectorAll('.planned-meal-row')].map(row => { const source = rowSources.get(row); return {custom_meal_name: source?.custom_meal_name, custom_calories: source?.custom_calories, custom_protein: source?.custom_protein, custom_carbs: source?.custom_carbs, custom_fat: source?.custom_fat, notes: source?.notes, scheduled_date: row.querySelector('[data-date]').value, meal_type_id: row.querySelector('[data-type]').value || null, recipe_id: row.querySelector('[data-recipe]').value || null, servings: Number(row.querySelector('[data-servings]').value)}; });
        if (!meals.length) { showMessage('Add at least one meal before saving your plan.', true); button.disabled = false; return; }
        if (meals.some(meal => !meal.recipe_id && !meal.custom_meal_name)) { showMessage('Choose a recipe for each planned meal.', true); button.disabled = false; return; }
        showMessage('Saving your meal plan…');
        $('mealPlannerMessage').classList.add('brand-working');
        try {
            const {meal_plan: savedPlan} = await api.request(editingPlan ? `/user/meal-plans/${editingPlan}` : '/user/meal-plans', {method:editingPlan ? 'PUT' : 'POST', body:{title:form.elements.title.value.trim() || defaultPlanTitle(),plan_type:(new Date(form.elements.end_date.value)-new Date(form.elements.start_date.value)) < 2*86400000 ? 'daily':'weekly',start_date:form.elements.start_date.value,end_date:form.elements.end_date.value,daily_calorie_target:form.elements.daily_calorie_target.value ? Number(form.elements.daily_calorie_target.value):null,meals}});
            const chosen = handoffRecipe && meals.filter(meal => String(meal.recipe_id) === String(handoffRecipe.id)).at(-1);
            if (handoffRecipe) clearHandoff();
            stopEditing();
            showMessage(ui('Meal plan saved.', 'انحفظت خطة الوجبات.'));
            await loadPlans(savedPlan, chosen?.scheduled_date || meals[0]?.scheduled_date);
        } catch (error) { showMessage(error.message, true); }
        finally { button.disabled = false; $('mealPlannerMessage').classList.remove('brand-working'); }
    });
    async function openExistingPlan(id) {
        const {meal_plan: plan} = await api.request(`/user/meal-plans/${id}`);
        const meals = plan.meals || [];
        if (meals.some(meal => meal.recipe_id && !meal.recipe)) {
            showMessage(ui('The plan has a recipe unavailable in this language.', 'في وصفة بالخطة مش متاحة بهاي اللغة.'), true);
            return false;
        }
        for (const meal of meals) {
            if (meal.recipe && !recipes.some(recipe => String(recipe.id) === String(meal.recipe.id))) recipes.push(meal.recipe);
        }
        editingPlan = plan.id;
        setPlannerLabels(true);
        form.elements.title.value = planTitle(plan);
        const first = form.elements.start_date.value = plan.start_date.slice(0, 10);
        const last = form.elements.end_date.value = plan.end_date.slice(0, 10);
        form.elements.daily_calorie_target.value = plan.daily_calorie_target ?? '';
        $('plannedMealRows').replaceChildren();
        meals.forEach(addRow);
        if (handoffRecipe) {
            const now = dateInput(today);
            const selectedDay = now >= first && now <= last ? now : first;
            addRow(handoffMeal(selectedDay));
            explainHandoff();
        }
        cancelEdit.textContent = ui('Cancel edit', 'إلغاء التعديل');
        cancelEdit.hidden = false;
        form.elements.title.focus();
        return true;
    }
    destination?.addEventListener('change', async () => {
        if (!handoffRecipe) return;
        const planId = destination.value;
        const previous = editingPlan == null ? '' : String(editingPlan);
        if (!planId) {
            stopEditing();
            $('plannedMealRows').replaceChildren();
            addRow(handoffMeal());
            explainHandoff();
            return;
        }
        destination.disabled = true;
        const submit = form.querySelector('[type="submit"]');
        submit.disabled = true;
        try {
            if (!await openExistingPlan(planId)) destination.value = previous;
        } catch (error) {
            showMessage(error.message, true);
            destination.value = previous;
        } finally {
            submit.disabled = false;
            destination.disabled = false;
        }
    });
    $('mealPlansList').addEventListener('click', async event => {
        const toggle = event.target.closest('[data-toggle]'), remove = event.target.closest('[data-delete]'); const edit = event.target.closest('[data-edit]'); if (!toggle && !remove && !edit) return;
        try {
            if (edit) {
                if (await openExistingPlan(edit.dataset.edit)) {
                    if (handoffRecipe && destination) destination.value = String(editingPlan);
                }
                return;
            }
            if (remove) {
                const prompt = window.SahteinLang?.isArabic() ? 'هل تريد حذف خطة الوجبات؟' : 'Delete this meal plan?';
                if (!await window.confirmDialog(prompt)) return;
                await api.request(`/user/meal-plans/${remove.dataset.delete}`, {method:'DELETE'});
                if (String(editingPlan) === remove.dataset.delete) stopEditing();
            }
            else { const id=toggle.dataset.toggle; const {meal_plan:p}=await api.request(`/user/meal-plans/${id}`); await api.request(`/user/meal-plans/${id}`,{method:'PUT',body:{title:p.title,plan_type:p.plan_type,start_date:String(p.start_date).slice(0,10),end_date:String(p.end_date).slice(0,10),status:toggle.dataset.status,daily_calorie_target:p.daily_calorie_target}}); }
            await loadPlans();
        } catch (error) { showMessage(error.message, true); }
    });
    async function refreshLocale() {
        try {
            const [recipeData, lookups] = await Promise.all([api.request('/recipes?per_page=100'), api.request('/lookups?groups=meal_types')]);
            recipes=recipeData.data||[]; mealTypes=lookups.meal_types||[];
            if (pendingSelection && !recipes.some(recipe => String(recipe.id) === pendingSelection)) {
                const {recipe} = await api.request(`/recipes/${pendingSelection}`).catch(() => ({}));
                if (recipe) recipes.unshift(recipe);
            }
            document.querySelectorAll('[data-recipe]').forEach(select=>{const selected=select.value;select.innerHTML='<option value="">'+esc(ui('Choose a recipe','اختاري وصفة'))+'</option>'+recipes.map(r=>`<option value="${r.id}">${esc(recipeLabel(r))}</option>`).join('');select.value=selected;});
            document.querySelectorAll('[data-type]').forEach(select=>{const selected=select.value;select.innerHTML='<option value="">Choose meal type</option>'+mealTypes.map(t=>`<option value="${t.id}">${esc(window.SahteinLang?.value(t)||t.name)}</option>`).join('');select.value=selected;});
            if (!$('plannedMealRows').children.length) addRow();
            if (pendingSelection) {
                handoffRecipe = recipes.find(recipe => String(recipe.id) === pendingSelection) || null;
                if (handoffRecipe) {
                    const select = $('plannedMealRows').querySelector('[data-recipe]');
                    select.value = pendingSelection;
                    select.closest('.planned-meal-row').querySelector('[data-servings]').value = handoffMeal().servings;
                    explainHandoff();
                    form.scrollIntoView({block: 'start'});
                } else {
                    handoffMessage(ui('Could not load the selected recipe.', 'تعذّر تحميل الوصفة المختارة.'));
                }
                pendingSelection = null;
            }
            await loadPlans();
        } catch(error) { showMessage(error.message,true); }
    }
    if (pendingSelection) handoffMessage(ui('Loading the selected recipe...', 'جاري تحميل الوصفة...'));
    window.TabkhaApplyWeeklyDraft = async draft => {
        const dateOk = value => /^\d{4}-\d{2}-\d{2}$/.test(value);
        const valid = draft && dateOk(draft.start) && dateOk(draft.end) &&
            Array.isArray(draft.meals) && draft.meals.length > 0 && draft.meals.length <= 21 &&
            draft.meals.every(m => Number.isSafeInteger(m.recipe_id) && m.recipe_id > 0 &&
                dateOk(m.scheduled_date) && m.scheduled_date >= draft.start && m.scheduled_date <= draft.end &&
                Number.isFinite(m.servings) && m.servings >= .25 && m.servings <= 100 && Number.isInteger(m.servings*4));
        if (!valid) return false;
        const dirty = editingPlan !== null ||
            [...$('plannedMealRows').querySelectorAll('[data-recipe]')].some(select=>select.value) ||
            Boolean(form.elements.title.value.trim()) || Boolean(form.elements.daily_calorie_target.value);
        if (dirty && !await window.confirmDialog(draft.confirmText)) return false;
        stopEditing();
        if (handoffRecipe || pendingSelection) clearHandoff();
        form.elements.title.value = draft.title;
        form.elements.start_date.value = draft.start;
        form.elements.end_date.value = draft.end;
        for (const m of draft.meals) {
            if (!recipes.some(r=>String(r.id)===String(m.recipe_id))) {
                recipes.push({id:m.recipe_id,title:m.title,locale:window.SahteinLang?.getLanguage() || 'ar'});
            }
        }
        $('plannedMealRows').replaceChildren();
        draft.meals.forEach(addRow);
        form.elements.title.focus({preventScroll:true});
        form.scrollIntoView({block:'start'});
        return true;
    };
    refreshLocale();
    window.addEventListener('tabkha:language-changed', refreshLocale);
})();
