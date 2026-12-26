(function () {
    'use strict';
    const updateLabels = [];
    document.querySelectorAll('input[type="password"]').forEach(input => {
        const group = document.createElement('div');
        group.className = 'password-field';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'password-visibility';
        button.dataset.noTranslate = 'true';
        button.setAttribute('aria-controls', input.id);
        const icon = document.createElement('i');
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon);
        input.before(group);
        group.append(input, button);

        const update = () => {
            const visible = input.type === 'text';
            const label = visible ? 'Hide password' : 'Show password';
            button.setAttribute('aria-label', window.SahteinLang?.t(label) || label);
            icon.className = visible ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
        };
        button.addEventListener('click', () => {
            input.type = input.type === 'password' ? 'text' : 'password';
            update();
        });
        update();
        updateLabels.push(update);
    });
    window.addEventListener('tabkha:language-ready', () => updateLabels.forEach(update => update()));
})();
