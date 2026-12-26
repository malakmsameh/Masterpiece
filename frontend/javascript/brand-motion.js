(function () {
    'use strict';
    const trigger = document.querySelector('[data-brand-replay]');
    if (!trigger) return;
    const reveal = document.getElementById(trigger.getAttribute('aria-controls'));
    const mark = reveal.querySelector('.brand-symbol');
    const label = trigger.querySelector('.brand-replay-label');
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer;

    function close() {
        clearTimeout(timer);
        reveal.hidden = true;
        reveal.classList.remove('is-playing', 'is-loading');
        mark.replaceChildren();
        trigger.setAttribute('aria-expanded', 'false');
    }

    function updateLabel() {
        const translate = window.SahteinLang?.t || (text => text);
        const action = preference.matches ? 'View the Tabkha logo' : 'Play the Tabkha logo animation';
        trigger.setAttribute('aria-label', translate(action));
        label.textContent = translate(preference.matches ? 'View logo' : 'Play logo animation');
    }

    trigger.addEventListener('click', () => {
        close();
        reveal.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        timer = setTimeout(close, 4800);
        if (preference.matches) return;

        const image = new Image();
        image.alt = '';
        reveal.classList.add('is-loading');
        image.addEventListener('load', () => {
            if (image.isConnected) {
                reveal.classList.remove('is-loading');
                reveal.classList.add('is-playing');
            }
        }, { once: true });
        image.addEventListener('error', () => {
            if (image.isConnected) {
                image.remove();
                reveal.classList.remove('is-loading');
            }
        }, { once: true });
        mark.append(image);
        image.src = `${reveal.dataset.motionSrc}?play=${Date.now()}`;
    });
    trigger.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !reveal.hidden) {
            event.preventDefault();
            close();
        }
    });
    trigger.addEventListener('blur', close);
    preference.addEventListener('change', () => {
        close();
        updateLabel();
    });
    window.addEventListener('tabkha:language-ready', updateLabel);
    trigger.dataset.noTranslate = 'true';
    updateLabel();
    trigger.hidden = false;
})();
