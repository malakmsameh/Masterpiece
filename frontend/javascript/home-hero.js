(() => {
    'use strict';
    const copy={"eyebrow":["From Jordan and the Levant","\u0645\u0646 \u0645\u0637\u0627\u0628\u062e \u0627\u0644\u0623\u0631\u062f\u0646 \u0648\u0628\u0644\u0627\u062f \u0627\u0644\u0634\u0627\u0645"],"titleA":["The taste","\u0646\u0643\u0647\u0629"],"titleB":["of home.","\u0627\u0644\u0628\u064a\u062a."],"lede":["From tomato skillets to fattet hummus, find something you\u2019ll want to cook tonight.","\u0645\u0646 \u0642\u0644\u0627\u064a\u0629 \u0627\u0644\u0628\u0646\u062f\u0648\u0631\u0629 \u0644\u0644\u0641\u062a\u0651\u0629\u060c \u0644\u0627\u0642\u064a \u0627\u0644\u0648\u0635\u0641\u0629 \u0627\u0644\u0644\u064a \u0628\u062a\u0634\u0647\u0651\u064a\u0643\u064a \u0627\u0644\u064a\u0648\u0645."],"searchLabel":["Search recipes","\u0627\u0628\u062d\u062b\u064a \u0639\u0646 \u0648\u0635\u0641\u0629"],"placeholder":["Try hummus or freekeh","\u062c\u0631\u0651\u0628\u064a \u062d\u0645\u0635 \u0623\u0648 \u0641\u0631\u064a\u0643\u0629"],"search":["Search","\u0628\u062d\u062b"],"browse":["Browse recipes","\u062a\u0635\u0641\u0651\u062d\u064a \u0627\u0644\u0648\u0635\u0641\u0627\u062a"],"create":["Create a recipe","\u0627\u0628\u062a\u0643\u0631\u064a \u0648\u0635\u0641\u0629"],"caption":["From our table to yours","\u0645\u0646 \u0633\u0641\u0631\u062a\u0646\u0627 \u0644\u0633\u0641\u0631\u062a\u0643\u0645"],"captionNote":["Hummus, fattoush and warm flatbread","\u062d\u0645\u0635 \u0628\u0627\u0644\u0637\u062d\u064a\u0646\u0629\u060c \u0641\u062a\u0651\u0648\u0634 \u0648\u062e\u0628\u0632 \u062f\u0627\u0641\u064a"],"image":["Hummus, flatbread and vegetables on a Levantine table","\u062d\u0645\u0635 \u0648\u062e\u0628\u0632 \u0648\u062e\u0636\u0627\u0631 \u0639\u0644\u0649 \u0633\u0641\u0631\u0629 \u0634\u0627\u0645\u064a\u0629"],"scrollTitle":["What\u2019s on the table?","\u0634\u0648 \u0639\u0644\u0649 \u0627\u0644\u0633\u0641\u0631\u0629\u061f"],"scrollNote":["Explore recipes from our kitchen","\u062a\u0635\u0641\u0651\u062d\u064a \u0627\u062e\u062a\u064a\u0627\u0631\u0627\u062a\u0646\u0627 \u0647\u0648\u0646 \u062a\u062d\u062a"]};
    function render() {
        const column=window.SahteinLang?.getLanguage?.()==='en' ? 0 : 1;
        const hero=document.querySelector('.home-hero-editorial');
        if(!hero)return;
        hero.querySelectorAll('[data-hero-copy]').forEach(node=>{
            node.textContent=copy[node.dataset.heroCopy][column];
        });
        document.getElementById('homeHeroImage').alt=copy.image[column];
        document.getElementById('homeRecipeSearch').placeholder=copy.placeholder[column];
    }
    window.addEventListener('tabkha:language-ready',render);
    window.addEventListener('tabkha:language-changed',render);
    render();
})();
