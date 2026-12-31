
(function () {
    'use strict';
    const api = window.SahteinApi;
    if (!api.token()) return;
    const $ = id => document.getElementById(id);
    const form = $('journalForm');
    const open = $('journalOpen');
    const status = $('journalStatus');
    const copy = {
        movementTitle:['Move in a way you enjoy','تحرّكي بالطريقة اللي بتحبيها'],
        movementHint:['Optional ideas for your routine. Log the time you actually spent moving, independently of what you ate.','أفكار اختيارية لروتينك. سجّلي الوقت اللي تحركتيه فعلاً، بغض النظر عن الأكل.'],
        walkIdea:['10-minute walk','مشية ١٠ دقائق'],
        cycleIdea:['15-minute bike ride','دراجة ١٥ دقيقة'],
        playIdea:['20-minute game','لعب ٢٠ دقيقة'],

        jump:['Daily check-in','تسجيل يومك'],
        weeklyTitle:['Weekly progress','تقدّمك الأسبوعي'],
        weeklyHint:['Recorded days only. A blank day is not a missed goal.','ملخص الأيام المسجّلة فقط. اليوم بلا تسجيل لا يعني عدم تحقيق الهدف.'],
        routineLabel:['A little progress each day','خطوة صغيرة كل يوم'],
        routineTitle:['Your daily routine','روتين يومك'],
        routineHeading:['What you recorded','شو سجّلت بهاليوم؟'],
        routineHint:['Just a helpful overview, not a score.','ملخّص بسيط يساعدك، وليس تقييمًا.'],
        journalTitle:['Your private journal','مذكّراتك الخاصة'],
        journalHint:['How did your day feel? Share as much or as little as you like.','كيف كان يومك؟ اكتبي اللي بتحبّي، وكل الحقول اختيارية.'],
        write:['Write a check-in','سجّلي يومك'],
        edit:['Edit check-in','عدّلي تسجيلك'],
        mood:['How are you feeling? (optional)','كيف كان شعورك؟ (اختياري)'],
        skip:['Skip','تخطّي'],
        good:['Good','منيح'],
        okay:['Okay','عادي'],
        difficult:['A difficult day','يوم صعب'],
        activity:['Activity (minutes)','النشاط (دقائق)'],
        sleep:['Sleep (hours)','النوم (ساعات)'],
        notes:['What went well? What would help tomorrow?','شو مشي منيح؟ وشو ممكن يساعدك بكرا؟'],
        save:['Save check-in','حفظ التسجيل'],
        cancel:['Cancel','إلغاء'],
        delete:['Delete entry','حذف التسجيل'],
    };
    const lang = () => window.SahteinLang?.getLanguage() || 'ar';
    const t = (en, ar) => window.SahteinLang?.uiCopy?.(en,ar) ?? (lang()==='ar'?ar:en);
    const tr = key => t(...copy[key]);
    const number = n => new Intl.NumberFormat(lang(), {maximumFractionDigits:1}).format(n);
    const element = (tag, text, className) => {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        if (className) node.className = className;
        return node;
    };
    const loading = () => t('Loading…','جاري التحميل…');
    const noRecord = () => t('Not recorded','غير مسجّل');
    const unavailable = () => t('Unavailable','غير متاح');
    const fmtDate = date => new Intl.DateTimeFormat(lang(), {timeZone:'UTC',weekday:'long',month:'short',day:'numeric'}).format(new Date(date+'T00:00:00Z'));
    const sameRange = (a,b) => a?.join(':') === b?.join(':');
    const entries = new Map(), drafts = new Map();
    let diary = null, trackers = null, range = [], loaded = false, loadFailed = false, request = 0, busy = false, editing = false;

    function localize() {
        document.querySelectorAll('[data-j]').forEach(node => { node.textContent = tr(node.dataset.j); });
        render();
    }

    function currentEntry() { return entries.get(diary?.date); }

    function renderRoutine() {
        if (!diary) return;
        const entry = currentEntry();
        const water = sameRange(trackers?.range, diary.range) ? trackers.water : null;
        const count = diary.count;
        const amount = water?.[diary.date];
        const rows = [
            [t('Meals logged','الوجبات المسجّلة'), count == null ? unavailable() : count === 0 ? noRecord() : number(count)],
            [t('Water logged','الماء المسجّل'), water == null ? unavailable() : amount == null ? noRecord() : number(amount)+t(' ml',' مل')],
            [t('Movement','الحركة'), !loaded ? (loadFailed ? unavailable() : loading()) : entry?.activity_minutes == null ? noRecord() : number(entry.activity_minutes)+t(' min',' دقيقة')],
            [t('Sleep','النوم'), !loaded ? (loadFailed ? unavailable() : loading()) : entry?.sleep_hours == null ? noRecord() : number(entry.sleep_hours)+t(' h',' ساعة')],
            [t('Private check-in','التسجيل الخاص'), !loaded ? (loadFailed ? unavailable() : loading()) : entry ? t('Recorded','مسجّل') : noRecord()],
        ];
        $('routineList').replaceChildren(...rows.map(([label,value]) => {
            const row=element('li');row.append(element('span',label),element('strong',value));return row;
        }));
    }

    function renderWeekly() {
        const host = $('weeklyProgress');
        host.hidden = diary?.view !== 'week';
        if (host.hidden) return;
        const days = diary.days?.filter(day => day.date <= diary.today);
        const foodDays = days?.filter(day => day.count > 0);
        const knownDays = foodDays?.filter(day => day.calories != null);
        const data = sameRange(trackers?.range, diary.range) ? trackers : null;
        const water = data?.water == null ? null : Object.entries(data.water).filter(([date]) => date <= diary.today);
        const fasts = data?.fasts == null ? null : Object.entries(data.fasts).filter(([date]) => date <= diary.today);
        const checks = loaded ? [...entries.values()].filter(entry => entry.date <= diary.today) : null;
        const activity = checks?.filter(entry => entry.activity_minutes != null);
        const sleep = checks?.filter(entry => entry.sleep_hours != null);
        const count = list => list == null ? '—' : number(list.length);
        const avg = (values, unit) => values?.length ? number(values.reduce((sum,value)=>sum+Number(value),0)/values.length)+unit : '—';
        const rows = [
            [t('Average logged calories','متوسط السعرات المسجّلة'), avg(knownDays?.map(day=>day.calories),t(' kcal',' سعرة')), count(knownDays)+' / '+count(foodDays)+t(' logged days with known totals',' أيام مسجّلة بقيم معروفة')],
            [t('Average logged water','متوسط الماء المسجّل'), avg(water?.map(([,ml])=>ml),t(' ml',' مل')), count(water)+t(' logged days',' أيام مسجّلة')],
            [t('Completed fasts','جلسات صيام مكتملة'), fasts == null ? '—' : number(fasts.reduce((sum,[,day])=>sum+day.count,0)), t('started this week','بدأت هذا الأسبوع')],
            [t('Movement recorded','النشاط المسجّل'), activity?.length ? number(activity.reduce((sum,entry)=>sum+entry.activity_minutes,0))+t(' min',' دقيقة') : '—', count(activity)+t(' logged days',' أيام مسجّلة')],
            [t('Average sleep','متوسط النوم'), avg(sleep?.map(entry=>entry.sleep_hours),t(' h',' ساعة')), count(sleep)+t(' logged days',' أيام مسجّلة')],
            [t('Check-ins','التسجيلات الخاصة'), count(checks), t('days with a check-in','أيام فيها تسجيل')],
        ];
        $('weeklyProgressStats').replaceChildren(...rows.map(([label,value,caption])=>{
            const cell=element('div'), dd=element('dd');
            dd.append(element('bdi',value),element('small',caption));
            cell.append(element('dt',label),dd);
            return cell;
        }));
    }

    function render() {
        if (!diary) return;
        $('checkInDate').textContent = fmtDate(diary.date);
        const entry = currentEntry();
        const host = $('journalSummary');
        host.replaceChildren();
        if (!loaded) host.append(element('p',loadFailed ? unavailable() : loading(),'text-muted'));
        else if (!entry) host.append(element('p',t('No check-in for this day yet.','لسّا ما في تسجيل لهاليوم.'),'text-muted'));
        else {
            const parts=[];
            if(entry.mood) parts.push(tr(entry.mood));
            if(entry.activity_minutes != null) parts.push(number(entry.activity_minutes)+t(' min activity',' دقيقة نشاط'));
            if(entry.sleep_hours != null) parts.push(number(entry.sleep_hours)+t(' h sleep',' ساعة نوم'));
            if(parts.length) host.append(element('p',parts.join(' · '),'text-muted'));
            if(entry.notes) { const note=element('p',entry.notes);note.dir='auto';host.append(note); }
        }
        open.hidden=editing;
        open.disabled=!loaded||busy;
        open.textContent=entry?tr('edit'):tr('write');
        open.setAttribute('aria-expanded',String(editing));
        form.hidden=!editing;
        $('journalDelete').hidden=!entry;
        for(const control of form.elements) control.disabled=busy;
        renderRoutine();
        renderWeekly();
    }

    function values() {
        const data=new FormData(form);
        return {mood:data.get('mood')||null,
            activity_minutes:data.get('activity_minutes')===''?null:Number(data.get('activity_minutes')),
            sleep_hours:data.get('sleep_hours')===''?null:Number(data.get('sleep_hours')),
            notes:String(data.get('notes')||'').trim()||null};
    }

    function fill(entry) {
        form.reset();
        form.elements.mood.value=entry?.mood||'';
        for(const name of ['activity_minutes','sleep_hours','notes']) form.elements[name].value=entry?.[name]??'';
    }

    async function loadEntries() {
        const id=++request;
        loaded=false;
        loadFailed=false;
        entries.clear();
        status.textContent='';
        render();
        try {
            const [from,to]=range;
            const result=await api.request('/user/daily-check-ins?'+new URLSearchParams({from,to,timezone:diary.zone}),{cache:'no-store'});
            if(id!==request) return;
            for(const entry of result.entries) entries.set(entry.date,entry);
            loaded=true;
            if(drafts.has(diary.date)) {editing=true;fill(drafts.get(diary.date));}
        } catch (_) {
            if(id!==request) return;
            loadFailed=true;
            status.replaceChildren(element('span',t('Could not load your check-ins. ','تعذر تحميل تسجيلاتك. ')));
            const retry=element('button',t('Try again','حاولي مرة ثانية'),'btn btn-outline');retry.type='button';retry.addEventListener('click',loadEntries);status.append(retry);
        }
        render();
    }

    function setDate(detail) {
        const changed=diary?.date!==detail.date;
        if(changed && editing && !busy) drafts.set(diary.date,values());
        if(changed) {editing=false;status.textContent='';}
        diary=detail;
        if(!sameRange(range,detail.range)) {range=detail.range;loadEntries();}
        else {
            if(changed && loaded && drafts.has(diary.date)) {editing=true;fill(drafts.get(diary.date));}
            render();
        }
    }

    open.addEventListener('click',()=>{
        editing=true;fill(drafts.get(diary.date)||currentEntry());status.textContent='';render();form.elements.mood[0].focus();
    });
    $('journalCancel').addEventListener('click',()=>{
        drafts.delete(diary.date);editing=false;status.textContent='';render();open.focus();
    });
    async function persist(remove=false) {
        if(!loaded||busy||!diary) return;
        if(!remove && !form.reportValidity()) return;
        const date=diary.date, timezone=diary.zone, body=values();
        busy=true;render();
        try {
            const result=await api.request('/user/daily-check-ins/'+date+(remove?'?timezone='+encodeURIComponent(timezone):''),{
                method:remove?'DELETE':'PUT',...(remove?{}:{body:{...body,timezone}}),
            });
            if(range[0]<=date&&date<=range[1]) {
                if(result.entry) entries.set(date,result.entry);else entries.delete(date);
            }
            drafts.delete(date);
            if(diary.date===date) {editing=false;status.textContent=t(remove?'Entry deleted.':'Check-in saved.',remove?'تم حذف التسجيل.':'تم حفظ تسجيلك.');}
            window.showToast?.(t(remove?'Entry deleted.':'Check-in saved.',remove?'تم حذف التسجيل.':'تم حفظ تسجيلك.'));
        } catch (_) {
            if(diary.date===date) status.textContent=t('Could not save your check-in. Try again.','تعذر حفظ تسجيلك. حاولي مرة أخرى.');
        } finally {busy=false;render();}
    }
    form.addEventListener('submit',event=>{event.preventDefault();persist();});
    $('journalDelete').addEventListener('click',async()=>{
        const date=diary.date;
        if(await window.confirmDialog(t('Delete your private check-in?','حذف تسجيلك الخاص؟'))&&diary.date===date) persist(true);
    });
    window.addEventListener('tabkha:food-log-total',event=>setDate(event.detail));
    window.addEventListener('tabkha:day-trackers',event=>{trackers=event.detail;renderRoutine();renderWeekly();});
    window.addEventListener('tabkha:language-changed',localize);
    localize();
})();
