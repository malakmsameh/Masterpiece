(() => {
'use strict';
const api=window.SahteinApi,ui=window.TabkhaFeedback;
if(!api||!ui)return;
const selector='[data-allergy-recipe-id]';
let context='',sequence=0,timer,pending=false,cache=new Map(),labels=[],failed=false;
const locale=()=>window.SahteinLang?.getLanguage?.()||document.documentElement.lang||'ar';
const contextKey=()=>[api.token(),locale()].join('|');
const copy=(en,ar,lev=ar)=>ui.copy(en,ar,lev);
const caution=()=>copy('Check ingredient labels and cross-contact; this is not an allergy-free guarantee.','تحقق من ملصقات المكونات والتلامس العرضي؛ لا يُعد ذلك ضماناً لخلو الطعام من مسببات الحساسية.');
const icon=kind=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','15');svg.setAttribute('height','15');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.7');svg.setAttribute('fill','none');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',kind==='contains'?'M12 3 2.7 20h18.6L12 3Zm0 6v4m0 3h.01':kind==='screened'?'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3m-3 9 2 2 4-4':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 5v5m0 3h.01');svg.append(path);return svg;
};
function clear(){document.querySelectorAll('.tabkha-allergy-tag').forEach(node=>node.remove());}
function reset(){sequence++;cache.clear();labels=[];failed=false;pending=false;context=contextKey();clear();}
function render(target){
    const id=Number(target.dataset.allergyRecipeId),entry=cache.get(id);
    const detailed=target.dataset.allergyDetail==='true';
    const host=detailed?target:(target.querySelector('.card-body,.home-recipe-copy')||target);
    let badge=host.querySelector(':scope > .tabkha-allergy-tag');
    if(!entry||(!labels.length&&!failed)){badge?.remove();return;}
    let kind=entry.status;
    const text=kind==='contains'?copy('Contains: ','يحتوي على: ')+entry.matches.join(locale()==='ar'?'، ':', '):
        kind==='screened'?copy('Not listed: ','غير مدرج في المكونات: ')+labels.join(locale()==='ar'?'، ':', '):
        failed?copy('Allergy information unavailable','معلومات الحساسية غير متاحة'):copy('Allergens not reviewed','مسببات الحساسية غير مراجعة');
    const key=JSON.stringify([kind,text,detailed,locale()]);
    if(badge?.dataset.badgeKey===key)return;
    if(!badge){badge=document.createElement('div');badge.className='tabkha-allergy-tag';host.prepend(badge);}
    const warning=kind==='contains'?copy('This recipe lists one of your selected allergens. Avoid it if you are allergic to that ingredient.','تحتوي هذه الوصفة على أحد مسببات الحساسية التي حددتها. تجنبها إذا كنت تعاني من الحساسية تجاه ذلك المكون.'):caution();
    badge.dataset.badgeKey=key;badge.dataset.kind=kind;badge.dataset.noTranslate='';badge.title=warning;
    const label=document.createElement('span');label.textContent=text;
    badge.replaceChildren(icon(kind),label);
    if(detailed){const p=document.createElement('p');p.textContent=warning;badge.append(p);}
}
async function scan(){
    if(context!==contextKey())reset();
    if(!api.token()){clear();return;}
    const targets=[...document.querySelectorAll(selector)];
    if(!targets.length)return;
    targets.forEach(render);
    const ids=[...new Set(targets.map(target=>Number(target.dataset.allergyRecipeId)).filter(id=>Number.isSafeInteger(id)&&id>0&&!cache.has(id)))];
    if(pending||!ids.length)return;
    const current=sequence,active=context;pending=true;
    try{
        const response=await api.request('/user/recipe-allergens?locale='+encodeURIComponent(locale()),{method:'POST',body:{recipe_ids:ids.slice(0,50)},cache:'no-store'});
        if(current!==sequence||active!==contextKey())return;
        labels=response.allergies||[];failed=false;
        for(const id of ids.slice(0,50))cache.set(id,response.recipes?.[id]||{status:'unknown',matches:[]});
    }catch(_){
        if(current!==sequence||active!==contextKey())return;
        failed=true;for(const id of ids.slice(0,50))cache.set(id,{status:'unknown',matches:[]});
    }finally{
        if(current===sequence){pending=false;document.querySelectorAll(selector).forEach(render);if(ids.length>50)schedule();}
    }
}
function schedule(){clearTimeout(timer);timer=setTimeout(scan,45);}
new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-allergy-recipe-id']});
window.addEventListener('tabkha:language-changed',()=>{reset();schedule();});
window.addEventListener('storage',event=>{if(!event.key||event.key==='sahtein_user_token'){reset();schedule();}});
window.addEventListener('pageshow',event=>{if(event.persisted){reset();schedule();}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){reset();schedule();}});
schedule();
})();
