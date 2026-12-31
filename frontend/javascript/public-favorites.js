(function () {
    'use strict';
    const grid = document.getElementById('favoritesGrid');
    if (!grid) return;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const localeValue = (row, field = 'name') => window.SahteinLang?.value(row, field) ?? '';
    const api = window.SahteinApi;
    const feedback=window.TabkhaFeedback;
    const empty = document.getElementById('favoritesEmpty');
    const count = document.getElementById('favoritesCount');
    const pager = document.getElementById('favoritesPagination');
    let pageNumber = 1, filter='', requestId=0, timer, suggestionLoaded=false;
    const $=id=>document.getElementById(id);
    const words={saved:['saved recipes','وصفات محفوظة'],hint:['Tap the heart to save a recipe','اضغط على القلب لحفظ وصفة'],all:['All favorites','كل المفضلة'],breakfast:['Breakfast','فطور'],lunch:['Lunch','غداء'],dinner:['Dinner','عشاء'],snack:['Snacks','وجبات خفيفة'],dessert:['Desserts','حلويات'],quick:['Quick (under 30m)','سريعة (أقل من ٣٠ دقيقة)'],empty:['No favorites yet.','لا توجد وصفات مفضلة بعد.'],emptyHint:['Save a recipe you love to build your own collection.','احفظ الوصفات التي تحبها لتكوين مجموعتك الخاصة.'],browse:['Browse all recipes','تصفح جميع الوصفات'],generator:['Try recipe generator','جرّب منشئ الوصفات'],discover:['Recipes to discover','وصفات تستحق التجربة'],search:['Search saved recipes…','ابحث في وصفاتك المحفوظة…'],noMatch:['No matching favorites','لا توجد وصفات مطابقة'],tryFilter:['Try another search or filter.','جرّب بحثاً أو تصفية أخرى.'],clear:['Clear filters','مسح التصفية'],favorite:['Favorite','حفظ في المفضلة'],remove:['Remove from favorites','إزالة من المفضلة'],previous:['Previous','السابق'],next:['Next','التالي'],page:['Page','صفحة'],of:['of','من']};
    const t=key=>window.SahteinLang?.uiCopy?.(...words[key])??words[key][window.SahteinLang?.isArabic()?1:0];
    const paintCopy=()=>{document.querySelectorAll('[data-fav-copy]').forEach(n=>{n.dataset.noTranslate='';n.textContent=t(n.dataset.favCopy);});$('favoritesSearch').placeholder=t('search');$('favoritesSearch').setAttribute('aria-label',t('search'));};
    paintCopy();window.addEventListener('tabkha:language-ready',paintCopy);
    
    async function suggestions(){
        if(suggestionLoaded)return;
        const host=$('favoritesSuggestions');suggestionLoaded=true;
        try{
            const data=await api.request('/recipes?per_page=12');
            const recipes=(data.data||[]).filter(r=>r.image).slice(0,3);
            host.innerHTML=recipes.map(r=>`<article class="favorite-suggestion" data-allergy-recipe-id="${Number(r.id)}"><a href="recipe-detail.html?id=${encodeURIComponent(r.id)}"><img src="${esc(imageUrl(r.image))}" alt="" loading="lazy"><strong data-no-translate>${esc(localeValue(r,'title'))}</strong><small data-no-translate>${Number(r.preparation_time||0)+Number(r.cooking_time||0)} ${window.SahteinLang?.isArabic()?'دقيقة':'min'}</small></a><button type="button" class="btn btn-outline" data-save-recipe="${Number(r.id)}"><i class="fa-regular fa-heart" aria-hidden="true"></i> <span data-no-translate>${esc(t('favorite'))}</span></button></article>`).join('');
            if(!recipes.length)host.closest('.favorites-suggestions').hidden=true;
        }catch(error){suggestionLoaded=false;feedback.state(host,{error,retry:suggestions});}
    }


    function imageUrl(value) {
        if (!value) return '';
        if (/^https?:\/\//i.test(value)) return value;
        return `${api.base.replace(/\/api\/?$/, '')}${value.startsWith('/') ? value : `/${value}`}`;
    }

    function draw(payload) {
        const recipes = payload.data || [];
        feedback.ready(grid);
        grid.innerHTML = recipes.map(recipe => {
            const photo = recipe.image ? `<img src="${esc(imageUrl(recipe.image))}" alt="${esc(recipe.title)}" class="card-img" loading="lazy" onerror="this.closest('.card-img-wrap').classList.add('image-missing');this.remove()">` : '';
            const category = localeValue(recipe.category) || (window.SahteinLang?.isArabic()?'وصفة طبخة':'Tabkha recipe');
            const difficulty={easy:['Easy','سهل'],medium:['Medium','متوسط'],hard:['Hard','صعب']}[recipe.difficulty];
            const calories = recipe.nutrition_status === 'unverified' || recipe.calories_per_serving == null
                ? 'Nutrition unverified'
                : `${recipe.nutrition_status === 'estimated' ? '~' : ''}${Math.round(recipe.calories_per_serving)} kcal${recipe.nutrition_status === 'estimated' ? ' estimate' : ''}`;
            const time = Number(recipe.preparation_time || 0) + Number(recipe.cooking_time || 0);
            const title = localeValue(recipe, 'title');
            return `<article class="recipe-card saved-recipe-card" data-allergy-recipe-id="${Number(recipe.id)}"><a href="recipe-detail.html?id=${encodeURIComponent(recipe.id)}"><div class="card-img-wrap ${photo ? '' : 'image-missing'}">${photo}<div class="card-badges"><span class="card-badge"><i class="fa-solid fa-fire"></i> ${esc(calories)}</span></div></div><div class="card-body"><span class="card-tag notranslate">${esc(category)}</span><h3 class="card-title notranslate">${esc(title)}</h3><p class="card-desc notranslate">${esc(localeValue(recipe, 'description'))}</p><div class="card-meta"><span>${time} <bdi>${esc(window.SahteinLang?.t('minutes') || 'minutes')}</bdi></span><span class="notranslate">${esc(recipe.difficulty || '—')}</span></div></div></a><button type="button" class="btn btn-outline remove-favorite" data-recipe-id="${recipe.id}">${esc(t("remove"))}</button></article>`;
        }).join('');
        if(count)count.textContent=new Intl.NumberFormat(window.SahteinLang?.isArabic()?'ar-JO':'en').format(payload.collection_total??payload.total??0);
        const reallyEmpty=(payload.collection_total??payload.total??0)===0;
        empty.hidden=!reallyEmpty;empty.style.display=reallyEmpty?'':'none';
        $('favoritesNoMatch').hidden=reallyEmpty||recipes.length>0;
        grid.hidden=reallyEmpty||!recipes.length;
        if(reallyEmpty)suggestions();
        if(pager){pager.hidden=(payload.last_page||1)<=1;pager.innerHTML=`<button class="btn btn-outline" data-page="${Math.max(1,pageNumber-1)}" ${pageNumber<=1?'disabled':''}>${esc(t('previous'))}</button><span>${esc(t('page'))} ${pageNumber} ${esc(t('of'))} ${payload.last_page||1}</span><button class="btn btn-outline" data-page="${pageNumber+1}" ${pageNumber>=(payload.last_page||1)?'disabled':''}>${esc(t('next'))}</button>`;}
    }

    async function load() {
        const id=++requestId;
        grid.hidden=false;empty.hidden=true;if(pager)pager.hidden=true;$('favoritesNoMatch').hidden=true;
        feedback.skeleton(grid,3,'card');
        try {
            const params=new URLSearchParams({page:String(pageNumber)});
            if(filter)params.set('meal',filter);const search=$('favoritesSearch').value.trim();if(search)params.set('search',search);
            const result=await api.request('/user/favorites?'+params);
            if(id!==requestId)return;
            if(pageNumber>Math.max(1,result.last_page||1)){pageNumber=Math.max(1,result.last_page||1);return load();}
            draw(result);
        } catch(error){if(id===requestId)feedback.state(grid,{error,retry:load});}
    }

    grid.addEventListener('click', async event => {
        const button = event.target.closest('[data-recipe-id]');
        if (!button) return;
        button.disabled = true;
        try {
            await api.request(`/user/favorites/${button.dataset.recipeId}`, { method: 'DELETE' });
            load();
        } catch (error) {
            button.disabled = false;
            window.showToast?.(error.message, true);
        }
    });
    pager?.addEventListener('click', event => {
        const button = event.target.closest('[data-page]');
        if (!button || button.disabled) return;
        pageNumber = Number(button.dataset.page);
        load();
    });

    $('favoritesFilterTabs').addEventListener('click',event=>{const button=event.target.closest('[data-filter]');if(!button)return;filter=button.dataset.filter;pageNumber=1;$('favoritesFilterTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));load();});
    $('favoritesSearch').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{pageNumber=1;load();},260);});
    $('favoritesClear').addEventListener('click',()=>{$('favoritesSearch').value='';$('favoritesFilterTabs').querySelector('[data-filter=""]').click();});
    $('favoritesSuggestions').addEventListener('click',async event=>{const button=event.target.closest('[data-save-recipe]');if(!button)return;button.disabled=true;try{await api.request('/user/favorites/'+button.dataset.saveRecipe,{method:'POST'});button.disabled=false;pageNumber=1;$('favoritesClear').click();}catch(error){button.disabled=false;window.showToast?.(error.message,true);}});
    grid.replaceChildren();
    if (!api.token()) {
        feedback.state(grid,{title:feedback.copy('Sign in to see your saved recipes','سجّل الدخول لعرض وصفاتك المحفوظة','سجّل دخول لتشوف وصفاتك المحفوظة'),action:'login.html?return=favorites.html',label:feedback.copy('Sign in','تسجيل الدخول')});
        return;
    }
    load();
    window.addEventListener('tabkha:language-changed', load);
})();
