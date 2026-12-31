(() => {
    'use strict';
    const words={"community":["Community","\u0627\u0644\u0645\u062c\u062a\u0645\u0639"],"headline":["Around the Tabkha table","\u0639\u0644\u0649 \u0633\u0641\u0631\u0629 \u0637\u0628\u062e\u0629"],"browse":["Browse recipes","\u062a\u0635\u0641\u0651\u062d\u064a \u0627\u0644\u0648\u0635\u0641\u0627\u062a"],"demoNote":["These are sample posts for the demo.","\u0627\u0644\u0645\u0646\u0634\u0648\u0631\u0627\u062a \u0627\u0644\u0645\u0639\u0631\u0648\u0636\u0629 \u0623\u0645\u062b\u0644\u0629 \u062a\u062c\u0631\u064a\u0628\u064a\u0629."],"sample":["Demo example","\u0645\u062b\u0627\u0644 \u062a\u062c\u0631\u064a\u0628\u064a"],"loading":["Loading\u2026","\u0639\u0645 \u0646\u062d\u0645\u0651\u0644 \u0627\u0644\u0645\u062d\u062a\u0648\u0649\u2026"],"postsEmpty":["No posts to show yet.","\u0645\u0627 \u0641\u064a \u0645\u0646\u0634\u0648\u0631\u0627\u062a \u0644\u0633\u0647."],"failed":["Could not load the content. Try refreshing the page.","\u0645\u0627 \u0642\u062f\u0631\u0646\u0627 \u0646\u062d\u0645\u0651\u0644 \u0627\u0644\u0645\u062d\u062a\u0648\u0649. \u062c\u0631\u0651\u0628\u064a \u062a\u062d\u062f\u0651\u062b\u064a \u0627\u0644\u0635\u0641\u062d\u0629."],"reviews":["Recipe ratings and reviews","\u062a\u0642\u064a\u064a\u0645\u0627\u062a \u0648\u0645\u0631\u0627\u062c\u0639\u0627\u062a \u0627\u0644\u0648\u0635\u0641\u0629"],"reviewDemoNote":["This average includes sample demo ratings.","\u0627\u0644\u0645\u062a\u0648\u0633\u0637 \u0647\u0648\u0646 \u0641\u064a\u0647 \u062a\u0642\u064a\u064a\u0645\u0627\u062a \u062a\u062c\u0631\u064a\u0628\u064a\u0629."],"none":["No ratings yet.","\u0644\u0633\u0647 \u0645\u0627 \u0641\u064a \u062a\u0642\u064a\u064a\u0645\u0627\u062a."],"ratingCount":["ratings","\u062a\u0642\u064a\u064a\u0645"],"outOf":["out of 5","\u0645\u0646 \u0665"],"anonymous":["Tabkha member","\u0639\u0636\u0648 \u0628\u0637\u0628\u062e\u0629"],"open":["View recipe","\u0634\u0648\u0641\u064a \u0627\u0644\u0648\u0635\u0641\u0629"],"filter":["Discussion type","\u0646\u0648\u0639 \u0627\u0644\u0646\u0642\u0627\u0634"],"all":["All","\u0627\u0644\u0643\u0644"],"question":["Question","\u0633\u0624\u0627\u0644"],"tip":["Tip","\u0646\u0635\u064a\u062d\u0629"],"experience":["Cooking experience","\u062a\u062c\u0631\u0628\u0629 \u0637\u0628\u062e"],"compose":["Start a recipe discussion","\u0627\u0628\u062f\u0626\u064a \u0646\u0642\u0627\u0634 \u0639\u0646 \u0648\u0635\u0641\u0629"],"chooseRecipe":["Choose a recipe","\u0627\u062e\u062a\u0627\u0631\u064a \u0627\u0644\u0648\u0635\u0641\u0629"],"choosePlaceholder":["Select a published recipe\u2026","\u0627\u062e\u062a\u0627\u0631\u064a \u0648\u0635\u0641\u0629 \u0645\u0646\u0634\u0648\u0631\u0629\u2026"],"postTitle":["Title","\u0627\u0644\u0639\u0646\u0648\u0627\u0646"],"postBody":["What would you like to ask or share?","\u0634\u0648 \u0628\u062f\u0643 \u062a\u0633\u0623\u0644\u064a \u0623\u0648 \u062a\u0634\u0627\u0631\u0643\u064a\u061f"],"publish":["Post discussion","\u0627\u0646\u0634\u0631\u064a \u0627\u0644\u0646\u0642\u0627\u0634"],"more":["Show more","\u0639\u0631\u0636 \u0627\u0644\u0645\u0632\u064a\u062f"],"posted":["Discussion posted.","\u0627\u0646\u0646\u0634\u0631 \u0627\u0644\u0646\u0642\u0627\u0634."],"reply":["Reply","\u0627\u0643\u062a\u0628\u064a \u0631\u062f\u0651"],"replyLabel":["Write a reply","\u0631\u062f\u0651\u0643"],"send":["Send reply","\u0627\u0628\u0639\u062a\u064a \u0627\u0644\u0631\u062f\u0651"],"replies":["Replies","\u0627\u0644\u0631\u062f\u0648\u062f"],"noReplies":["No replies yet. Be the first to help.","\u0644\u0633\u0647 \u0645\u0627 \u0641\u064a \u0631\u062f\u0648\u062f. \u0643\u0648\u0646\u064a \u0623\u0648\u0644 \u0648\u062d\u062f\u0629 \u062a\u0631\u062f\u0651\u064a."],"sent":["Reply posted.","\u0627\u0646\u0646\u0634\u0631 \u0627\u0644\u0631\u062f\u0651."],"remove":["Delete","\u062d\u0630\u0641"],"removePostConfirm":["Remove this discussion and hide its replies?","\u062a\u062d\u0630\u0641\u064a \u0627\u0644\u0646\u0642\u0627\u0634 \u0648\u062a\u062e\u0641\u064a \u0631\u062f\u0648\u062f\u0647\u061f"],"removeReplyConfirm":["Remove this reply?","\u062a\u062d\u0630\u0641\u064a \u0647\u0627\u0644\u0631\u062f\u0651\u061f"],"discuss":["Ask the community about this recipe","\u0627\u0633\u0623\u0644\u064a \u0627\u0644\u0645\u062c\u062a\u0645\u0639 \u0639\u0646 \u0627\u0644\u0648\u0635\u0641\u0629"],"signIn":["Sign in to leave a rating","\u0633\u062c\u0651\u0644\u064a \u0627\u0644\u062f\u062e\u0648\u0644 \u0644\u062a\u0636\u064a\u0641\u064a \u062a\u0642\u064a\u064a\u0645"],"reviewTitle":["Tried this recipe? Rate it","\u062c\u0631\u0651\u0628\u062a\u064a \u0627\u0644\u0648\u0635\u0641\u0629\u061f \u0642\u064a\u0651\u0645\u064a\u0647\u0627"],"reviewEdit":["Edit my rating","\u0639\u062f\u0651\u0644\u064a \u062a\u0642\u064a\u064a\u0645\u0643"],"rate":["Your rating out of 5","\u062a\u0642\u064a\u064a\u0645\u0643 \u0645\u0646 \u0665"],"reviewText":["Your review (optional)","\u0645\u0631\u0627\u062c\u0639\u062a\u0643 (\u0627\u062e\u062a\u064a\u0627\u0631\u064a)"],"tried":["I tried this recipe","\u0623\u0646\u0627 \u062c\u0631\u0651\u0628\u062a \u0647\u0627\u0644\u0648\u0635\u0641\u0629"],"saveReview":["Save rating","\u0627\u062d\u0641\u0638\u064a \u062a\u0642\u064a\u064a\u0645\u0643"],"removeReview":["Delete my rating","\u0627\u062d\u0630\u0641\u064a \u062a\u0642\u064a\u064a\u0645\u064a"],"removeReviewConfirm":["Delete your rating and review?","\u062a\u062d\u0630\u0641\u064a \u062a\u0642\u064a\u064a\u0645\u0643 \u0648\u0645\u0631\u0627\u062c\u0639\u062a\u0643\u061f"],"saved":["Your rating is saved.","\u0627\u0646\u062d\u0641\u0638 \u062a\u0642\u064a\u064a\u0645\u0643."],"removed":["Removed.","\u0627\u0646\u062d\u0630\u0641."],"working":["One moment\u2026","\u0644\u062d\u0638\u0629\u2026"],"invalid":["Check the required fields and try again.","\u062a\u0623\u0643\u0651\u062f\u064a \u0645\u0646 \u0627\u0644\u062e\u0627\u0646\u0627\u062a \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0648\u062c\u0631\u0651\u0628\u064a \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629."],"slow":["Too many attempts. Try again shortly.","\u0641\u064a \u0645\u062d\u0627\u0648\u0644\u0627\u062a \u0643\u062b\u064a\u0631\u0629. \u062c\u0631\u0651\u0628\u064a \u0628\u0639\u062f \u0634\u0648\u064a."],"signInAgain":["Sign in again to continue.","\u0633\u062c\u0651\u0644\u064a \u062f\u062e\u0648\u0644\u0643 \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629 \u0639\u0634\u0627\u0646 \u062a\u0643\u0645\u0651\u0644\u064a."]};
    Object.assign(words,{"rateAction": ["Rate this recipe", "\u0642\u064a\u0651\u0645\u064a \u0627\u0644\u0648\u0635\u0641\u0629"], "discussShort": ["Ask the community", "\u0627\u0633\u0623\u0644\u064a \u0627\u0644\u0645\u062c\u062a\u0645\u0639"]});
    Object.assign(words,{intro:['Share cooking experiences, swap Levantine recipe tips, and connect with fellow home cooks.','شارك تجارب الطبخ، وتبادل النصائح والوصفات الشامية مع محبي الطبخ.'],composeShort:['Start a discussion','ابدأ نقاشاً'],search:['Search','بحث'],searchHint:['Search discussions, tips, or recipes…','ابحث عن نقاش أو نصيحة أو وصفة…'],sort:['Sort','الترتيب'],newest:['Newest first','الأحدث أولاً'],oldest:['Oldest first','الأقدم أولاً'],mostReplies:['Most replies','الأكثر ردوداً'],prompt:['Share what you cooked today…','شارك ما طبخته اليوم…'],bottom:['Have a kitchen question or tip to share?','هل لديك سؤال أو نصيحة في المطبخ؟'],linked:['Linked recipe','الوصفة المرتبطة']});
    const $=id=>document.getElementById(id);
    const posts=$('communityPosts'), reviews=$('recipeReviewList'), api=window.SahteinApi;
    if(!api||(!posts&&!reviews))return;
    const locale=()=>window.SahteinLang?.getLanguage?.()==='en'?'en':'ar';
    const t=key=>window.SahteinLang?.uiCopy?.(...words[key])??words[key][locale()==='en'?0:1];
    const recipeId=new URLSearchParams(location.search).get('id') || '';
    let current=0, lastLocale='', nextPage=null, listBusy=false;
    const withLocale=path=>path+(path.includes('?')?'&':'?')+'locale='+encodeURIComponent(locale());
    const req=(path,options)=>api.request(withLocale(path),{cache:'no-store',...options});
    const number=value=>new Intl.NumberFormat(locale()==='ar'?'ar-JO':'en',{maximumFractionDigits:1}).format(value);
    function el(tag,copy,cls){
        const node=document.createElement(tag);
        if(copy!=null)node.textContent=copy;
        if(cls)node.className=cls;
        return node;
    }
    function byline(author, created, demo){
        const row=el('div',null,'sample-byline');
        const avatar=el('span',Array.from(author||t('anonymous'))[0]?.toUpperCase()||'T','sample-avatar');avatar.setAttribute('aria-hidden','true');row.append(avatar,el('bdi',author || t('anonymous')));
        const stamp=String(created||'').slice(0,10);
        if(/^\d{4}-\d{2}-\d{2}$/.test(stamp)){
            const date=new Date(stamp+'T12:00:00');
            if(!Number.isNaN(date.valueOf())) {
                const time=el('time',new Intl.DateTimeFormat(locale(),{day:'numeric',month:'short'}).format(date));
                time.dateTime=stamp;row.append(time);
            }
        }
        if(demo)row.append(el('span',t('sample'),'sample-badge'));
        return row;
    }
    function picture(src){
        if(!src)return null;
        try {
            const base=api.base.replace(/\/api\/?$/,'') || location.origin;
            const url=new URL(src,new URL(base+'/',location.href));
            if(!['http:','https:'].includes(url.protocol))return null;
            const img=el('img');
            img.src=url.href;img.alt='';img.loading='lazy';img.width=400;img.height=220;
            img.addEventListener('error',()=>img.remove(),{once:true});return img;
        }catch {return null;}
    }
    function postCard(post){
        const card=el('article',null,'community-sample-card'), img=picture(post.image);
        card.append(byline(post.author,post.created_at,post.is_demo));
        if(img)card.append(img);
        const content=el('div',null,'sample-card-content');
        content.append(el('h2',post.title),el('p',post.body));
        if(post.recipe_id){
            const link=el('a',null,'sample-recipe-link');
            const thumb=picture(post.image);if(thumb)link.append(thumb);
            const name=el('span',null,'sample-recipe-name');name.append(el('small',t('linked')),el('strong',post.recipe_title || t('open')));link.append(name);
            link.href='recipe-detail.html?id='+encodeURIComponent(post.recipe_id);
            const arrow=el('span',null,'sample-arrow');arrow.setAttribute('aria-hidden','true');link.append(arrow);
            content.append(link);
        }
        const kind=words[post.kind] ? post.kind : 'experience';
        content.prepend(el('span',t(kind),'sample-badge discussion-kind'));
        content.append(thread(post));
        if(Number(post.own)===1){
            const remove=el('button',t('remove'),'sample-delete');remove.type='button';
            remove.addEventListener('click',async()=>{
                if(!await window.confirmDialog(t('removePostConfirm')))return;
                remove.disabled=true;
                try{await req('/user/community/posts/'+encodeURIComponent(post.id),{method:'DELETE'});await load(true);}
                catch(error){window.showToast?.(errorText(error),true);}
                finally{remove.disabled=false;}
            });
            content.append(remove);
        }
        card.append(content);return card;
    }
    function reviewCard(review){
        const item=el('article',null,'recipe-review-item');
        const stars=el('div',null,'review-stars'), score=Math.max(1,Math.min(5,Math.round(Number(review.rating)||1)));
        const visual=el('span','★'.repeat(score)+'☆'.repeat(5-score));
        visual.setAttribute('aria-hidden','true');visual.dir='ltr';
        stars.append(visual,el('small',new Intl.NumberFormat(locale()).format(score)+' '+t('outOf')));
        item.append(byline(review.author,review.created_at,review.is_demo),stars);
        if(review.text)item.append(el('p',review.text));
        return item;
    }
    function errorText(error){
        return t(error.status===401?'signInAgain':error.status===422?'invalid':error.status===429?'slow':'failed');
    }
    function thread(post){
        const id=encodeURIComponent(post.id), detail=el('details',null,'sample-thread');
        const heading=el('summary',t('replies')+' · '+number(post.reply_count ?? 0));
        const list=el('div',null,'sample-reply-list'), more=el('button',t('more'),'btn btn-outline');
        const status=el('p',null,'sample-thread-status');status.setAttribute('role','status');
        more.type='button';more.hidden=true;detail.append(heading,list,more,status);
        let opened=false, next=null, requestId=0, count=Number(post.reply_count)||0;
        async function loadReplies(append=false){
            const ticket=++requestId;
            if(!append) list.replaceChildren(el('p',t('loading'),'sample-empty'));
            more.disabled=true;
            try{
                const data=await req('/community/posts/'+id+'/replies?page='+(append?next:1));
                if(ticket!==requestId)return;
                if(!append)list.replaceChildren();
                next=data.next_page;
                for(const reply of data.replies||[]){
                    const item=el('article',null,'sample-reply');
                    const copy=el('p',reply.body);copy.dir='auto';
                    item.append(byline(reply.author,reply.created_at,false),copy);
                    if(Number(reply.own)===1){
                        const remove=el('button',t('remove'),'sample-delete');remove.type='button';
                        remove.addEventListener('click',async()=>{
                            if(!await window.confirmDialog(t('removeReplyConfirm')))return;
                            remove.disabled=true;
                            try{
                                await req('/user/community/posts/'+id+'/replies/'+encodeURIComponent(reply.id),{method:'DELETE'});
                                count=Math.max(0,count-1);heading.textContent=t('replies')+' · '+number(count);
                                await loadReplies();status.textContent=t('removed');
                            }catch(error){status.textContent=errorText(error);}
                            finally{remove.disabled=false;}
                        });
                        item.append(remove);
                    }
                    list.append(item);
                }
                if(!list.children.length)list.append(el('p',t('noReplies'),'sample-empty'));
                more.hidden=!next;
            }catch(error){
                if(ticket!==requestId)return;
                status.textContent=errorText(error);
                if(!append)list.replaceChildren();
                opened=false;
            }finally{if(ticket===requestId)more.disabled=false;}
        }
        detail.addEventListener('toggle',()=>{if(detail.open&&!opened){opened=true;loadReplies();}});
        more.addEventListener('click',()=>{if(next)loadReplies(true);});
        if(api.token()){
            const form=el('form',null,'sample-reply-form'), label=el('label'), text=el('textarea',null,'input-field');
            text.name='body';text.dir='auto';text.rows=2;text.minLength=2;text.maxLength=1200;text.required=true;
            label.append(el('span',t('replyLabel')),text);
            const send=el('button',t('send'),'btn btn-primary');send.type='submit';
            form.append(label,send);detail.append(form);
            form.addEventListener('submit',async event=>{
                event.preventDefault();if(send.disabled)return;
                const body=text.value.trim();
                if(body.length<2){status.textContent=t('invalid');return;}
                send.disabled=true;status.textContent=t('working');
                try{
                    await req('/user/community/posts/'+id+'/replies',{method:'POST',body:{body}});
                    text.value='';count++;heading.textContent=t('replies')+' · '+number(count);
                    await loadReplies();status.textContent=t('sent');
                }catch(error){status.textContent=errorText(error);}
                finally{send.disabled=false;}
            });
        }
        return detail;
    }
    async function recipeChoices(){
        const form=$('communityPostForm'), select=form.elements.recipe_id, submit=form.querySelector('[type="submit"]');
        submit.disabled=true;
        const desired=select.value||new URLSearchParams(location.search).get('recipe') || '';
        try{
            const page=await req('/recipes?per_page=100');
            select.replaceChildren(new Option(t('choosePlaceholder'),''),...(page.data||[]).map(r=>new Option(r.title,r.id)));
            if([...select.options].some(option=>option.value===desired)){
                select.value=desired;
                if(desired)$('communityCompose').open=true;
            }
            submit.disabled=!page.data?.length;
        }catch(error){$('communityPostStatus').textContent=errorText(error);}
    }
    const reviewUrl='/user/recipes/'+encodeURIComponent(recipeId)+'/review';
    let ownReview = false;
    function reviewToggleLabel() {
        $('reviewToggle').textContent = t(ownReview ? 'reviewEdit' : 'rateAction');
    }
    function setReviewOpen(open, focus = false) {
        const panel = $('recipeReviewCompose'), toggle = $('reviewToggle');
        panel.hidden = !open || !api.token();
        toggle.setAttribute('aria-expanded', String(!panel.hidden));
        if (!panel.hidden && focus) panel.querySelector('input[name="rating"]:checked, input[name="rating"]')?.focus();
    }
    function initReview(){
        const href = value => window.TabkhaRoutes?.href(value) ?? value;
        $('discussRecipe').href=href('community.html?recipe='+encodeURIComponent(recipeId));
        $('reviewSignIn').href=href('login.html')+'?return='+encodeURIComponent(href('recipe-detail.html?id='+recipeId+'#recipeReviews'));
        const loggedIn = Boolean(api.token());
        $('reviewSignIn').hidden=loggedIn;
        $('reviewToggle').hidden=!loggedIn;
        if (!loggedIn) setReviewOpen(false);
        reviewToggleLabel();
    }
    async function myReview(){
        if(!reviews||!api.token())return;
        const ticket=current, form=$('recipeReviewForm'), remove=$('deleteOwnReview');
        try{
            const data=await req(reviewUrl);
            if(ticket!==current)return;
            form.elements.rating.value=data.review?.rating || '';
            form.elements.review.value=data.review?.text || '';
            form.elements.tried.checked=Boolean(data.review);
            remove.hidden=!data.review;
            ownReview=Boolean(data.review);reviewToggleLabel();
        }catch(error){if(ticket===current)$('recipeReviewStatus').textContent=errorText(error);}
    }
    async function load(force=false,append=false){
        if(append && (listBusy||!nextPage))return;
        const same=lastLocale===locale();lastLocale=locale();
        if(!append){
            document.querySelectorAll('[data-cs]').forEach(node=>node.textContent=t(node.dataset.cs));
            if(posts){$('communitySearch').placeholder=t('searchHint');$('communityChips').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===$('communityKind').value)));}
            if(posts && (!same || !force))recipeChoices();
        }
        if(reviews&&!/^[1-9]\d{0,14}$/.test(recipeId))return;
        const ticket=++current, target=posts || reviews;
        listBusy=true;
        if(!append)target.replaceChildren(el('p',t('loading'),'sample-empty'));
        if(posts)$('communityMore').disabled=true;
        try {
            const filters=new URLSearchParams();
            if(posts){
                filters.set('page',append?nextPage:1);
                if($('communityKind').value)filters.set('kind',$('communityKind').value);
                const search=$('communitySearch').value.trim();if(search)filters.set('search',search);
                filters.set('sort',$('communitySort').value);
            }
            const data=await req(posts?'/community/posts?'+filters:'/recipes/'+encodeURIComponent(recipeId)+'/reviews');
            if(ticket!==current)return;
            if(posts){
                const showingDemo=data.posts?.some(post=>post.is_demo);
                if(!append||showingDemo)$('communityDemoNote').hidden=!showingDemo;
                const cards=(data.posts||[]).map(postCard);
                if(append)posts.append(...cards);
                else posts.replaceChildren(...(cards.length?cards:[el('p',t('postsEmpty'),'sample-empty')]));
                nextPage=data.next_page;$('communityMore').hidden=!nextPage;
            }else{
                $('recipeRatingSummary').textContent=data.average==null?t('none'):
                    number(data.average)+' '+t('outOf')+' · '+number(data.count)+' '+t('ratingCount');
                $('reviewDemoNote').hidden=!(data.demo_count>0);
                reviews.replaceChildren(...(data.reviews||[]).map(reviewCard));
                const wasHidden=$('recipeReviews').hidden;
                initReview();$('recipeReviews').hidden=false;
                if(wasHidden && location.hash==='#recipeReviews'){
                    if(api.token())setReviewOpen(true);
                    requestAnimationFrame(()=>$('recipeReviews').scrollIntoView({block:'start'}));
                }
                if(!force || !same)myReview();
            }
        }catch(error){
            if(ticket!==current)return;
            if(append)target.append(el('p',errorText(error),'sample-empty'));
            else target.replaceChildren(el('p',errorText(error),'sample-empty'));
            if(reviews)$('recipeReviews').hidden=error.status===404;
            if(posts && !append)$('communityMore').hidden=true;
        }finally{
            if(ticket===current){listBusy=false;if(posts)$('communityMore').disabled=false;}
        }
    }
    if(posts){
        const form=$('communityPostForm'), postStatus=$('communityPostStatus');
        $('communityKind').addEventListener('change',()=>load(true));
        $('communitySort').addEventListener('change',()=>load(true));
        let searchTimer; $('communitySearch').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>load(true),300);});
        $('communityChips').addEventListener('click',event=>{const button=event.target.closest('[data-kind]');if(!button)return;$('communityKind').value=button.dataset.kind;load(true);});
        document.querySelectorAll('[data-compose-open]').forEach(b=>b.addEventListener('click',()=>{const panel=$('communityCompose');panel.open=true;panel.scrollIntoView({block:'start'});form.elements.recipe_id.focus({preventScroll:true});}));
        $('communityMore').addEventListener('click',()=>load(false,true));
        form.addEventListener('submit',async event=>{
            event.preventDefault();
            const button=form.querySelector('[type="submit"]');
            if(button.disabled)return;
            const fields=form.elements, body={
                recipe_id:Number(fields.recipe_id.value),kind:fields.kind.value,
                title:fields.title.value.trim(),body:fields.body.value.trim(),
            };
            if(!body.recipe_id||body.title.length<4||body.body.length<8){postStatus.textContent=t('invalid');return;}
            button.disabled=true;postStatus.textContent=t('working');
            try{
                await req('/user/community/posts',{method:'POST',body});
                fields.title.value='';fields.body.value='';
                $('communityKind').value='';$('communitySearch').value='';$('communitySort').value='newest';
                await load(true);
                postStatus.textContent=t('posted');
            }catch(error){postStatus.textContent=errorText(error);}
            finally{button.disabled=false;}
        });
    }else{
        const form=$('recipeReviewForm'),status=$('recipeReviewStatus'),remove=$('deleteOwnReview');
        let writing=false;
        $('reviewToggle').addEventListener('click', () => {
            setReviewOpen($('recipeReviewCompose').hidden, true);
        });
        function busy(on){
            writing=on;
            form.querySelectorAll('button').forEach(button=>button.disabled=on);
        }
        form.addEventListener('submit',async event=>{
            event.preventDefault();if(writing||!api.token())return;
            const rating=Number(form.elements.rating.value), tried=form.elements.tried.checked;
            if(!Number.isInteger(rating)||rating<1||rating>5||!tried){status.textContent=t('invalid');return;}
            const body={rating,tried,review:form.elements.review.value.trim()};
            busy(true);status.textContent=t('working');
            try{
                await req(reviewUrl,{method:'PUT',body});
                remove.hidden=false;
                await load(true);
                ownReview=true;reviewToggleLabel();
                status.textContent=t('saved');
            }catch(error){status.textContent=errorText(error);}
            finally{busy(false);}
        });
        remove.addEventListener('click',async()=>{
            if(writing||!await window.confirmDialog(t('removeReviewConfirm')))return;
            busy(true);
            try{
                await req(reviewUrl,{method:'DELETE'});
                form.reset();remove.hidden=true;
                ownReview=false;reviewToggleLabel();
                await load(true);status.textContent=t('removed');
            }catch(error){status.textContent=errorText(error);}
            finally{busy(false);}
        });
    }
    window.addEventListener('tabkha:language-ready',()=>{if(lastLocale!==locale())load();});
    window.addEventListener('tabkha:language-changed',()=>{if(lastLocale!==locale())load();});
    load();
})();
