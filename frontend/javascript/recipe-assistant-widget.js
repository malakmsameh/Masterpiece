(function () {
    'use strict';
    if (document.getElementById('recipeAssistantWidget')) return;

    const root = document.createElement('aside');
    const brandPath = new URL('../assets/brand/', document.currentScript.src);
    root.id = 'recipeAssistantWidget';
    root.className = 'recipe-assistant-widget';
    root.innerHTML = `
        <section class="recipe-assistant-popover" id="recipeAssistantPopover" aria-label="Tabkha recipe assistant" hidden>
            <header class="recipe-assistant-widget-head">
                <span class="assistant-avatar" aria-hidden="true"><img src="${brandPath}mini-chef.svg" alt="" width="34" height="34"></span>
                <div><strong>Tabkha AI Chef</strong><small>Search and compare recipes</small></div>
                <button type="button" class="recipe-assistant-close" data-chat-new aria-label="Start a new chat" title="New chat"><i class="fa-solid fa-plus"></i></button>
                <button type="button" class="recipe-assistant-close" data-chat-history aria-label="Show recent chats" title="Recent chats"><i class="fa-solid fa-clock-rotate-left"></i></button>
                <button type="button" class="recipe-assistant-close" data-chat-close aria-label="Close assistant"><i class="fa-solid fa-xmark"></i></button>
            </header>
            <div class="assistant-history-menu" data-chat-history-menu hidden aria-label="Recent conversations"></div>
            <div class="assistant-messages" data-chat-thread aria-live="polite" aria-relevant="additions text">
                <p class="assistant-message assistant-reply">Try “chickpea soup” or “I have eggs, tomato, and onion”.</p>
            </div>
            <div class="assistant-chat-status" data-chat-status role="status" aria-live="polite"></div>
            <form class="assistant-search-form" data-chat-form>
                <label class="sr-only" for="assistantMessage">Ask about recipes or list ingredients</label>
                <textarea id="assistantMessage" data-chat-input rows="2" maxlength="1000" placeholder="Search a recipe or list ingredients…" required></textarea>
                <button type="submit" class="btn btn-primary" data-chat-send aria-label="Send message"><i class="fa-solid fa-paper-plane"></i></button>
            </form>
        </section>
        <button type="button" class="recipe-pot-toggle" id="recipeAssistantToggle" aria-label="Open recipe assistant" aria-expanded="false" aria-controls="recipeAssistantPopover">
            <img src="${brandPath}mini-chef.svg" alt="" width="38" height="38">
        </button>
        <span class="recipe-pot-thought" data-pot-thought aria-hidden="true" data-no-translate hidden></span>`;
    document.body.append(root);

    const toggle = root.querySelector('#recipeAssistantToggle');
    const popover = root.querySelector('#recipeAssistantPopover');
    const input = root.querySelector('[data-chat-input]');
    const thought = root.querySelector('[data-pot-thought]');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let nextHint, dismissHint;
    let hintCount = 0;
    function scheduleHint(delay = 22000) {
        clearTimeout(nextHint);
        clearTimeout(dismissHint);
        thought.hidden = true;
        if (!popover.hidden || reduceMotion.matches || document.hidden || hintCount >= 3) return;
        nextHint = setTimeout(() => {
            if (!popover.hidden || document.hidden || reduceMotion.matches) return;
            thought.hidden = false;
            hintCount++;
            dismissHint = setTimeout(() => scheduleHint(36000), 3400);
        }, delay);
    }
    const compact = window.matchMedia('(max-width: 560px)');
    const inerted = new Set();
    let opener = toggle;
    toggle.dataset.noTranslate = 'true';
    function updateToggleLabel() {
        const translate = window.SahteinLang?.t || (text => text);
        toggle.setAttribute('aria-label', translate(popover.hidden ? 'Open recipe assistant' : 'Close recipe assistant'));
        thought.textContent = window.SahteinLang?.isArabic() ? 'بدّك مساعدة؟' : 'Need a hand?';
    }
    function syncModalMode() {
        const modal = compact.matches && !popover.hidden;
        document.body.classList.toggle('assistant-modal-open', modal);
        toggle.inert = modal;
        if (modal) {
            popover.setAttribute('role', 'dialog');
            popover.setAttribute('aria-modal', 'true');
            for (const child of document.body.children) {
                if (child !== root && !child.inert) {
                    child.inert = true;
                    inerted.add(child);
                }
            }
        } else {
            popover.removeAttribute('role');
            popover.removeAttribute('aria-modal');
            inerted.forEach(child => { child.inert = false; });
            inerted.clear();
        }
    }
    function setOpen(open, restoreFocus = false) {
        popover.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.classList.toggle('is-open', open);
        updateToggleLabel();
        syncModalMode();
        scheduleHint();
        if (open) input.focus();
        else if (restoreFocus) (opener.isConnected ? opener : toggle).focus({ preventScroll: true });
    }
    updateToggleLabel();
    scheduleHint(7000);
    reduceMotion.addEventListener('change', () => scheduleHint());
    document.addEventListener('visibilitychange', () => scheduleHint());
    window.addEventListener('tabkha:language-ready', updateToggleLabel);
    compact.addEventListener('change', syncModalMode);
    toggle.addEventListener('click', () => {
        if (popover.hidden) opener = toggle;
        setOpen(popover.hidden);
    });
    root.querySelector('[data-chat-close]').addEventListener('click', () => setOpen(false, true));
    document.querySelectorAll('[data-open-assistant]').forEach(button => button.addEventListener('click', () => {
        opener = button;
        if (button.dataset.assistantPrompt !== undefined) input.value = button.textContent.trim();
        setOpen(true);
    }));
    document.querySelector('[data-assistant-quick-form]')?.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.currentTarget;
        const question = form.elements.question.value.trim();
        if (!question) return;
        opener = event.submitter || form.elements.question;
        setOpen(true);
        const chatForm = input.form;
        if (chatForm.querySelector('[data-chat-send]').disabled) return;
        input.value = question;
        if (root.dataset.chatReady === 'true') chatForm.requestSubmit();
    });
    document.addEventListener('keydown', (event) => {
        if (event.defaultPrevented || popover.hidden) return;
        if (event.key === 'Escape') {
            setOpen(false, root.contains(document.activeElement));
        } else if (event.key === 'Tab' && compact.matches) {
            const items = [...popover.querySelectorAll('a[href],button:not([disabled]),textarea,[tabindex="0"]')]
                .filter(element => element.getClientRects().length);
            const first = items[0], last = items.at(-1);
            if (document.activeElement === (event.shiftKey ? first : last)) {
                event.preventDefault();
                (event.shiftKey ? last : first)?.focus();
            }
        }
    });

    const assistant = document.createElement('script');
    assistant.src = (/\/pages\//.test((window.TabkhaRoutes?.legacyPath || location.pathname)) ? '../javascript/recipe-assistant.js' : 'javascript/recipe-assistant.js') + '?v=20261216-1';
    assistant.defer = true;
    document.body.append(assistant);
})();
