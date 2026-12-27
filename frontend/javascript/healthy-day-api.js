(function () {
    'use strict';
    const api = window.SahteinApi;
    const fasting = window.TabkhaFasting;
    const recipesHost = document.getElementById('healthyDayRecipes');
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';
    const foodForm = document.getElementById('foodLogForm');
    let recipeChoices = [];
    const portionQuery = new URLSearchParams(location.search);
    let requestedFoodRecipe = /^\d+$/.test(portionQuery.get('recipe_id') || '') ? portionQuery.get('recipe_id') : null;
    let activeFastStartedAt = null;
    let fastingGoalSeconds = 16 * 3600;
    let fastingRequest = 0;
    let dailyWaterTargetMl = 2000;
    let calorieTarget = null;
    let loggedCalories = null;
    const t = label => window.SahteinLang?.t(label) || label;
    const ui = (english, arabic) => window.SahteinLang?.isArabic() ? arabic : english;
    const localDateTime = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}T${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:00`; };

    function updateCalorieProgress() {
        const progress = document.getElementById('dailyCalorieProgress');
        const value = document.getElementById('dailyCalorieProgressText');
        if (!progress || loggedCalories === null) return;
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
            recipeChoices = response.data || [];
            if (requestedFoodRecipe && !recipeChoices.some(recipe => String(recipe.id) === requestedFoodRecipe)) {
                const {recipe} = await api.request(`/recipes/${requestedFoodRecipe}`).catch(() => ({}));
                if (recipe) recipeChoices.push(recipe);
            }
            const select = document.getElementById('foodRecipe');
            if (select) select.innerHTML = `<option value="">${ui('Choose a published recipe', 'اختاري وصفة')}</option>` + recipeChoices.map(r=>`<option value="${r.id}">${esc(localeValue(r,'title'))}</option>`).join('');
            if (select && requestedFoodRecipe && recipeChoices.some(recipe => String(recipe.id) === requestedFoodRecipe)) {
                select.value = requestedFoodRecipe;
                const servings = Number(portionQuery.get('servings'));
                if (servings >= 0.25 && servings <= 100 && Number.isInteger(servings * 4)) {
                    document.getElementById('foodServings').value = servings;
                }
            }
            requestedFoodRecipe = null;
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
            const select = document.getElementById('foodRecipe');
            if (select) select.replaceChildren(new Option(ui('Recipes unavailable', 'الوصفات غير متاحة'), ''));
        }
    }

    async function loadFoodLogs() {
        const host=document.getElementById('foodLogList'); if(!host)return;
        const date=new Date(); const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
        try {
            const {logs=[]}=await api.request(`/user/food-logs?date=${key}`);
            const totals=logs.reduce((sum,row)=>({calories:sum.calories+Number(row.calories),protein:sum.protein+Number(row.protein),carbohydrates:sum.carbohydrates+Number(row.carbohydrates),fat:sum.fat+Number(row.fat)}),{calories:0,protein:0,carbohydrates:0,fat:0});
            loggedCalories = totals.calories;
            updateCalorieProgress();
            const format = new Intl.NumberFormat(window.SahteinLang?.getLanguage() || 'ar');
            document.getElementById('foodLogTotals').innerHTML = [
                ['calories', 'Calories', 'kcal'], ['protein', 'Protein', 'g'],
                ['carbohydrates', 'Carbohydrates', 'g'], ['fat', 'Fat', 'g']
            ].map(([key,label,unit]) => `<div><dt>${esc(t(label))}</dt><dd><bdi>${format.format(Math.round(totals[key]))}</bdi> ${esc(t(unit))}</dd></div>`).join('');
            host.innerHTML=logs.map(log=>`<div class="flex-between" style="padding:14px 18px;border-bottom:1px solid var(--border-color)"><span>${esc(log.recipe?.title||log.notes||'Meal')} · ${esc(log.meal_type?.name||'Meal')} · ${esc(log.servings)} serving(s) · ${Math.round(log.calories)} kcal</span><div class="flex gap-2"><button class="btn btn-outline" data-edit-food="${log.id}">Edit servings</button><button class="btn btn-outline" data-delete-food="${log.id}">Remove</button></div></div>`).join('')||'<p style="padding:18px">No meals logged today yet.</p>';
        } catch(error) { host.innerHTML=`<p style="padding:18px">${esc(error.message)}</p>`; }
    }

    async function nutritionForPortion(recipe, servings) {
        const {portion} = await api.request(`/recipes/${recipe.id}?portions=${encodeURIComponent(servings)}`);
        const values = portion.nutrition.portion;
        const measured = {calories: values.calories, protein: values.protein, carbohydrates: values.carbs, fat: values.fat};
        if (Object.values(measured).every(Number.isFinite)) return measured;
        const stored = [recipe.calories_per_serving, recipe.protein_per_serving, recipe.carbs_per_serving, recipe.fat_per_serving];
        if (recipe.nutrition_status !== 'unverified' && stored.every(value => value != null && Number.isFinite(Number(value)))) {
            return Object.fromEntries(Object.keys(measured).map((key, i) => [key, Math.round(Number(stored[i]) * servings * 100) / 100]));
        }
        throw new Error(window.SahteinLang?.isArabic()
            ? 'لا تتوفر قيم غذائية كاملة لهذه الوصفة.'
            : 'Complete nutrition values are unavailable for this recipe.');
    }
    foodForm?.addEventListener('submit', async event=>{
        event.preventDefault(); const recipe=recipeChoices.find(r=>String(r.id)===document.getElementById('foodRecipe').value); if(!recipe)return;
        const servings=Number(document.getElementById('foodServings').value);
        try {
            await api.request('/user/food-logs',{method:'POST',body:{recipe_id:recipe.id,meal_type_id:document.getElementById('foodMealType').value||null,consumed_at:localDateTime(),servings,...await nutritionForPortion(recipe, servings)}});
            document.getElementById('foodLogMessage').textContent='Meal added to today’s log.'; await loadFoodLogs();
        } catch(error) { document.getElementById('foodLogMessage').textContent=error.message; }
    });
    document.getElementById('foodLogList')?.addEventListener('click',async event=>{
        const remove=event.target.closest('[data-delete-food]'),edit=event.target.closest('[data-edit-food]'); if(!remove&&!edit)return;
        try {
            const d=new Date(),dateKey=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
            const {logs=[]}=await api.request('/user/food-logs?date='+dateKey);
            const id=remove ? remove.dataset.deleteFood : edit.dataset.editFood;
            const row=logs.find(item=>String(item.id)===id);
            if(remove){if(!await window.confirmDialog('Remove this meal from the log?'))return;await api.request(`/user/food-logs/${remove.dataset.deleteFood}`,{method:'DELETE'});}
            else if(row){const entered=await window.promptDialog('Update the servings logged for this meal.',row.servings,{title:'Edit logged meal',inputLabel:'Servings',inputType:'number',min:'0.25',step:'0.25'});if(entered===null)return;const servings=Number(entered);if(!(servings>0))return;const multiplier=servings/Number(row.servings||1);await api.request(`/user/food-logs/${row.id}`,{method:'PATCH',body:{consumed_at:row.consumed_at,servings,...(row.recipe ? await nutritionForPortion(row.recipe, servings) : {calories:Number(row.calories)*multiplier,protein:Number(row.protein)*multiplier,carbohydrates:Number(row.carbohydrates)*multiplier,fat:Number(row.fat)*multiplier})}});}
            await loadFoodLogs();
        } catch(error){document.getElementById('foodLogMessage').textContent=error.message;}
    });
    api.request('/lookups?groups=meal_types').then(data=>{const select=document.getElementById('foodMealType');if(select)select.innerHTML='<option value="">Choose meal type</option>'+(data.meal_types||[]).map(type=>`<option value="${type.id}">${esc(localeValue(type))}</option>`).join('');}).catch(()=>{});

    loadTargets().then(loadWaterStatus);
    loadFastingStatus();
    setInterval(paintDashboardFastTimer, 1000);
    loadRecipes();
    loadFoodLogs();
    window.addEventListener('tabkha:language-changed', () => { loadTargets().then(loadWaterStatus); loadFastingStatus(); loadRecipes(); loadFoodLogs(); });
    fasting.watch(loadFastingStatus);
})();
