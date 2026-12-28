(function () {
    'use strict';

    const root = document.getElementById('recipeAssistantWidget');
    if (!root || root.dataset.chatReady === 'true') return;
    const api = window.SahteinApi;
    const $ = (selector) => root.querySelector(selector);
    const ui = {
        thread: $('[data-chat-thread]'),
        form: $('[data-chat-form]'),
        input: $('[data-chat-input]'),
        send: $('[data-chat-send]'),
        history: $('[data-chat-history]'),
        historyMenu: $('[data-chat-history-menu]'),
        newChat: $('[data-chat-new]'),
        status: $('[data-chat-status]'),
    };

    if (!api || Object.values(ui).some((node) => !node)) {
        console.error('Tabkha chat could not start: a required widget element is missing.');
        return;
    }
    root.dataset.chatReady = 'true';

    const state = { conversationId: null, busy: false, lastIngredients: [], lastQuery: '' };
    const page = (name) => `${/\/pages\//.test((window.TabkhaRoutes?.legacyPath || location.pathname)) ? '' : 'pages/'}${name}`;
    const backendBase = String(api?.base || '').replace(/\/api\/?$/, '');
    const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const localized = (row, key) => window.SahteinLang?.value(row, key) ?? '';
    const tr = (value) => window.SahteinLang?.t(value) || value;

    function scrollToLatest() {
        ui.thread.scrollTop = ui.thread.scrollHeight;
    }

    function addMessage(role, content, { loading = false } = {}) {
        const bubble = document.createElement('p');
        bubble.className = `assistant-message ${role === 'user' ? 'assistant-user' : 'assistant-reply'}`;
        const message = typeof content === 'string' && content.trim() && !['null', 'undefined'].includes(content.trim().toLowerCase())
            ? (tr(content) || content)
            : 'I could not load this message.';
        bubble.textContent = role === 'user' ? message : message
            .replace(/^#{1,6}\s+/gm, '')
            .replace(/\*\*([^*\n]+)\*\*/g, '$1')
            .replace(/^(\s*)[-*]\s+/gm, '$1• ');
        if (loading) {
            bubble.setAttribute('aria-busy', 'true');
            bubble.classList.add('brand-working');
        }
        ui.thread.append(bubble);
        scrollToLatest();
        return bubble;
    }

    function clearChat() {
        ui.thread.replaceChildren();
        state.conversationId = null;
        state.lastIngredients = [];
        state.lastQuery = '';
        ui.historyMenu.hidden = true;
        ui.status.textContent = '';
        addMessage('assistant', 'Try “chickpea soup” or “I have eggs, tomato, and onion”.');
        ui.input.focus();
    }

    function addRecipeCards(host, recipes, comparison = null) {
        if (!Array.isArray(recipes) || recipes.length === 0) return;
        const section = document.createElement('section');
        section.className = 'assistant-turn-recipes';
        const heading = document.createElement('h3');
        heading.textContent = 'Recipes from the database';
        const hint = document.createElement('p');
        hint.className = 'text-muted';
        hint.textContent = 'Choose two recipes to compare details.';
        const grid = document.createElement('div');
        grid.className = 'assistant-recipe-grid';

        recipes.forEach((recipe) => {
            const card = document.createElement('article');
            card.className = 'assistant-recipe-card assistant-recipe-compact';
            const title = document.createElement('h3');
            const link = document.createElement('a');
            link.href = `${page('recipe-detail.html')}?id=${encodeURIComponent(recipe.id)}`;
            link.textContent = localized(recipe, 'title') || 'Recipe';
            title.append(link);
            if (recipe.image) {
                const image = document.createElement('img');
                image.loading = 'lazy';
                image.alt = link.textContent;
                image.className = 'assistant-recipe-image';
                image.src = /^https?:\/\//i.test(recipe.image) ? recipe.image : `${backendBase}${recipe.image.startsWith('/') ? recipe.image : `/${recipe.image}`}`;
                image.addEventListener('error', () => image.remove(), { once: true });
                card.append(image);
            }
            card.append(title);
            const compareLabel = document.createElement('label');
            compareLabel.className = 'assistant-compare-select';
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.dataset.compareRecipe = String(recipe.id);
            check.setAttribute('aria-label', `Compare ${link.textContent}`);
            const compareText = document.createElement('span');
            compareText.textContent = 'Compare';
            compareLabel.append(check, compareText);
            card.append(compareLabel);
            grid.append(card);
        });

        section.append(heading, hint, grid);
        if (comparison) section.append(makeComparisonTable(comparison, recipes));
        host.append(section);

        if (state.lastIngredients.length > 0) {
            const handoff = document.createElement('button');
            handoff.type = 'button';
            handoff.className = 'btn btn-outline assistant-handoff-button';
            handoff.textContent = 'Continue with these ingredients in AI recipe generator';
            handoff.addEventListener('click', () => {
                localStorage.setItem('sahtein_ai_ingredient_handoff', JSON.stringify({
                    ingredients: state.lastIngredients.map((ingredient) => ({ id: ingredient.id, name: localized(ingredient, 'name'), qty: '', unit: ingredient.default_unit || 'g' })),
                    source_message: state.lastQuery,
                }));
                location.href = page('ai-generator.html');
            });
            section.append(handoff);
        }
        scrollToLatest();
    }

    function makeComparisonTable(rows, recipes) {
        const wrapper = document.createElement('div');
        wrapper.className = 'assistant-db-comparison';
        const names = recipes.slice(0, 2).map((recipe) => localized(recipe, 'title') || 'Recipe');
        const table = document.createElement('table');
        table.innerHTML = '<thead><tr><th>Details</th><th></th><th></th><th>Difference</th></tr></thead><tbody></tbody>';
        const header = table.querySelector('thead tr');
        header.children[1].textContent = names[0] || 'First recipe';
        header.children[2].textContent = names[1] || 'Second recipe';
        const body = table.querySelector('tbody');
        rows.forEach((row) => {
            const trElement = document.createElement('tr');
            const cells = [row.label, displayValue(row.first, row.unit), displayValue(row.second, row.unit), displayValue(row.difference, row.unit)];
            cells.forEach((value) => {
                const td = document.createElement('td');
                td.textContent = value;
                trElement.append(td);
            });
            body.append(trElement);
        });
        wrapper.append(table);
        return wrapper;
    }

    function displayValue(value, unit) {
        return value === null || value === undefined ? 'Not available' : `${value}${unit ? ` ${unit}` : ''}`;
    }

    async function ensureConversation() {
        if (state.conversationId) return;
        const response = await api.request('/user/recipe-assistant/conversations', { method: 'POST', body: {} });
        state.conversationId = response?.conversation?.id || null;
        if (!state.conversationId) throw new Error('Could not start a new chat. Please try again.');
    }

    async function sendMessage(value) {
        const query = String(value || '').trim();
        if (!query || state.busy) return;
        state.busy = true;
        state.lastQuery = query;
        ui.input.value = '';
        ui.send.disabled = true;
        ui.newChat.disabled = true;
        ui.status.textContent = 'Searching published recipes…';
        addMessage('user', query);
        const progress = addMessage('assistant', 'Searching published recipes…', { loading: true });

        try {
            await ensureConversation();
            const result = await api.request(`/user/recipe-assistant/conversations/${state.conversationId}/messages`, {
                method: 'POST', body: { message: query }, signal: AbortSignal.timeout ? AbortSignal.timeout(23000) : undefined,
            });
            progress.remove();
            state.lastIngredients = Array.isArray(result.matched_ingredients) ? result.matched_ingredients : [];
            const answer = typeof result.assistant_message === 'string' && result.assistant_message.trim()
                ? result.assistant_message
                : 'I could not create a reply. Please try again.';
            addMessage('assistant', answer);
            addRecipeCards(ui.thread, result.recipes || [], result.comparison || null);
            if (result.ai_available === false) ui.status.textContent = 'Database results are available; Groq is currently unavailable.';
            else ui.status.textContent = '';
        } catch (error) {
            progress.remove();
            if (error.status === 401 || /unauthenticated|unauthorized/i.test(error.message || '')) {
                api.clearSession?.();
                const reply = addMessage('assistant', 'Your sign in has expired. Please sign in again to use the recipe helper.');
                const link = document.createElement('a');
                link.href = page('login.html');
                link.textContent = ' Sign in';
                reply.append(link);
            } else if (error.name === 'TimeoutError' || error.name === 'AbortError') {
                addMessage('assistant', 'This request took too long. Your message may not have been saved. Please try again.');
            } else {
                addMessage('assistant', error.message || 'The chat service is unavailable. Please try again shortly.');
                const retry = document.createElement('button');
                retry.type = 'button';
                retry.className = 'btn btn-sm btn-outline assistant-retry';
                retry.textContent = tr('Edit and retry');
                retry.addEventListener('click', () => {
                    ui.input.value = query;
                    ui.input.focus();
                });
                ui.thread.append(retry);
            }
            ui.status.textContent = '';
        } finally {
            state.busy = false;
            ui.send.disabled = false;
            ui.newChat.disabled = false;
            if (!root.querySelector('#recipeAssistantPopover').hidden && root.contains(document.activeElement)) ui.input.focus();
            scrollToLatest();
        }
    }

    async function showHistory() {
        try {
            const response = await api.request('/user/recipe-assistant/conversations');
            const conversations = Array.isArray(response.conversations) ? response.conversations : [];
            ui.historyMenu.replaceChildren();
            if (conversations.length === 0) {
                const empty = document.createElement('p');
                empty.textContent = 'No saved chats yet.';
                ui.historyMenu.append(empty);
            }
            conversations.forEach((conversation) => {
                const item = document.createElement('button');
                item.type = 'button';
                item.className = 'assistant-history-item';
                item.textContent = conversation.title || 'Recipe chat';
                item.addEventListener('click', () => openConversation(conversation.id));
                ui.historyMenu.append(item);
            });
            ui.historyMenu.hidden = false;
        } catch (error) {
            window.showToast?.(error.message || 'Could not load chat history.', true);
        }
    }

    async function openConversation(id) {
        try {
            const response = await api.request(`/user/recipe-assistant/conversations/${encodeURIComponent(id)}`);
            state.conversationId = response?.conversation?.id || null;
            state.lastIngredients = [];
            state.lastQuery = '';
            ui.thread.replaceChildren();
            ui.historyMenu.hidden = true;
            for (const item of (response.messages || [])) {
                addMessage(item.role, item.content);
                if (item.role === 'assistant' && Array.isArray(item.recipe_ids) && item.recipe_ids.length) {
                    const records = await Promise.all(item.recipe_ids.slice(0, 12).map((recipeId) => api.request(`/recipes/${recipeId}`).catch(() => null)));
                    const recipes = records.map((record) => record?.recipe).filter(Boolean);
                    addRecipeCards(ui.thread, recipes, item.metadata?.comparison || null);
                }
            }
        } catch (error) {
            window.showToast?.(error.message || 'Could not open this chat.', true);
        }
    }

    ui.form.addEventListener('submit', (event) => {
        event.preventDefault();
        sendMessage(ui.input.value);
    });
    ui.input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            ui.form.requestSubmit();
        }
    });
    ui.newChat.addEventListener('click', clearChat);
    ui.history.addEventListener('click', showHistory);
    ui.thread.addEventListener('change', (event) => {
        const check = event.target.closest('[data-compare-recipe]');
        if (!check) return;
        const section = check.closest('.assistant-turn-recipes');
        const chosen = [...section.querySelectorAll('[data-compare-recipe]:checked')];
        if (chosen.length > 2) {
            check.checked = false;
            window.showToast?.('Choose exactly two recipes to compare.', true);
            return;
        }
        if (chosen.length === 2) {
            const recipeNames = chosen.map((checkbox) => checkbox.closest('.assistant-recipe-card')?.querySelector('a')?.textContent || '').filter(Boolean);
            if (recipeNames.length === 2) sendMessage(`Compare "${recipeNames[0]}" and "${recipeNames[1]}"`);
        }
    });
})();
