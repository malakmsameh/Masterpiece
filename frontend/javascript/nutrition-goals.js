(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const panel = $('nutritionGoalPreview');
    if (!panel) return;
    const locale = () => window.SahteinLang?.getLanguage() || 'ar';
    const t = (en, ar) => window.SahteinLang?.uiCopy?.(en,ar) ?? (locale()==='ar'?ar:en);
    const number = value => new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(value);
    const goals = {
        '': ['Skip for now', 'تخطّي هسا'], lose: ['Lose weight', 'خسارة وزن'],
        maintain: ['Maintain weight', 'المحافظة على الوزن'], gain: ['Gain weight', 'زيادة وزن'],
        bulk: ['Build muscle', 'بناء عضل'], balanced: ['Eat balanced meals', 'أكل متوازن'],
    };
    const labels = {
        preferencesTitle: ['My nutrition goal', 'هدفي الغذائي'],
        profileGoalLabel: ['Nutrition goal (optional)', 'الهدف الغذائي (اختياري)'],
        savePrefsBtn: ['Save preferences', 'احفظي التفضيلات'],
        estimateTitle: ['Optional nutrition calculator', 'حاسبة التغذية الاختيارية'],
        estimateHint: ['Uses the height, weight and activity above. Maintenance is an estimate.', 'بتستخدم الطول والوزن والنشاط من الحقول فوق. قيمة المحافظة تقديرية.'],
        estimateAgeLabel: ['Age (years)', 'العمر بالسنوات'],
        estimateSexLabel: ['Sex used by the equation', 'الجنس المستخدم في المعادلة'],
        estimateChoose: ['Choose an option', 'اختاري خيار'],
        estimateFemale: ['Female', 'أنثى'],
        estimateMale: ['Male', 'ذكر'],
        estimateConfirmLabel: ['I am 20–78, am not pregnant or breastfeeding, and do not need a clinician-guided nutrition plan.',
            'عمري بين ٢٠ و٧٨ سنة، ولا ينطبق عليّ الحمل أو الرضاعة، ولا أحتاج لخطة تغذية بإشراف مختص.'],
        estimateNutrition: ['Calculate estimates', 'احسبي التقديرات'],
        useMaintenanceEstimate: ['Use maintenance estimate', 'استخدمي تقدير المحافظة'],
    };
    const categories = {
        underweight: ['Below the reference range', 'أقل من المجال المرجعي'],
        healthy_weight: ['Within the reference range', 'ضمن المجال المرجعي'],
        overweight: ['Above the reference range', 'أعلى من المجال المرجعي'],
        obesity: ['Obesity range', 'ضمن نطاق السمنة'],
    };
    panel.dataset.noTranslate = '';
    panel.innerHTML = `
        <summary id="estimateTitle"></summary>
        <p id="estimateHint" class="text-muted"></p>
        <div class="nutrition-estimate-fields">
            <label><span id="estimateAgeLabel"></span><input class="input-field" type="number" id="estimateAge" min="20" max="78" step="1"></label>
            <label><span id="estimateSexLabel"></span><select class="input-field" id="estimateSex"><option value="" id="estimateChoose"></option><option value="female" id="estimateFemale"></option><option value="male" id="estimateMale"></option></select></label>
        </div>
        <label class="nutrition-confirm"><input type="checkbox" id="estimateConfirm"><span id="estimateConfirmLabel"></span></label>
        <button type="button" class="btn btn-outline" id="estimateNutrition"></button>
        <p role="status" id="estimateResult"></p>
        <dl id="estimateMetrics" class="nutrition-result-grid" hidden></dl>
        <button type="button" class="btn btn-outline" id="useMaintenanceEstimate" hidden></button>
        <ul id="goalRecipes" class="nutrition-recommendations"></ul>`;
    let response = null;
    let requestNumber = 0;
    let status = null;
    const el = (tag, value = '') => {
        const node = document.createElement(tag);
        node.textContent = value;
        return node;
    };
    function showStatus(en, ar) {
        status = [en, ar];
        $('estimateResult').textContent = t(...status);
    }
    function paint() {
        const metrics = $('estimateMetrics');
        const recipes = $('goalRecipes');
        metrics.replaceChildren();
        recipes.replaceChildren();
        if(response?.allergen_screened){
            const caution=document.createElement('li');caution.className='weekly-secondary';
            caution.textContent=window.TabkhaFeedback.copy('Reviewed ingredient lists were filtered; check labels and cross-contact before eating.','تم تصفية قوائم المكونات المراجعة؛ تحقق من الملصقات والتلامس العرضي قبل الأكل.');
            recipes.append(caution);
        }
        metrics.hidden = !response;
        $('useMaintenanceEstimate').hidden = !response || response.estimate.tdee < 800 || response.estimate.tdee > 6000;
        if (!response) return;
        const { bmi, bmr, tdee, bmi_category: category } = response.estimate;
        for (const [name, value, detail] of [
            [t('BMI', 'مؤشر كتلة الجسم'), number(bmi), categories[category] ? t(...categories[category]) : ''],
            [t('Resting energy', 'طاقة الراحة'), number(bmr), t('kcal/day', 'سعرة يوميًا')],
            [t('Estimated maintenance', 'تقدير سعرات المحافظة'), number(tdee), t('kcal/day', 'سعرة يوميًا')],
        ]) {
            const tile = el('div');
            const amount = el('dd', value);
            amount.append(el('small', detail));
            tile.append(el('dt', name), amount);
            metrics.append(tile);
        }
        for (const item of response.recipes) {
            const card = el('li');
            card.append(el('strong', item.title), el('p', t(
                `${number(item.servings)} servings · ≈ ${number(item.nutrition.calories)} kcal`,
                `${number(item.servings)} حصة · حوالي ${number(item.nutrition.calories)} سعرة`
            )));
            const actions = el('div');
            const query = new URLSearchParams({recipe_id: item.id, servings: item.servings});
            for (const [url, label] of [
                ['meal-planner.html', t('Add to plan', 'أضيفي للخطة')],
                ['healthy-day.html', t('Log meal', 'سجّلي الوجبة')],
            ]) {
                const link = el('a', label);
                link.href = `${url}?${query}`;
                link.className = 'btn btn-outline btn-sm';
                actions.append(link);
            }
            card.append(actions);
            recipes.append(card);
        }
    }
    function localize() {
        for (const [id, pair] of Object.entries(labels)) $(id).textContent = t(...pair);
        for (const option of $('prefDiet').options) option.textContent = t(...goals[option.value]);
        const view = $('prefDietView');
        view.dataset.noTranslate = '';
        view.textContent = view.dataset.goal && goals[view.dataset.goal] ? t(...goals[view.dataset.goal]) : t('Not set', 'غير محدد');
        if (status) $('estimateResult').textContent = t(...status);
        paint();
    }
    panel.addEventListener('toggle', () => {
        const input = $('estimateAge');
        const birth = new Date(`${String(window.SahteinApi.user()?.date_of_birth || '').slice(0, 10)}T00:00:00`);
        if (!panel.open || input.value || Number.isNaN(birth.getTime())) return;
        const now = new Date();
        const beforeBirthday = now.getMonth() < birth.getMonth() || (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
        input.value = now.getFullYear() - birth.getFullYear() - Number(beforeBirthday);
    });
    function invalidate() {
        requestNumber++;
        response = null;
        status = null;
        $('estimateResult').textContent = '';
        $('estimateNutrition').disabled = false;
        paint();
    }
    const inputs = ['estimateAge', 'estimateSex', 'estimateConfirm', 'prefMeasurement', 'prefServings', 'prefCuisine', 'prefDiet', 'prefCalories'];
    for (const id of inputs) $(id).addEventListener('input', invalidate);
    $('useMaintenanceEstimate').addEventListener('click', () => {
        if (!response) return;
        $('prefCalories').value = response.estimate.tdee;
        showStatus('Target filled in. Save preferences to apply it, or calculate again for recommendations.', 'انعبّى حقل الهدف. احفظي التفضيلات لتطبيقه أو احسبي مرة ثانية لعرض الاقتراحات.');
        $('useMaintenanceEstimate').hidden = true;
    });
    $('estimateNutrition').addEventListener('click', async () => {
        invalidate();
        const age = $('estimateAge').valueAsNumber;
        const height = $('prefMeasurement').valueAsNumber;
        const weight = $('prefServings').valueAsNumber;
        const target = $('prefCalories').value ? $('prefCalories').valueAsNumber : null;
        for (const [valid, id, error] of [
            [Number.isInteger(age) && age >= 20 && age <= 78, 'estimateAge', ['Enter an age between 20 and 78.', 'أدخلي عمر بين ٢٠ و٧٨ سنة.']],
            [height >= 120 && height <= 230, 'prefMeasurement', ['Enter a height between 120 and 230 cm.', 'أدخلي طول بين ١٢٠ و٢٣٠ سم.']],
            [weight >= 35 && weight <= 250, 'prefServings', ['Enter a weight between 35 and 250 kg.', 'أدخلي وزن بين ٣٥ و٢٥٠ كغ.']],
            [Boolean($('prefCuisine').value), 'prefCuisine', ['Choose an activity level.', 'اختاري مستوى النشاط.']],
            [Boolean($('estimateSex').value), 'estimateSex', ['Choose the input for the equation.', 'اختاري قيمة الجنس المستخدمة في المعادلة.']],
            [$('estimateConfirm').checked, 'estimateConfirm', ['Confirm eligibility to continue.', 'أكّدي الأهلية قبل الحساب.']],
            [target === null || (Number.isInteger(target) && target >= 800 && target <= 6000), 'prefCalories', ['Enter a whole calorie target between 800 and 6,000.', 'أدخلي هدف سعرات بين ٨٠٠ و٦٠٠٠ بدون كسور.']],
        ]) {
            if (valid) continue;
            showStatus(...error);
            $(id).focus();
            return;
        }
        const request = ++requestNumber;
        $('estimateNutrition').disabled = true;
        showStatus('Calculating…', 'جارٍ الحساب…');
        try {
            const result = await window.SahteinApi.request(`/user/nutrition-goals/preview?locale=${locale()}`, { method: 'POST', body: {
                age, height, weight, target, sex: $('estimateSex').value, adult_confirmation: 'yes',
                activity: $('prefCuisine').value, goal: $('prefDiet').value || 'balanced',
            }});
            if (request !== requestNumber) return;
            response = result;
            showStatus(...(target === null
                ? ['Enter a daily target to see recipe suggestions.', 'أدخلي هدف سعرات يومي لعرض اقتراحات الوصفات.']
                : result.recipes.length ? ['Suggested portions for your goal', 'حصص مقترحة لهدفك']
                    : ['No measured recipes match your target and saved preferences.', 'ما في وصفات محسوبة بتطابق هدفك وتفضيلاتك المحفوظة.']));
            paint();
        } catch (error) {
            if (request !== requestNumber) return;
            if (error.status === 422) showStatus('The calculator could not use these inputs. Check age, eligibility and measurements.', 'تعذّر الحساب لهالمدخلات. راجعي العمر والأهلية والقياسات.');
            else if (error.status === 401) showStatus('Sign in again to use the calculator.', 'سجّلي الدخول مرة ثانية لاستخدام الحاسبة.');
            else showStatus('Could not reach the nutrition service. Try again.', 'تعذّر الاتصال بخدمة التغذية. حاولي مرة ثانية.');
        } finally {
            if (request === requestNumber) $('estimateNutrition').disabled = false;
        }
    });
    localize();
    window.addEventListener('tabkha:language-changed', () => {
        invalidate();
        localize();
    });
})();
