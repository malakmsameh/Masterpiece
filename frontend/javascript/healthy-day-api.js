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
    const t = label => window.SahteinLang?.t(label) || label;
    const ui = (english, arabic) => window.SahteinLang?.isArabic() ? arabic : english;

    function updateCalorieProgress() {
        const progress = document.getElementById('dailyCalorieProgress');
        const value = document.getElementById('dailyCalorieProgressText');
        if (!progress) return;
        if (loggedCalories === null) {
            progress.hidden = true;
            value.textContent = loggedMeals === 0 ? ui('No meals logged today', 'ما في وجبات مسجّلة اليوم') : ui('Unavailable', 'غير متاح');
            return;
        }
        const format = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar');
        progress.hidden = !calorieTarget;
        progress.max = calorieTarget || 1;
        progress.value = loggedCalories;
        const total = format.format(Math.round(loggedCalories));
        const target = calorieTarget ? ` / ${format.format(calorieTarget)}` : '';
        const count = document.createElement('bdi');
        count.dir = 'ltr';
        count.textContent = total + target;
        value.replaceChildren(count, ' ' + t('kcal'));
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
            document.getElementById('wellnessCalories').textContent = profile.daily_calorie_target || 'Not set';
            document.getElementById('wellnessWater').textContent = profile.daily_water_target || 'Not set';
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
            const { schedule, active_session: session } = await fasting.status();
            if (request !== fastingRequest || token !== api.token()) return;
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

    async function loadWaterStatus() {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
        const waterAmount = document.getElementById('dashboardWaterAmount');
        const isArabic = window.SahteinLang?.isArabic?.() || false;
        try {
            const data = await api.request(`/user/water-logs?from=${today}&to=${today}`);
            const amount = Number(data.daily_totals?.[today] || 0);
            const goal = Math.max(250, dailyWaterTargetMl);
            const glasses = amount / 250;
            if (waterAmount) waterAmount.textContent = isArabic ? (amount >= 1000 ? `${(amount/1000).toFixed(1)} لتر` : `${amount} مل`) : (amount >= 1000 ? `${(amount/1000).toFixed(1)} L` : `${amount} ml`);
            document.getElementById('dashboardWaterGoal').textContent = isArabic ? `الهدف: ${goal.toLocaleString()} مل` : `of ${goal.toLocaleString()} ml`;
            document.getElementById('dashboardWaterGlasses').textContent = isArabic ? `${Number.isInteger(glasses) ? glasses : glasses.toFixed(1)} كوب مسجل` : `${Number.isInteger(glasses) ? glasses : glasses.toFixed(1)} glasses logged`;
            document.getElementById('dashboardWaterBar').style.width = `${Math.min(100, amount / goal * 100)}%`;
        } catch (error) {
            if (waterAmount) waterAmount.textContent = isArabic ? 'غير متاح' : 'Unavailable';
            document.getElementById('dashboardWaterGlasses').textContent = isArabic ? 'تعذر تحميل كمية الماء المسجلة اليوم.' : 'Could not load today’s water total.';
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
                return `<a class="recipe-card" href="recipe-detail.html?id=${encodeURIComponent(recipe.id)}"><div class="card-img-wrap ${image ? '' : 'image-missing'}">${image}<div class="card-badges"><span class="card-badge">${esc(nutrition)}</span></div></div><div class="card-body"><span class="card-tag">${esc(localeValue(recipe.category) || 'Tabkha')}</span><h3 class="card-title">${esc(localeValue(recipe, 'title'))}</h3><p class="card-desc">${esc(localeValue(recipe, 'description'))}</p></div></a>`;
            }).join('') || `<p class="recipe-empty">${ui('No published recipes are available yet.', 'ما في وصفات منشورة حاليًا.')}</p>`;
        } catch (error) {
            recipesHost.textContent = ui('Could not load recipes. Refresh to try again.', 'تعذّر تحميل الوصفات. حدّثي الصفحة وحاولي مرة ثانية.');
        }
    }

    window.addEventListener('tabkha:food-log-total', event => {
        loggedCalories = event.detail?.calories ?? null;
        loggedMeals = event.detail?.count ?? null;
        updateCalorieProgress();
    });

    loadTargets().then(loadWaterStatus);
    loadFastingStatus();
    setInterval(paintDashboardFastTimer, 1000);
    loadRecipes();
    window.addEventListener('tabkha:language-changed', () => { loadTargets().then(loadWaterStatus); loadFastingStatus(); loadRecipes(); });
    fasting.watch(loadFastingStatus);
})();
