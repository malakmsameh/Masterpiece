(() => {
    'use strict';
    const copy={"back":["Back to recipe","\u0631\u062c\u0648\u0639 \u0644\u0644\u0648\u0635\u0641\u0629"],"backBrowse":["Browse recipes","\u062a\u0635\u0641\u0651\u062d\u064a \u0627\u0644\u0648\u0635\u0641\u0627\u062a"],"mode":["Cooking mode","\u0648\u0636\u0639 \u0627\u0644\u0637\u0628\u062e"],"loading":["Getting the recipe ready\u2026","\u0639\u0645 \u0646\u062c\u0647\u0651\u0632 \u0627\u0644\u0648\u0635\u0641\u0629\u2026"],"retry":["Try again","\u062d\u0627\u0648\u0644\u064a \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629"],"missing":["This recipe is unavailable in this language.","\u0627\u0644\u0648\u0635\u0641\u0629 \u0645\u0634 \u0645\u062a\u0627\u062d\u0629 \u0628\u0647\u0627\u0644\u0644\u063a\u0629."],"failed":["Could not load this recipe. Try again.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u062d\u0645\u0651\u0644 \u0627\u0644\u0648\u0635\u0641\u0629. \u062c\u0631\u0651\u0628\u064a \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629."],"noSteps":["This recipe does not have published cooking steps yet.","\u0644\u0633\u0651\u0647 \u0645\u0627 \u0641\u064a \u062e\u0637\u0648\u0627\u062a \u0637\u0628\u062e \u0645\u0646\u0634\u0648\u0631\u0629 \u0644\u0647\u0627\u064a \u0627\u0644\u0648\u0635\u0641\u0629."],"step":["Step","\u062e\u0637\u0648\u0629"],"of":["of","\u0645\u0646"],"progress":["remaining","\u0645\u062a\u0628\u0642\u064a\u0629"],"skipTo":["Jump to step","\u0631\u0648\u062d\u064a \u0644\u062e\u0637\u0648\u0629"],"prev":["Previous","\u0627\u0644\u0633\u0627\u0628\u0642"],"next":["Next step","\u0627\u0644\u062e\u0637\u0648\u0629 \u0627\u0644\u062a\u0627\u0644\u064a\u0629"],"finish":["Finish cooking","\u062e\u0644\u0635\u062a \u0627\u0644\u0637\u0628\u062e"],"finished":["Recipe complete","\u062e\u0644\u0635\u062a \u0627\u0644\u0648\u0635\u0641\u0629"],"enjoy":["Enjoy your meal!","\u0635\u062d\u062a\u064a\u0646 \u0648\u0639\u0627\u0641\u064a\u0629!"],"review":["Back to the last step","\u0627\u0631\u062c\u0639\u064a \u0644\u0622\u062e\u0631 \u062e\u0637\u0648\u0629"],"restart":["Start over","\u0627\u0628\u062f\u0626\u064a \u0645\u0646 \u062c\u062f\u064a\u062f"],"timer":["Step timer","\u0645\u0624\u0642\u0651\u062a \u0627\u0644\u062e\u0637\u0648\u0629"],"timerNote":["Keep this page open for timer alerts.","\u062e\u0644\u064a \u0627\u0644\u0635\u0641\u062d\u0629 \u0645\u0641\u062a\u0648\u062d\u0629 \u0639\u0634\u0627\u0646 \u064a\u0648\u0635\u0644\u0643 \u0627\u0644\u062a\u0646\u0628\u064a\u0647."],"minutes":["Minutes","\u062f\u0642\u0627\u0626\u0642"],"seconds":["Seconds","\u062b\u0648\u0627\u0646\u064a"],"start":["Start timer","\u0627\u0628\u062f\u0626\u064a \u0627\u0644\u0645\u0624\u0642\u0651\u062a"],"pause":["Pause","\u0648\u0642\u0651\u0641\u064a \u0645\u0624\u0642\u062a\u064b\u0627"],"resume":["Resume","\u0643\u0645\u0651\u0644\u064a \u0627\u0644\u0639\u062f\u0651"],"reset":["Reset","\u0635\u0641\u0651\u0631\u064a"],"paused":["Paused","\u0645\u062a\u0648\u0642\u0651\u0641 \u0645\u0624\u0642\u062a\u064b\u0627"],"running":["Timer running","\u0627\u0644\u0639\u062f\u0651 \u0634\u063a\u0651\u0627\u0644"],"done":["Time\u2019s up","\u062e\u0644\u0635 \u0627\u0644\u0648\u0642\u062a"],"badTime":["Set a time between 1 second and 3 hours.","\u062d\u062f\u062f\u064a \u0648\u0642\u062a \u0645\u0646 \u062b\u0627\u0646\u064a\u0629 \u0644\u062b\u0644\u0627\u062b \u0633\u0627\u0639\u0627\u062a."],"timeUp":["Timer finished for step","\u062e\u0644\u0635 \u0645\u0624\u0642\u0651\u062a \u0627\u0644\u062e\u0637\u0648\u0629"],"ingredients":["Ingredients","\u0627\u0644\u0645\u0642\u0627\u062f\u064a\u0631"],"servings":["Servings","\u0639\u062f\u062f \u0627\u0644\u062d\u0635\u0635"],"update":["Update","\u062d\u062f\u0651\u062b\u064a"],"noScale":["No original serving count was provided for this recipe.","\u0627\u0644\u0648\u0635\u0641\u0629 \u0627\u0644\u0623\u0635\u0644\u064a\u0629 \u0645\u0627 \u0641\u064a\u0647\u0627 \u0639\u062f\u062f \u062d\u0635\u0635."],"scaleNote":["Only the ingredient list scales. Times, temperatures and quantities written in the steps stay as published.","\u0627\u0644\u062a\u0639\u062f\u064a\u0644 \u0644\u0644\u0645\u0642\u0627\u062f\u064a\u0631 \u0628\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0628\u0633. \u0627\u0644\u0648\u0642\u062a \u0648\u0627\u0644\u062d\u0631\u0627\u0631\u0629 \u0648\u0627\u0644\u0643\u0645\u064a\u0627\u062a \u0627\u0644\u0645\u0643\u062a\u0648\u0628\u0629 \u0628\u0627\u0644\u062e\u0637\u0648\u0627\u062a \u0628\u062a\u0636\u0644\u0651 \u0632\u064a \u0627\u0644\u0648\u0635\u0641\u0629 \u0627\u0644\u0623\u0635\u0644\u064a\u0629."],"unknown":["See recipe","\u0631\u0627\u062c\u0639\u064a \u0627\u0644\u0648\u0635\u0641\u0629"],"ingredient":["Ingredient","\u0645\u0643\u0648\u0651\u0646"],"amountUnknown":["Amount not listed","\u0627\u0644\u0643\u0645\u064a\u0629 \u0645\u0634 \u0645\u062d\u062f\u0651\u062f\u0629"],"noIngredients":["No ingredient list is available.","\u0645\u0627 \u0641\u064a \u0642\u0627\u0626\u0645\u0629 \u0645\u0642\u0627\u062f\u064a\u0631 \u0645\u0646\u0634\u0648\u0631\u0629."],"portionError":["Could not update servings. The previous amounts are still shown.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u063a\u064a\u0651\u0631 \u0627\u0644\u062d\u0635\u0635. \u0627\u0644\u0645\u0642\u0627\u062f\u064a\u0631 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0644\u0633\u0647 \u0645\u0628\u064a\u0646\u0629."],"portionDone":["Ingredient amounts updated.","\u062a\u062d\u062f\u0651\u062b\u062a \u0627\u0644\u0645\u0642\u0627\u062f\u064a\u0631."],"updating":["Updating\u2026","\u0639\u0645 \u0646\u062d\u062f\u0651\u062b\u2026"],"wake":["Prevent screen from turning off","\u0645\u0646\u0639 \u0627\u0646\u0637\u0641\u0627\u0621 \u0627\u0644\u0634\u0627\u0634\u0629"],"wakeOn":["On while this page is visible.","\u0645\u0641\u0639\u0651\u0644 \u0637\u0627\u0644\u0645\u0627 \u0635\u0641\u062d\u0629 \u0627\u0644\u0637\u0628\u062e \u0642\u062f\u0651\u0627\u0645\u0643."],"wakeFailed":["This device couldn\u2019t turn this setting on.","\u0627\u0644\u062c\u0647\u0627\u0632 \u0645\u0627 \u0642\u062f\u0631 \u064a\u0641\u0639\u0651\u0644 \u0647\u0627\u0644\u062e\u064a\u0627\u0631."],"nav":["Cooking steps","\u062e\u0637\u0648\u0627\u062a \u0627\u0644\u0637\u0628\u062e"],"wakeHelp":["Keeps the screen on while you read the cooking steps.","\u0628\u062a\u0636\u0644 \u0627\u0644\u0634\u0627\u0634\u0629 \u0645\u0636\u0648\u0651\u064a\u0629 \u0648\u0625\u0646\u062a\u0650 \u0628\u062a\u0642\u0631\u0626\u064a \u062e\u0637\u0648\u0627\u062a \u0627\u0644\u0637\u0628\u062e."],"wakePending":["Getting the screen ready\u2026","\u0639\u0645 \u0646\u0641\u0639\u0651\u0644 \u0627\u0644\u062e\u064a\u0627\u0631\u2026"],"wakePaused":["Temporarily inactive.","\u0645\u062a\u0648\u0642\u0651\u0641 \u0645\u0624\u0642\u062a\u064b\u0627."],"restartTitle":["Start the recipe over?","\u062a\u0628\u062f\u0626\u064a \u0627\u0644\u0648\u0635\u0641\u0629 \u0645\u0646 \u062c\u062f\u064a\u062f\u061f"],"restartDescription":["You\u2019ll go back to the first step and clear this recipe\u2019s timers and ingredient checks. The serving count won\u2019t change.","\u0628\u062a\u0631\u062c\u0639\u064a \u0644\u0623\u0648\u0644 \u062e\u0637\u0648\u0629\u060c \u0648\u0628\u062a\u0646\u0645\u0633\u062d \u0627\u0644\u0645\u0624\u0642\u0651\u062a\u0627\u062a \u0648\u0639\u0644\u0627\u0645\u0627\u062a \u0627\u0644\u0645\u0642\u0627\u062f\u064a\u0631. \u0639\u062f\u062f \u0627\u0644\u062d\u0635\u0635 \u0645\u0627 \u0628\u064a\u062a\u063a\u064a\u0651\u0631."],"cancelRestart":["Cancel","\u0625\u0644\u063a\u0627\u0621"],"confirmRestart":["Start over","\u0627\u0628\u062f\u0626\u064a \u0645\u0646 \u062c\u062f\u064a\u062f"],"rateRecipe":["Rate the recipe","\u0642\u064a\u0651\u0645\u064a \u0627\u0644\u0648\u0635\u0641\u0629"]};
    const $=id=>document.getElementById(id);
    const lang=window.SahteinLang;
    const locale=()=>lang?.getLanguage?.()==='en'?'en':'ar';
    const t=key=>copy[key]?(window.SahteinLang?.uiCopy?.(...copy[key])??copy[key][locale()==='ar'?1:0]):'';
    const num=(n,max=0)=>new Intl.NumberFormat(locale(),{maximumFractionDigits:max}).format(n);
    const query=new URLSearchParams(location.search);
    const id=query.get('id') || '';
    const validId=/^[1-9]\d{0,14}$/.test(id);
    const base=(window.SAHTEIN_API_URL || '/api').replace(/\/$/,'');
    const validPortions=n=>Number.isFinite(n)&&n>=.25&&n<=100&&Number.isInteger(n*4);
    const initial=query.has('portions')?Number(query.get('portions')):null;
    const loadLabel=$('cookLoad'), layout=$('cookLayout'), pantry=$('cookPantry');
    const timerForm=$('cookTimerForm'), timerControls=$('cookTimerControls'), portionForm=$('cookPortionForm');
    const STEP_LIMIT=10800, SESSION_AGE=24*60*60*1000;
    let recipe, state, lastLocale, controller, revision, cookSound, wake=null, stayAwake=false, wakePending=false, wakeError=false, toastTimeout;
    let loadState='loading', timerError='';
    const option=(value,text)=>new Option(text,String(value));
    function labelStatic(){
        document.querySelectorAll('[data-cook]').forEach(el=>el.textContent=t(el.dataset.cook));
        document.documentElement.lang=locale();
        document.documentElement.dir=locale()==='ar'?'rtl':'ltr';
        $('cookLanguage').textContent=locale()==='ar'?'English':'العربية';
        $('cookBack').querySelector('[data-cook]').textContent=t(validId?'back':'backBrowse');
        $('cookNavigation').setAttribute('aria-label',t('nav'));
        loadLabel.textContent=t(loadState);
        syncWake();
    }
    function storageKey(){return 'tabkha.cook.v1.'+id+'.'+recipe.locale;}
    function fresh(){return {step:0,finished:false,checked:[],timers:{}};}
    function readState(){
        try{
            const old=JSON.parse(sessionStorage.getItem(storageKey()) || 'null');
            if(!old || old.revision!==recipe.revision || Date.now()-old.at>SESSION_AGE)return fresh();
            const safe=fresh();
            safe.step=Number.isInteger(old.step)?Math.max(0,Math.min(recipe.steps.length-1,old.step)):0;
            safe.finished=old.finished===true && safe.step===recipe.steps.length-1;
            safe.checked=recipe.ingredients.map(row=>row.id).filter(key=>Array.isArray(old.checked)&&old.checked.includes(key));
            for(const [key,clock] of Object.entries(old.timers||{})){
                const index=Number(key);
                if(!Number.isInteger(index)||index<0||index>=recipe.steps.length || !clock
                   || !['running','paused','done'].includes(clock.status)
                   || !Number.isInteger(clock.seconds)||clock.seconds<0||clock.seconds>STEP_LIMIT
                   || (clock.status==='running'&&(!Number.isFinite(clock.end)||clock.end>Date.now()+STEP_LIMIT*1000)))continue;
                safe.timers[index]={status:clock.status,end:clock.end,seconds:clock.seconds};
            }
            return safe;
        }catch{return fresh();}
    }
    function save(){
        try{sessionStorage.setItem(storageKey(),JSON.stringify({...state,at:Date.now(),revision:recipe.revision}));}catch{}
    }
    async function fetchRecipe(portions,signal){
        const params=new URLSearchParams({locale:locale()});
        if(validPortions(portions))params.set('portions',portions);
        const res=await fetch(base+'/recipes/'+encodeURIComponent(id)+'/cook?'+params,{headers:{Accept:'application/json'},cache:'no-store',signal});
        if(!res.ok){const err=new Error();err.status=res.status;throw err;}
        return res.json();
    }
    async function load(portions=initial){
        controller?.abort();
        controller=new AbortController();
        const request=controller;
        lastLocale=locale();
        if(recipe)save();
        recipe=null;state=null;layout.hidden=true;loadLabel.hidden=false;$('cookRetry').hidden=true;
        loadState=validId?'loading':'missing';
        labelStatic();
        $('cookTitle').textContent=t('mode');
        if(!validId)return;
        try{
            const data=await fetchRecipe(portions,request.signal);
            if(request!==controller)return;
            if(!data.steps?.length){loadState='noSteps';loadLabel.textContent=t(loadState);return;}
            recipe=data;state=readState();revision=data.revision;
            $('cookTitle').textContent=recipe.title;
            $('cookPortionStatus').textContent='';
            document.title=recipe.title+' | '+t('mode');
            renderIngredients();renderStep();
            loadLabel.hidden=true;layout.hidden=false;syncWake();
            tick();
        }catch(error){
            if(request!==controller || error.name==='AbortError')return;
            loadState=error.status===404?'missing':'failed';
            loadLabel.textContent=t(loadState);
            $('cookRetry').hidden=error.status===404;
        }
    }
    function renderIngredients(){
        const input=$('cookPortions');
        portionForm.hidden=recipe.base_servings==null;
        input.value=recipe.servings ?? '';
        $('cookScaleNote').textContent=t(recipe.base_servings==null?'noScale':'scaleNote');
        const list=$('cookIngredients');
        list.replaceChildren();
        if(!recipe.ingredients.length){
            const row=document.createElement('li');
            row.className='cook-secondary';row.textContent=t('noIngredients');list.append(row);return;
        }
        for(const item of recipe.ingredients){
            const entry=document.createElement('li'), label=document.createElement('label'), check=document.createElement('input');
            check.type='checkbox';check.checked=state.checked.includes(item.id);
            const words=document.createElement('span'), name=document.createElement('strong'), detail=document.createElement('small');
            name.textContent=item.name || t('ingredient');
            detail.className='cook-secondary';
            const quantity=item.quantity==null ? t('amountUnknown') : num(item.quantity,4)+' '+(item.unit||'');
            detail.textContent=[quantity,item.notes].filter(Boolean).join(' · ');
            words.append(name,detail);label.append(check,words);entry.append(label);list.append(entry);
            check.addEventListener('change',()=>{
                state.checked=state.checked.filter(id=>id!==item.id);
                if(check.checked) state.checked.push(item.id);
                save();
            });
        }
    }
    portionForm.addEventListener('submit',async event=>{
        event.preventDefault();
        const amount=Number($('cookPortions').value), apply=$('cookPortionApply'), status=$('cookPortionStatus');
        if(!recipe||!validPortions(amount)||!portionForm.reportValidity()||apply.disabled)return;
        const request=controller; const activeRecipe=recipe;
        const observed=document.activeElement;
        apply.disabled=true;status.textContent=t('updating');
        try{
            const data=await fetchRecipe(amount,request.signal);
            if(request!==controller || activeRecipe!==recipe)return;
            if(data.revision!==revision){ await load(amount);return; }
            recipe=data;renderIngredients();status.textContent=t('portionDone');
            const next=new URL(location.href);
            next.searchParams.set('portions',data.servings);
            history.replaceState(null,'',next);
            if(observed===$('cookPortions'))$('cookPortions').focus({preventScroll:true});
        }catch(error){
            if(request!==controller || error.name==='AbortError')return;
            status.textContent=t('portionError');
        }finally{apply.disabled=false;}
    });
    function snack(text){
        const note=$('cookToast');note.textContent=text;note.hidden=false;
        clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>{note.hidden=true;},7200);
    }
    function seconds(clock){
        if(!clock)return 0;
        return clock.status==='running'?Math.max(0,Math.ceil((clock.end-Date.now())/1000)):clock.seconds;
    }
    function clockText(n){
        const mm=String(Math.floor(n/60)).padStart(2,'0');
        return mm+':'+String(n%60).padStart(2,'0');
    }
    function syncTimers(full=false){
        if(!state)return;
        const clock=state.timers[state.step];
        const main=$('cookClock'), pause=$('cookPause'), reset=$('cookReset'), status=$('cookCurrentTimerState');
        const inputSeconds=Number(timerForm.elements.minutes.value)*60+Number(timerForm.elements.seconds.value);
        main.textContent=clockText(clock?seconds(clock):(Number.isInteger(inputSeconds)&&inputSeconds>=0&&inputSeconds<=STEP_LIMIT?inputSeconds:0));
        if(full){
            timerControls.hidden=Boolean(clock)||state.finished;
            pause.hidden=!clock||clock.status==='done';reset.hidden=!clock;
            pause.textContent=t(clock?.status==='paused'?'resume':'pause');
            status.textContent=timerError?t(timerError):clock?t(clock.status):'';
            main.closest('.cook-timer').dataset.done=String(clock?.status==='done');
            const others=$('cookOtherTimers');others.replaceChildren();
            for(const [index,time] of Object.entries(state.timers)){
                if(Number(index)===state.step)continue;
                const li=document.createElement('li'),button=document.createElement('button'),label=document.createElement('span'),stamp=document.createElement('bdi');
                button.type='button';button.dataset.step=index;
                label.textContent=t('step')+' '+num(Number(index)+1);
                stamp.dir='ltr';stamp.dataset.clock=index;
                stamp.textContent=time.status==='done'?t('done'):clockText(seconds(time));
                button.append(label,stamp);li.append(button);others.append(li);
            }
        }else{
            $('cookOtherTimers').querySelectorAll('[data-clock]').forEach(el=>{
                const time=state.timers[el.dataset.clock];
                if(time?.status==='running')el.textContent=clockText(seconds(time));
            });
        }
    }
    function renderStep(){
        const step=state.step+1, count=recipe.steps.length;
        $('cookStepPanel').hidden=state.finished;
        $('cookFinished').hidden=!state.finished;
        $('cookStepHeading').textContent=t('step')+' '+num(step)+' '+t('of')+' '+num(count);
        $('cookProgress').max=count;$('cookProgress').value=step;
        $('cookProgressLabel').textContent=num(count-step)+' '+t('progress');
        $('cookInstruction').textContent=recipe.steps[state.step];
        const select=$('cookStepSelect');
        select.replaceChildren(...recipe.steps.map((_,i)=>option(i,t('step')+' '+num(i+1))));
        select.value=state.step;
        $('cookPrev').disabled=state.step===0;
        $('cookNext').textContent=t(step===count?'finish':'next');
        syncTimers(true);
    }
    function go(at,finish=false,focus=true){
        if(!state||at<0||at>=recipe.steps.length)return;
        state.step=at;state.finished=finish;timerError='';save();renderStep();
        if(focus)$(finish?'cookFinished':'cookStepHeading').focus({preventScroll:true});
    }
    $('cookPrev').addEventListener('click',()=>go(state.step-1));
    $('cookNext').addEventListener('click',()=>state.step===recipe.steps.length-1?go(state.step,true):go(state.step+1));
    $('cookStepSelect').addEventListener('change',event=>go(Number(event.target.value),false,false));
    $('cookReview').addEventListener('click',()=>go(recipe.steps.length-1));
    const restartDialog=$('cookRestartDialog');
    $('cookRestart').addEventListener('click',()=>{
        restartDialog.returnValue='';
        restartDialog.showModal();
    });
    restartDialog.addEventListener('close',()=>{
        if(restartDialog.returnValue!=='restart'){
            $('cookRestart').focus({preventScroll:true});
            return;
        }
        if(!state)return;
        state=fresh();renderIngredients();go(0);
    });
    $('cookOtherTimers').addEventListener('click',event=>{
        const target=event.target.closest('button[data-step]');
        if(target)go(Number(target.dataset.step));
    });
    function unlockSound(){
        try{
            if(!cookSound && window.AudioContext)cookSound=new AudioContext();
            cookSound?.resume().catch(()=>{});
        }catch{}
    }
    function beep(){
        if(cookSound?.state!=='running')return;
        try{
            const oscillator=cookSound.createOscillator(), gain=cookSound.createGain(), time=cookSound.currentTime;
            oscillator.frequency.value=740;gain.gain.setValueAtTime(.12,time);
            gain.gain.exponentialRampToValueAtTime(.001,time+.33);
            oscillator.connect(gain);gain.connect(cookSound.destination);oscillator.start();oscillator.stop(time+.34);
        }catch{}
    }
    function tick(){
        if(!state)return;
        const finished=[];
        for(const [index,time] of Object.entries(state.timers)){
            if(time.status==='running' && !seconds(time)){
                time.status='done';time.seconds=0;finished.push(num(Number(index)+1));
            }
        }
        if(finished.length){save();beep();snack(t('timeUp')+' '+finished.join('، '));}
        syncTimers(Boolean(finished.length));
    }
    timerForm.addEventListener('input',()=>{timerError='';syncTimers(true);});
    timerForm.addEventListener('submit',event=>{
        event.preventDefault();
        if(!state||state.finished||state.timers[state.step]||!timerForm.reportValidity())return;
        const seconds=Number(timerForm.elements.minutes.value)*60+Number(timerForm.elements.seconds.value);
        if(!Number.isInteger(seconds)||seconds<1||seconds>STEP_LIMIT){timerError='badTime';snack(t(timerError));syncTimers(true);return;}
        unlockSound();
        $('cookToast').hidden=true;
        timerError='';
        state.timers[state.step]={status:'running',seconds,end:Date.now()+seconds*1000};
        save();syncTimers(true);$('cookPause').focus({preventScroll:true});
    });
    $('cookPause').addEventListener('click',()=>{
        const clock=state?.timers[state.step];
        if(clock?.status==='running'){
            clock.seconds=seconds(clock);clock.status=clock.seconds?'paused':'done';
        } else if(clock?.status==='paused'){
            unlockSound();clock.status='running';clock.end=Date.now()+clock.seconds*1000;
        }else return;
        save();syncTimers(true);
    });
    $('cookReset').addEventListener('click',()=>{
        if(!state)return;
        delete state.timers[state.step];timerError='';save();syncTimers(true);
        if(!state.finished)timerForm.elements.minutes.focus({preventScroll:true});
        else $('cookReview').focus({preventScroll:true});
    });
    function syncWake(){
        $('cookScreenOption').hidden=!recipe || !navigator.wakeLock || !window.isSecureContext;
        $('cookWake').setAttribute('aria-checked',String(stayAwake));
        const key=wakeError?'wakeFailed':!stayAwake?'':wake?'wakeOn':wakePending?'wakePending':'wakePaused';
        const message=key?t(key):'';
        if($('cookWakeStatus').textContent!==message) $('cookWakeStatus').textContent=message;
    }
    async function lockScreen(){
        if(!stayAwake||!navigator.wakeLock||document.visibilityState!=='visible'||wake||wakePending)return;
        wakePending=true;
        syncWake();
        try{
            const lock=await navigator.wakeLock.request('screen');
            if(!stayAwake){await lock.release();return;}
            if(!lock.released){
                wake=lock;
                lock.addEventListener('release',()=>{
                    if(wake===lock){wake=null;syncWake();}
                },{once:true});
            }
        }catch{
            if(stayAwake){stayAwake=false;wakeError=true;}
        }finally{wakePending=false;syncWake();}
    }
    $('cookWake').addEventListener('click',async ()=>{
        stayAwake=!stayAwake;wakeError=false;
        if(stayAwake){syncWake();await lockScreen();}
        else{
            const lock=wake;
            wake=null;syncWake();
            if(lock)await lock.release().catch(()=>{});
        }
    });
    document.addEventListener('visibilitychange',()=>{tick();lockScreen();});
    $('cookLanguage').addEventListener('click',()=>lang?.setLanguage(locale()==='ar'?'en':'ar'));
    window.addEventListener('tabkha:language-changed',()=>{if(lastLocale!==locale())load(recipe?.servings);});
    $('cookRetry').addEventListener('click',()=>load());
    if(validId){
        $('cookBack').href='recipe-detail.html?id='+id;
        $('cookReviewLink').href='recipe-detail.html?id='+id+'#recipeReviews';
    }
    pantry.open=matchMedia('(min-width:681px)').matches;
    setInterval(tick,250);
    load();
})();
