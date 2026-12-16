(function () {
    'use strict';
    const form=document.getElementById('aiGeneratorIngredients');
    if(!form)return;
    const list=document.getElementById('generatorIngredientRows');
    const storageKey='sahtein_ai_ingredient_handoff';
    const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function addRow(item={}){
        const row=document.createElement('div');row.className='ai-generator-row';
        row.innerHTML=`<label>Ingredient<input class="input-field" data-name maxlength="100" required value="${esc(item.name)}"></label><label>Amount<input class="input-field" data-qty maxlength="40" value="${esc(item.qty)}" placeholder="Optional"></label><label>Unit<input class="input-field" data-unit maxlength="30" value="${esc(item.unit||'g')}"></label><button type="button" class="btn btn-outline" data-remove aria-label="Remove ingredient"><i class="fa-solid fa-xmark"></i></button>`;
        row.querySelector('[data-remove]').addEventListener('click',()=>row.remove());list.append(row);
    }
    try{
        const handoff=JSON.parse(localStorage.getItem(storageKey)||'null');
        if(handoff){(handoff.ingredients||[]).forEach(addRow);if(handoff.source_message)document.getElementById('generatorRequest').value=handoff.source_message;localStorage.removeItem(storageKey);}
    }catch(_){localStorage.removeItem(storageKey);}
    if(!list.children.length)addRow();
    document.getElementById('addGeneratorIngredient').addEventListener('click',()=>addRow());
    form.addEventListener('submit',event=>{
        event.preventDefault();
        const ingredients=[...list.querySelectorAll('.ai-generator-row')].map(row=>({name:row.querySelector('[data-name]').value.trim(),qty:row.querySelector('[data-qty]').value.trim(),unit:row.querySelector('[data-unit]').value.trim()})).filter(item=>item.name);
        if(!ingredients.length){document.getElementById('generatorMessage').textContent='Add at least one ingredient to continue.';return;}
        localStorage.setItem('sahtein_ai_recipe_request',JSON.stringify({ingredients,instructions:document.getElementById('generatorRequest').value.trim()}));
        document.getElementById('generatorMessage').textContent='Your editable ingredient request is saved in this browser. AI generation will be connected in the next phase.';
    });
})();
