(function () {
    'use strict';
    const panel = document.getElementById('nutritionGoalPreview');
    if (!panel) return;
    const $ = id => document.getElementById(id);
    const lang = () => window.SahteinLang?.getLanguage() || 'ar';
    const copy = (en, ar) => lang() === 'ar' ? ar : en;

    panel.addEventListener('toggle', () => {
        const input = $('estimateAge');
        const dateOfBirth = window.SahteinApi.user()?.date_of_birth;
        if (!panel.open || !input || input.value || !dateOfBirth) return;
        const birth = new Date(`${String(dateOfBirth).slice(0, 10)}T00:00:00`);
        const today = new Date();
        if (Number.isNaN(birth.getTime())) return;
        const hadBirthday = today.getMonth() > birth.getMonth() ||
            (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
        input.value = today.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1);
    });

    function render() {
        const age = $('estimateAge')?.value ?? '';
        panel.innerHTML = `
            <summary>${copy('Optional nutrition estimates', 'تقديرات التغذية الاختيارية')}</summary>
            <p>${copy('Use your height, weight and activity above. The estimate is for maintenance, regardless of the goal selected.',
                'استخدم الطول والوزن والنشاط أعلاه. التقدير للمحافظة على الوزن بغض النظر عن الهدف المحدد.')}</p>
            <label for="estimateAge">${copy('Age (years)', 'العمر بالسنوات')}</label>
            <input class="input-field" type="number" id="estimateAge" min="20" max="78">
            <label for="estimateSex">${copy('Sex used by the equation', 'الجنس المستخدم في المعادلة')}</label>
            <select class="input-field" id="estimateSex">
                <option value="">${copy('Choose an option', 'اختر خياراً')}</option>
                <option value="female">${copy('Female', 'أنثى')}</option>
                <option value="male">${copy('Male', 'ذكر')}</option>
            </select>
            <label><input type="checkbox" id="estimateConfirm">
                ${copy('I am 20–78, am not pregnant or breastfeeding, and do not need a clinician-guided nutrition plan.',
                    'عمري بين ٢٠ و٧٨ سنة، ولا ينطبق عليّ الحمل أو الرضاعة، ولا أحتاج إلى خطة تغذية بإشراف مختص.')}</label>
            <button type="button" class="btn btn-outline" id="estimateNutrition">${copy('Calculate estimates', 'احسب التقديرات')}</button>
            <p role="status" id="estimateResult"></p>
            <button type="button" class="btn btn-outline" id="useMaintenanceEstimate" hidden>
                ${copy('Use maintenance estimate as my target', 'استخدم تقدير المحافظة كهدف يومي')}</button>
            <ul id="goalRecipes"></ul>`;
        $('estimateAge').value = age;
        $('prefDiet').querySelector('[value=maintain]').textContent = copy('Maintain weight / Stay healthy', 'المحافظة على الوزن / الأكل الصحي');
        panel.classList.add('notranslate');
        $('estimateNutrition').addEventListener('click', calculate);
    }

    async function calculate() {
        const button = $('estimateNutrition');
        const result = $('estimateResult');
        const useEstimate = $('useMaintenanceEstimate');
        const recipes = $('goalRecipes');
        button.disabled = true;
        useEstimate.hidden = true;
        recipes.replaceChildren();
        result.textContent = copy('Calculating…', 'جارٍ الحساب…');
        try {
            const response = await window.SahteinApi.request(`/user/nutrition-goals/preview?locale=${lang()}`, {
                method: 'POST',
                body: {
                    age: Number($('estimateAge').value), sex: $('estimateSex').value,
                    adult_confirmation: $('estimateConfirm').checked ? 'yes' : 'no',
                    height: Number($('prefMeasurement').value), weight: Number($('prefServings').value),
                    activity: $('prefCuisine').value, goal: $('prefDiet').value,
                    target: $('prefCalories').value ? Number($('prefCalories').value) : null,
                },
            });
            const {bmi, bmr, tdee} = response.estimate;
            result.textContent = copy(
                `Estimated BMI: ${bmi} · Resting energy (BMR): ${bmr} kcal/day · Maintenance (TDEE): ${tdee} kcal/day. Actual needs vary.`,
                `مؤشر كتلة الجسم التقديري: ${bmi} · طاقة الراحة: ${bmr} سعرة/يوم · المحافظة على الوزن: ${tdee} سعرة/يوم. تختلف الاحتياجات الفعلية.`);
            useEstimate.hidden = tdee < 800 || tdee > 6000;
            useEstimate.onclick = () => {
                $('prefCalories').value = tdee;
                result.textContent += copy(' Target filled in. Save preferences to apply it.', ' أُدخل الهدف. احفظ التفضيلات لتطبيقه.');
                useEstimate.hidden = true;
            };
            for (const item of response.recipes) {
                const li = document.createElement('li');
                const {calories, protein, carbs, fat} = item.nutrition;
                li.append(document.createTextNode(copy(
                    `${item.title} · ${item.servings} servings · ~${calories} kcal · P ${protein} g · C ${carbs} g · F ${fat} g. `,
                    `${item.title} · ${item.servings} حصة · نحو ${calories} سعرة · بروتين ${protein} غ · كربوهيدرات ${carbs} غ · دهون ${fat} غ. `)));
                const query = new URLSearchParams({recipe_id: item.id, servings: item.servings});
                for (const [url, label] of [
                    ['meal-planner.html', copy('Plan meal', 'خطّط للوجبة')],
                    ['healthy-day.html', copy('Log meal', 'سجّل الوجبة')],
                ]) {
                    const link = document.createElement('a');
                    link.href = `${url}?${query}`;
                    link.className = 'btn btn-outline btn-sm';
                    link.textContent = label;
                    li.append(link, document.createTextNode(' '));
                }
                recipes.append(li);
            }
            if (!response.recipes.length) result.textContent += copy(
                ' No measured recipes matched your target and saved preferences.',
                ' لا توجد وصفات محسوبة تطابق هدفك وتفضيلاتك المحفوظة.');
        } catch {
            result.textContent = copy(
                'Check the adult confirmation, age (20–78), height (120–230 cm), weight (35–250 kg), sex and optional calorie target.',
                'تحقّق من تأكيد الأهلية والعمر (٢٠–٧٨) والطول (١٢٠–٢٣٠ سم) والوزن (٣٥–٢٥٠ كغ) والجنس والهدف الاختياري.');
        } finally {
            button.disabled = false;
        }
    }

    render();
    window.addEventListener('tabkha:language-changed', render);
})();
