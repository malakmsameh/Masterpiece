(function () {
    'use strict';
    if (document.getElementById('recipeAssistantWidget')) return;

    const root = document.createElement('aside');
    root.id = 'recipeAssistantWidget';
    root.className = 'recipe-assistant-widget';
    root.innerHTML = `
        <section class="recipe-assistant-popover" id="recipeAssistantPopover" aria-label="Tabkha recipe assistant" hidden>
            <header class="recipe-assistant-widget-head">
                <span class="assistant-avatar" aria-hidden="true"><i class="fa-solid fa-utensils"></i></span>
                <div><strong>Tabkha recipe helper</strong><small>Search and compare recipes</small></div>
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
            <span class="pot-steam steam-one"></span><span class="pot-steam steam-two"></span><span class="pot-steam steam-three"></span>
            <svg viewBox="0 0 72 64" aria-hidden="true"><path class="pot-lid" d="M17 23h38l-4 7H21z"/><path class="pot-knob" d="M31 18a5 5 0 0 1 10 0v2H31z"/><path class="pot-body" d="M13 31h46v18a8 8 0 0 1-8 8H21a8 8 0 0 1-8-8z"/><path class="pot-handle" d="M13 36H7v10h6m46-10h6v10h-6"/><path class="pot-base" d="M24 59h24"/></svg>
            <span class="pot-label">Ask the pot</span>
        </button>`;
    document.body.append(root);

    const toggle = root.querySelector('#recipeAssistantToggle');
    const popover = root.querySelector('#recipeAssistantPopover');
    const input = root.querySelector('[data-chat-input]');
    function setOpen(open) {
        popover.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close recipe assistant' : 'Open recipe assistant');
        toggle.classList.toggle('is-open', open);
        if (open) input.focus();
    }
    toggle.addEventListener('click', () => setOpen(popover.hidden));
    root.querySelector('[data-chat-close]').addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !popover.hidden) setOpen(false); });

    const assistant = document.createElement('script');
    assistant.src = (/\/pages\//.test(location.pathname) ? '../javascript/recipe-assistant.js' : 'javascript/recipe-assistant.js') + '?v=20261216-1';
    assistant.defer = true;
    document.body.append(assistant);
})();
