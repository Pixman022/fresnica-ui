/* Settings root follows SettingsHomeScreen groups and conditional session control. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState;
    if (!F || !S || location.pathname.split('/').pop() !== 'mobile-settings.html') return;
    const { t, esc } = F;
    const phone = document.querySelector('.home11-phone'),
        content = phone?.querySelector('.home11-scroll');
    if (!phone || !content) return;
    phone.classList.add('settings-home-phone');
    phone.dataset.flowCopy = '';
    const heading = phone.querySelector('.gallery-screen-title');
    const paths = {
        wallet: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M16 15h2"/>',
        contacts: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M11 9h6"/>',
        general: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6"/>',
        advanced: '<path d="M3 7h18M7 3v8M3 17h18M17 13v8"/>',
        lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        security: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
        privacy:
            '<path d="M3 3l18 18M10.6 6.1C11.1 6 11.5 6 12 6c6.5 0 10 6 10 6a18 18 0 0 1-3 3.5M6.5 6.7C3.6 8.5 2 12 2 12s3.5 6 10 6c1.6 0 3-.4 4.2-1M10 10a3 3 0 0 0 4 4"/>',
        connected:
            '<path d="M10 13a5 5 0 0 0 7.5.4l3-3a5 5 0 0 0-7-7l-2.2 2.2M14 11a5 5 0 0 0-7.5-.4l-3 3a5 5 0 0 0 7 7l2.2-2.2"/>',
        support: '<circle cx="12" cy="12" r="9"/><path d="M9.5 8.5a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4M12 16h.01"/>',
        terms: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
        about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    };
    const svg = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';
    const chevron =
        '<svg class="gallery-settings-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
    const group = (rows) =>
        '<section class="gallery-panel gallery-settings-list settings-home-group">' + rows + '</section>';
    const row = (key, view, icon, subtitle = '') =>
        '<a class="gallery-row gallery-settings-destination" data-settings-home-view="' +
        view +
        '" href="./mobile-settings-detail.html?view=' +
        view +
        '"><span class="gallery-row-icon">' +
        svg(icon) +
        '</span><span class="gallery-row-copy"><b>' +
        esc(t(key)) +
        '</b>' +
        (subtitle ? '<small>' + esc(subtitle) + '</small>' : '') +
        '</span>' +
        chevron +
        '</a>';
    const canLock = () =>
        S.session().canLock !== false &&
        S.accounts().some((a) => a.canSign !== false && ['mnemonic', 'secret'].includes(a.recoveryKind));
    function render() {
        const count = S.accounts().length;
        if (heading) heading.textContent = t('settings.title');
        document.title = 'Fresnica — ' + t('settings.title');
        content.innerHTML =
            group(
                row(
                    'settings.accounts',
                    'accounts',
                    'wallet',
                    t(count === 1 ? 'settings.accountCount.one' : 'settings.accountCount.other', { count })
                ) + row('settings.addressBook', 'contacts', 'contacts')
            ) +
            group(
                row('settings.general', 'general', 'general', t('settings.generalDetail')) +
                    row('settings.advanced', 'advanced', 'advanced', t('settings.advancedDetail'))
            ) +
            group(
                (canLock()
                    ? '<button type="button" class="gallery-row gallery-settings-destination settings-home-lock" data-settings-lock><span class="gallery-row-icon">' +
                      svg('lock') +
                      '</span><span class="gallery-row-copy"><b>' +
                      esc(t('session.lockNow')) +
                      '</b></span>' +
                      chevron +
                      '</button>'
                    : '') +
                    row('settings.security', 'security', 'security') +
                    row('settings.privacy', 'privacy', 'privacy') +
                    row('settings.connectedDapps', 'connected', 'connected', t('dapps.connected.summary'))
            ) +
            group(
                '<a class="gallery-row gallery-settings-destination" data-settings-support href="https://fchain.io/" target="_blank" rel="noopener noreferrer"><span class="gallery-row-icon">' +
                    svg('support') +
                    '</span><span class="gallery-row-copy"><b>' +
                    esc(t('settings.support')) +
                    '</b></span>' +
                    chevron +
                    '</a>' +
                    row('settings.terms', 'terms', 'terms') +
                    row('settings.about', 'about', 'about')
            ) +
            '<p class="gallery-settings-footnote">' +
            esc(t('settings.footer')) +
            '</p>';
    }
    content.addEventListener('click', (event) => {
        if (event.target.closest('[data-settings-lock]')) {
            if (window.FresnicaSecurity) window.FresnicaSecurity.lock({ returnTo: 'settings' });
            else {
                S.saveSession({ locked: true, returnTo: 'settings' });
                F.go('mobile-settings-detail.html', { view: 'lock' });
            }
        }
        if (
            event.target.closest('[data-settings-support]') &&
            ['support-error', 'support-unavailable'].includes(F.scenario())
        ) {
            event.preventDefault();
            F.go('mobile-settings-detail.html', { view: 'support' });
        }
    });
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['accounts', 'session', 'network'].includes(event.detail?.type)) render();
    });
    render();
})();
