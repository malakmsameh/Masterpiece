(function () {
    'use strict';
    const api = window.SahteinApi;
    const fasting = window.TabkhaFasting;
    const recipesHost = document.getElementById('healthyDayRecipes');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';
    let activeFastStartedAt = null;
    let fastingGoalSeconds = 16 * 3600;
    let fastingRequest = 0;
    let dailyWaterTargetMl = 2000;
    let calorieTarget = null;
    let loggedCalories = null;
    let loggedMeals = null;
    let foodTotalsLoading = true;
    let selectedDate = '';
    let zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Amman';
    let trackerRequest = 0;
    let trackerRange = [];
    let trackerData = null;
    let waterBusy = false;
    const $ = id => document.getElementById(id);
    const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: zone });

    const t = label => window.SahteinLang?.t(label) || label;
    const ui = (english, arabic) => window.SahteinLang?.isArabic() ? arabic : english;

    function updateCalorieProgress() {
        const progress = document.getElementById('dailyCalorieProgress');
        const value = document.getElementById('dailyCalorieProgressText');
        if (!progress) return;
        $('dailyCalorieLabel').textContent = ui('Calories logged', 'السعرات المسجلة');
        if (loggedCalories === null) {
            progress.hidden = true;
            if(foodTotalsLoading){value.textContent=ui('Loading meals…','جارٍ تحميل الوجبات…');return;}
            value.textContent = loggedMeals === 0 ? ui('No meals logged', 'ما في وجبات مسجّلة') : ui('Unavailable', 'غير متاح');
            return;
        }
        const format = new Intl.NumberFormat(window.SahteinLang?.isArabic()?'ar-JO':'en-US');
        progress.hidden = !calorieTarget;
        progress.max = calorieTarget || 1;
        progress.value = loggedCalories;
        const total = format.format(Math.round(loggedCalories));
        const target = calorieTarget ? ` / ${format.format(calorieTarget)}` : '';
        const count = document.createElement('bdi');
        count.dir = 'ltr';
        count.textContent = total + target;
        value.replaceChildren(count, ' ' + ui('kcal','سعرة'));
    }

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
            dailyWaterTargetMl = Number(profile.daily_water_target || 2000);
            if (name) {
                const person = document.createElement('bdi');
                person.textContent = user.name || '';
                name.replaceChildren(t(user.name ? 'Hello,' : 'Your targets'), ' ', person);
            }
            calorieTarget = Number(profile.daily_calorie_target) || null;
            updateCalorieProgress();
            const number=new Intl.NumberFormat(window.SahteinLang?.getLanguage?.()||'ar');
            document.getElementById('wellnessCalories').textContent = profile.daily_calorie_target ? number.format(profile.daily_calorie_target) : t('Not set');
            document.getElementById('wellnessWater').textContent = profile.daily_water_target ? number.format(profile.daily_water_target) : t('Not set');
        } catch (error) {
            if (name) name.textContent = 'Profile targets could not be loaded. Sign in again to refresh your account.';
        }
    }

    function paintDashboardFastTimer() {
        const elapsedNode = document.getElementById('dashboardFastingTime');
        if (activeFastStartedAt === null) return;
        const elapsedSeconds = Math.max(0, Math.floor((Date.now() - activeFastStartedAt) / 1000));
        const hours = Math.floor(elapsedSeconds / 3600);
        const minutes = Math.floor((elapsedSeconds % 3600) / 60);
        const seconds = elapsedSeconds % 60;
        elapsedNode.textContent = [hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':');
        document.getElementById('dashboardFastingProgress').value = elapsedSeconds / fastingGoalSeconds;
    }

    async function loadFastingStatus() {
        const request = ++fastingRequest;
        const card = document.getElementById('dashboardFastingCard');
        const status = document.getElementById('dashboardFastingState');
        const elapsed = document.getElementById('dashboardFastingTime');
        const progress = document.getElementById('dashboardFastingProgress');
        const plan = document.getElementById('dashboardFastingPlan');
        $('dashboardFastingLabel').textContent = ui('Live fasting timer', 'مؤقت الصيام الحالي');
        const token = api.token();
        const showIdle = (message, state = 'false') => {
            activeFastStartedAt = null;
            card.dataset.fastingActive = state;
            elapsed.textContent = '—';
            status.textContent = message;
            progress.hidden = true;
            progress.value = 0;
        };
        if (!token) {
            plan.textContent = '';
            showIdle(ui('Sign in to see your fasting timer.', 'سجّلي الدخول لعرض مؤقّت الصيام.'));
            return;
        }
        if (!status.textContent) status.textContent = ui('Checking fasting status…', 'جارٍ التحقق من حالة الصيام…');
        try {
            const { schedule, active_session: session, eligible } = await fasting.status();
            if (request !== fastingRequest || token !== api.token()) return;
            if (eligible !== true && !session) {
                plan.textContent = '';
                showIdle(ui('Fasting plans are available from age 20.', 'الصيام متاح لمن هم في عمر ٢٠ عاماً فأكثر.'));
                return;
            }
            const candidateHours = Number(session?.schedule?.fasting_hours ?? schedule?.fasting_hours);
            const hours = Number.isFinite(candidateHours) && candidateHours > 0 && candidateHours < 24 ? candidateHours : 16;
            fastingGoalSeconds = hours * 3600;
            plan.textContent = ui(`${hours}:${24 - hours} plan`, `خطة ${hours}:${24 - hours}`);
            activeFastStartedAt = fasting.timestamp(session?.started_at);
            if (session && activeFastStartedAt !== null) {
                const startTime = new Date(activeFastStartedAt).toLocaleTimeString(ui('en', 'ar'), { hour: '2-digit', minute: '2-digit' });
                card.dataset.fastingActive = 'true';
                status.textContent = ui(`Fasting in progress · Started at ${startTime}`, `الصيام جارٍ · بدأ الساعة ${startTime}`);
                progress.hidden = false;
                paintDashboardFastTimer();
            } else {
                showIdle(session
                    ? ui('Could not read the start time.', 'تعذّر قراءة وقت بداية الصيام.')
                    : ui('No active fast', 'لا يوجد صيام نشط'));
            }
        } catch (error) {
            if (request !== fastingRequest || token !== api.token()) return;
            plan.textContent = '';
            showIdle(error.status === 401
                ? ui('Sign in again to see your fasting timer.', 'سجّلي الدخول من جديد لعرض مؤقّت الصيام.')
                : ui('Could not load fasting status.', 'تعذّر تحميل حالة الصيام.'));
        }
    }

    function renderDayTrackers() {
        if (!selectedDate) return;
        const date = selectedDate;
        const format = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar', {maximumFractionDigits: 2});
        const {water, fasts} = trackerData || {};
        const amount = water?.[date];
        const summary = fasts?.[date];
        $('dashboardWaterLabel').textContent = ui('Water logged', 'الماء المسجل');
        $('dashboardWaterAdd').textContent = ui('+ 250 ml', '+ 250 مل');
        $('dashboardWaterAmount').textContent = amount == null ? '—' : format.format(amount) + ui(' ml', ' مل');
        $('dashboardWaterGoal').textContent = ui('Goal: ', 'الهدف: ') + format.format(dailyWaterTargetMl) + ui(' ml', ' مل');
        $('dashboardWaterBar').style.width = Math.min(100, (amount || 0) / dailyWaterTargetMl * 100) + '%';
        $('dashboardWaterAdd').disabled = !water || waterBusy;
        $('dashboardWaterGlasses').textContent = !trackerData ? ui('Loading…', 'جاري التحميل…') :
            !water ? ui('Could not load water.', 'تعذر تحميل سجل الماء.') :
            amount == null ? ui('No water logged', 'لم يتم تسجيل الماء') :
            format.format(amount / 250) + ui(' glasses logged', ' كوب مسجل');
        $('dashboardFastingHistory').textContent = !trackerData ? '' :
            !fasts ? ui('Could not load fasting history.', 'تعذر تحميل سجل الصيام.') :
            summary ? ui('Completed fasts started on selected day: ', 'صيام مكتمل بدأ في اليوم المحدد: ') +
                format.format(summary.hours) + ui(' h', ' ساعة') :
                ui('No completed fast started on selected day.', 'لا يوجد صيام مكتمل بدأ في اليوم المحدد.');
        window.dispatchEvent(new CustomEvent('tabkha:day-trackers', {detail:{ range: trackerRange, water, fasts }}));
    }

    async function loadDayTrackers() {
        if (!selectedDate || !api.token()) return;
        const request = ++trackerRequest;
        const [from, to] = trackerRange;
        trackerData = null;
        for(const id of ['dashboardWaterGlasses','dashboardFastingHistory'])$(id)?.classList.add('tabkha-inline-skeleton');
        renderDayTrackers();
        const params = new URLSearchParams({ from, to, timezone: zone });
        const [water, history] = await Promise.allSettled([
            api.request('/user/water-logs?' + params),
            api.request('/user/fasting/sessions?' + params),
        ]);
        if (request !== trackerRequest) return;
        const fasts = history.status === 'fulfilled' ? {} : null;
        for (const session of history.value?.sessions || []) {
            const start = fasting.timestamp(session.started_at), end = fasting.timestamp(session.ended_at);
            if (session.status !== 'completed' || start === null || end === null || end < start) continue;
            const day = new Date(start).toLocaleDateString('sv-SE', {timeZone:zone});
            fasts[day] ||= {count:0, hours:0};
            fasts[day].count++;
            fasts[day].hours += (end - start) / 3600000;
        }
        for(const id of ['dashboardWaterGlasses','dashboardFastingHistory'])$(id)?.classList.remove('tabkha-inline-skeleton');
        trackerData = {water: water.status === 'fulfilled' ? water.value.daily_totals || {} : null, fasts};
        renderDayTrackers();
    }

    $('dashboardWaterAdd').addEventListener('click', async () => {
        if (waterBusy || !selectedDate) return;
        waterBusy = true;
        $('dashboardWaterAdd').disabled = true;
        try {
            const body = { amount_ml: 250, timezone: zone };
            if (selectedDate !== today()) body.logged_at = selectedDate + 'T12:00:00';
            await api.request('/user/water-logs', { method: 'POST', body });
            window.showToast?.(ui('Water logged.', 'تم تسجيل الماء.'));
        } catch (_) {
            window.showToast?.(ui('Could not log water. Try again.', 'تعذر تسجيل الماء. حاولي مرة أخرى.'), true);
        } finally {
            waterBusy = false;
            await loadDayTrackers();
        }
    });

    async function loadRecipes() {
        if (!recipesHost) return;
        const feedback=window.TabkhaFeedback;feedback.skeleton(recipesHost,3);
        try {
            const response = await api.request('/recipes?page=1');
            feedback.ready(recipesHost);
            recipesHost.innerHTML = (response.data || []).slice(0, 6).map(recipe => {
                const siteBase = api.base.replace(/\/api\/?$/, '');
                const url = recipe.image ? (/^https?:\/\//i.test(recipe.image) ? recipe.image : `${siteBase}${recipe.image.startsWith('/') ? recipe.image : `/${recipe.image}`}`) : '';
                const image = url ? `<img src="${esc(url)}" alt="${esc(localeValue(recipe, 'title'))}" class="card-img" loading="lazy">` : '';
                const nutrition = recipe.nutrition_status === 'unverified' || recipe.calories_per_serving == null
                    ? 'Nutrition unverified' : `${recipe.nutrition_status === 'estimated' ? '~' : ''}${Math.round(recipe.calories_per_serving)} kcal`;
                return `<a class="recipe-card" data-allergy-recipe-id="${Number(recipe.id)}" href="recipe-detail.html?id=${encodeURIComponent(recipe.id)}"><div class="card-img-wrap ${image ? '' : 'image-missing'}">${image}<div class="card-badges"><span class="card-badge">${esc(nutrition)}</span></div></div><div class="card-body"><span class="card-tag">${esc(localeValue(recipe.category) || 'Tabkha')}</span><h3 class="card-title">${esc(localeValue(recipe, 'title'))}</h3><p class="card-desc">${esc(localeValue(recipe, 'description'))}</p></div></a>`;
            }).join('') || `<p class="recipe-empty">${ui('No published recipes are available yet.', 'ما في وصفات منشورة حاليًا.')}</p>`;
        } catch (error) {
            feedback.state(recipesHost,{error,retry:loadRecipes});
        }
    }

    window.addEventListener('tabkha:food-log-total', event => {
        foodTotalsLoading=Boolean(event.detail?.loading);
        loggedCalories = event.detail?.calories ?? null;
        loggedMeals = event.detail?.count ?? null;
        updateCalorieProgress();
        const detail = event.detail;
        if (!detail?.date) return;
        selectedDate = detail.date;
        zone = detail.zone || zone;
        if (detail.range.join(':') !== trackerRange.join(':')) {
            trackerRange = detail.range;
            loadDayTrackers();
        } else {
            renderDayTrackers();
        }
    });

    loadTargets().then(renderDayTrackers);
    loadFastingStatus();
    setInterval(paintDashboardFastTimer, 1000);
    loadRecipes();
    window.addEventListener('tabkha:language-changed', () => { loadTargets().then(loadDayTrackers); loadFastingStatus(); loadRecipes(); });
    fasting.watch(() => { loadFastingStatus(); loadDayTrackers(); });
})();
