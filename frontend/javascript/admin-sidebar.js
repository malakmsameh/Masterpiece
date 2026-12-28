(() => {
    'use strict';
    const sidebar = document.querySelector('[data-admin-sidebar]');
    if (!sidebar) return;
    document.body.classList.add('admin-workspace');
    sidebar.outerHTML = `<aside class="sidebar admin-sidebar">
            <div class="sidebar-logo">
                <a href="admin-dashboard.html"><span class="brand-lockup" data-no-translate><span class="brand-symbol" aria-hidden="true"></span><span class="brand-en" lang="en" dir="ltr">tabkha</span><span class="brand-ar" lang="ar" dir="rtl">طبخة</span></span> <span class="admin-badge">Admin</span></a>
            </div>
            <button type="button" class="sidebar-toggle" aria-controls="adminSidebarMenu" aria-expanded="false"><i class="fa-solid fa-bars" aria-hidden="true"></i><span>Menu</span></button>
            <nav class="sidebar-menu" id="adminSidebarMenu">
                <a href="admin-dashboard.html"><i class="fa-solid fa-chart-line" aria-hidden="true"></i> <span data-stats-nav data-no-translate>Site analytics</span></a>
                <a href="admin-recipes.html"><i class="fa-solid fa-utensils" aria-hidden="true"></i> Recipe Management</a>
                <a href="admin-ingredients.html"><i class="fa-solid fa-carrot" aria-hidden="true"></i> Ingredient Management</a>
                <a href="admin-categories.html"><i class="fa-solid fa-folder" aria-hidden="true"></i> Category Management</a>
                <a href="admin-tags-allergies.html"><i class="fa-solid fa-tags" aria-hidden="true"></i> Tags &amp; Allergies</a>
                <a href="admin-ai-recipes.html"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> AI Generated Recipes</a>
                <a href="admin-users.html"><i class="fa-solid fa-users" aria-hidden="true"></i> User Management</a>
                <a href="admin-profile.html"><i class="fa-solid fa-user-gear" aria-hidden="true"></i> Your Profile</a>
                <a href="admin-ai-settings.html"><i class="fa-solid fa-sliders" aria-hidden="true"></i> AI Settings / Prompts</a>
            </nav>
            <div class="sidebar-footer">
                <button type="button" class="sidebar-exit" data-action="exit-admin">
                    <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Exit Admin
                </button>
                <div class="sidebar-controls"></div>
            </div>
        </aside>`;
    const paintStatsLink=event=>{
        const locale=event?.detail?.language||document.documentElement.lang;
        const label=locale==='ar'?'إحصاءات الموقع':'Site analytics';
        const nav=document.querySelector('[data-stats-nav]');
        if(nav)nav.textContent=label;
        const heading=document.querySelector('[data-stats-heading]');
        if(heading)heading.textContent=label;
    };
    paintStatsLink();
    window.addEventListener('tabkha:language-ready',paintStatsLink);
    window.addEventListener('tabkha:language-changed',paintStatsLink);
    document.addEventListener('DOMContentLoaded',paintStatsLink,{once:true});
    const current = (window.TabkhaRoutes?.legacyPath || location.pathname).split('/').pop();
    const section = {
        'admin-recipe-detail.html': 'admin-recipes.html',
        'admin-user-detail.html': 'admin-users.html',
    }[current] || current;
    const active = [...document.querySelectorAll('#adminSidebarMenu a')]
        .find(link => link.getAttribute('href') === section);
    active?.classList.add('active');
    active?.setAttribute('aria-current', section === current ? 'page' : 'location');
})();
