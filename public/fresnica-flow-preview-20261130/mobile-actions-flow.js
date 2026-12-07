/* Native main-tab destinations and the transient Actions sheet. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState;
    if (!F || !S) return;
    const { t, esc: e } = F;
    const showFex = () =>
        !!S.activeAccount() && ['zh', 'zh-TW'].includes(F.locale()) && (S.settings().activityFexShortcut ?? true);
    const phone = () => document.querySelector('.home11-phone');
    const paths = {
        close: '<path d="m6 6 12 12M18 6 6 18"/>',
        swap: '<path d="m8 3-4 4 4 4M4 7h16m-4 14 4-4-4-4m4 4H4"/>',
        history: '<path d="M3 4v6h6M4 10a8 8 0 1 1 0 5M12 7v5l3 2"/>',
        scan: '<path d="M4 8V4h4m8 0h4v4m0 8v4h-4M8 20H4v-4m3-4h10"/>',
        arrow: '<path d="m9 6 6 6-6 6"/>',
        globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18"/>',
    };
    const icon = (name) =>
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.globe}</svg>`;
    const appAvatar = (origin, initial) => {
        const hostname = new URL(origin).hostname.replace(/^www\./, '');
        const tone =
            {
                'orbit.example': 'primary',
                'nova.example': 'orange',
                'atlas.example': 'purple',
                'tools.example': 'blue',
            }[hostname] ||
            ['blue', 'purple', 'orange'][Array.from(hostname).reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3];
        return `<span class="actions-flow-avatar" data-avatar-tone="${tone}" aria-hidden="true">${e(initial || hostname.slice(0, 2).toUpperCase())}</span>`;
    };
    const destinations = [
        { file: 'mobile-demo-1-1.html', key: 'nav.home' },
        { file: 'mobile-activity.html', key: 'nav.activity' },
        { file: 'mobile-dapps.html', key: 'nav.dapps' },
        { file: 'mobile-settings.html', key: 'nav.settings' },
    ];
    function updateNav() {
        const tabs = phone()?.querySelector('.phone-tabs');
        if (!tabs) return;
        const current = location.pathname.split('/').pop();
        tabs.querySelectorAll('.home11-nav-item').forEach((node, index) => {
            const destination = destinations[index];
            if (!destination) return;
            let link = node;
            if (node.tagName !== 'A') {
                link = document.createElement('a');
                link.className = node.className;
                link.innerHTML = node.innerHTML;
                node.replaceWith(link);
            }
            const fex = index === 1 && showFex();
            const label = t(fex ? 'nav.fex' : destination.key),
                svg = link.querySelector('svg');
            if (svg) {
                svg.remove();
                link.replaceChildren(svg, document.createTextNode(label));
            } else link.textContent = label;
            link.href = './' + (fex ? 'mobile-dapps.html?openFex=1' : destination.file);
            link.dataset.flowTab = fex ? 'fex' : destination.key.slice(4);
            link.setAttribute('aria-label', label);
            link.classList.toggle('is-current', !fex && current === destination.file);
            if (!fex && current === destination.file) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        const trigger = tabs.querySelector('.home11-action-trigger');
        if (trigger) {
            trigger.querySelector('.home11-action-label').textContent = t('nav.actions');
            trigger.setAttribute('aria-label', t('nav.actions'));
            trigger.setAttribute('aria-controls', 'document-actions-panel');
            trigger.disabled = !S.activeAccount();
            const image = trigger.querySelector('img');
            if (image) {
                image.src = './Fresnica-logo-actions.svg';
                image.alt = '';
            }
        }
        phone()
            .querySelectorAll('.home11-action-overlay')
            .forEach((node) => node.remove());
    }
    let active = null,
        catalogRetry = false,
        recentRetry = false;
    const capabilities = () => {
        if (window.FresnicaWallet) return window.FresnicaWallet.capabilities();
        const account = S.activeAccount(),
            scenario = F.scenario();
        const readOnly =
            !account || account.canSign === false || ['readonly', 'read-only', 'watch-only'].includes(scenario);
        const inactive = account?.active === false || scenario === 'inactive';
        const checking = ['loading', 'stale', 'offline'].includes(scenario);
        const unavailable =
            ['unavailable', 'error', 'contract', 'unsupported-account'].includes(scenario) ||
            account?.identityKind === 'contract';
        return {
            canSwap: !readOnly && !inactive && !checking && !unavailable,
            reasonKey: readOnly
                ? 'nav.accountReadOnly'
                : inactive
                  ? 'nav.accountInactive'
                  : checking
                    ? 'nav.accountChecking'
                    : unavailable
                      ? 'nav.accountUnavailable'
                      : '',
        };
    };
    function open() {
        if (!S.activeAccount() || S.session().locked || active) return;
        const root = phone(),
            captured = F.contextKey(),
            previous = document.activeElement,
            controller = new AbortController();
        const overlay = document.createElement('div');
        overlay.className = 'flow-overlay actions-flow-overlay';
        overlay.dataset.flowCopy = '';
        let closed = false,
            dragStart = null;
        const close = () => {
            if (closed) return;
            closed = true;
            controller.abort();
            overlay.remove();
            active = null;
            root.querySelector('.home11-action-trigger')?.setAttribute('aria-expanded', 'false');
            if (previous?.isConnected) previous.focus();
        };
        const valid = () => captured === F.contextKey() && !S.session().locked && !document.hidden;
        function render() {
            const caps = capabilities(),
                scenario = F.scenario(),
                recent = S.recent()
                    .filter((item) => item.networkId === S.network())
                    .sort((a, b) => b.openedAt - a.openedAt)
                    .slice(0, 4);
            const recentFailed = scenario === 'recent-load-failed' && !recentRetry;
            const phase = catalogRetry
                ? 'ready'
                : ['loading', 'offline', 'error', 'unavailable', 'cached', 'stale', 'empty'].find(
                      (value) => scenario === 'catalog-' + value
                  ) || 'ready';
            const button = (action, label, css = '') =>
                `<button type="button" class="flow-button ${css}" data-actions-action="${action}">${e(label)}</button>`;
            const apps = [
                { name: 'Orbit Swap', origin: 'https://orbit.example/swap', initial: 'O' },
                ...(S.network() === 'mainnet'
                    ? [{ name: 'Nova Payments', origin: 'https://nova.example/pay', initial: 'N' }]
                    : []),
                { name: 'Atlas Pools', origin: 'https://atlas.example/pools', initial: 'A' },
                ...(S.network() === 'mainnet'
                    ? [{ name: 'Stellar Tools', origin: 'https://tools.example/stellar', initial: 'S' }]
                    : []),
            ];
            const recentContent =
                recent.length || recentFailed
                    ? `<section><h3>${e(t('dapps.catalog.recent'))}</h3>${recentFailed ? `<p class="flow-copy">${e(t('dapps.website.recentUnavailable'))}</p>${button('retry-recent', t('dapps.catalog.retry'))}` : `<div class="actions-flow-recent">${recent.map((item, index) => `<button type="button" data-actions-action="recent:${index}" aria-label="${e(item.origin)}">${appAvatar(item.origin)}<strong>${e(new URL(item.origin).hostname)}</strong></button>`).join('')}</div>`}</section>`
                    : '';
            let suggestions = '';
            if (phase !== 'empty') {
                const status = ['loading', 'offline', 'error', 'unavailable'].includes(phase);
                suggestions = `<section><h3>${e(t('actions.suggestions'))}</h3>${status ? `<p class="flow-copy" role="status">${e(t('dapps.catalog.' + phase))}</p>${phase !== 'loading' ? button('retry-catalog', t('dapps.catalog.retry')) : ''}` : `${['cached', 'stale'].includes(phase) ? `<p class="flow-copy">${e(t('dapps.catalog.' + phase))}</p>${button('retry-catalog', t('dapps.catalog.retry'))}` : ''}<div class="actions-flow-suggestions">${apps.map((item, index) => `<button type="button" data-actions-action="suggestion:${index}">${appAvatar(item.origin, item.initial)}<strong title="${e(item.name)}">${e(item.name)}</strong></button>`).join('')}</div>`}</section>`;
            }
            const reason =
                caps.reasonKey === 'nav.accountReadOnly'
                    ? F.tx('Cannot sign', '无法签名', '無法簽名')
                    : t(caps.reasonKey || 'nav.accountUnavailable');
            overlay.innerHTML = `<section id="document-actions-panel" class="flow-sheet actions-flow-sheet" role="dialog" aria-modal="true" aria-labelledby="document-actions-heading"><button type="button" class="actions-drag-handle" aria-label="${e(t('nav.actionsDragClose'))}" data-actions-handle><span></span></button><div class="flow-sheet-heading"><h2 id="document-actions-heading">${e(t('nav.actions'))}</h2><button class="flow-icon-button" type="button" data-actions-action="close" aria-label="${e(t('nav.actionsClose'))}">${icon('close')}</button></div>${suggestions}${recentContent}<section><h3>${e(t('nav.quickActions'))}</h3><div class="actions-flow-quick"><button type="button" data-actions-action="swap"${caps.canSwap ? '' : ' disabled'}>${icon('swap')}<span class="actions-flow-quick-copy"><strong>${e(t('nav.swap'))}</strong>${caps.canSwap ? '' : `<small>${e(reason)}</small>`}</span></button>${showFex() ? `<button type="button" data-actions-action="activity">${icon('history')}<span class="actions-flow-quick-copy"><strong>${e(t('nav.activity'))}</strong></span></button>` : ''}</div><button type="button" class="actions-flow-scan" data-actions-action="scan">${icon('scan')}<strong>${e(t('actions.scan'))}</strong></button></section></section>`;
            overlay.dataset.recentOrigins = JSON.stringify(recent.map((item) => item.origin));
            overlay.dataset.suggestionUrls = JSON.stringify(apps.map((item) => item.origin));
        }
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) {
                close();
                return;
            }
            const target = event.target.closest('[data-actions-action]');
            if (!target || target.disabled) return;
            const [action, value] = target.dataset.actionsAction.split(':');
            if (action === 'close') {
                close();
                return;
            }
            if (!valid()) {
                close();
                return;
            }
            if (action === 'swap' && capabilities().canSwap) {
                close();
                F.go('mobile-swap.html', { entry: 'actions' });
            }
            if (action === 'activity' && showFex()) {
                close();
                F.go('mobile-activity.html');
            }
            if (action === 'scan') {
                close();
                F.go('mobile-request.html', { view: 'scan', from: 'actions' });
            }
            if (action === 'recent' || action === 'suggestion') {
                const values = JSON.parse(overlay.dataset[action === 'recent' ? 'recentOrigins' : 'suggestionUrls']);
                const url = values[Number(value)];
                if (url) {
                    close();
                    F.go('mobile-dapps.html', { scannedUrl: url });
                }
            }
            if (action === 'retry-recent') {
                recentRetry = true;
                render();
            }
            if (action === 'retry-catalog') {
                catalogRetry = true;
                render();
            }
        });
        overlay.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close();
            }
            if (event.key !== 'Tab') return;
            const items = [...overlay.querySelectorAll('button:not(:disabled)')],
                first = items[0],
                last = items.at(-1);
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
        overlay.addEventListener('pointerdown', (event) => {
            if (event.target.closest('[data-actions-handle]')) dragStart = event.clientY;
        });
        overlay.addEventListener('pointerup', (event) => {
            if (dragStart !== null && event.clientY - dragStart > 48) close();
            dragStart = null;
        });
        window.addEventListener(
            'fresnica-flow-20261130:state',
            () => {
                if (!valid()) close();
                else render();
            },
            { signal: controller.signal }
        );
        document.addEventListener(
            'visibilitychange',
            () => {
                if (document.hidden) close();
            },
            { signal: controller.signal }
        );
        window.addEventListener('fresnica-flow-20261130:language-change', render, { signal: controller.signal });
        render();
        root.append(overlay);
        root.querySelector('.home11-action-trigger')?.setAttribute('aria-expanded', 'true');
        overlay.querySelector('[data-actions-action="close"]')?.focus();
        active = { close };
    }
    document.addEventListener(
        'click',
        (event) => {
            if (event.target.closest('.home11-action-trigger')) {
                event.preventDefault();
                event.stopImmediatePropagation();
                open();
            }
            if (active && event.target.closest('[data-flow-tab]')) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        },
        true
    );
    window.addEventListener('fresnica-flow-20261130:language-change', updateNav);
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['settings', 'accounts', 'active-account', 'network', 'session'].includes(event.detail?.type)) updateNav();
    });
    window.FresnicaActions = Object.freeze({ open, showFex, updateNav });
    updateNav();
    if (new URLSearchParams(location.search).get('panel') === 'actions') open();
})();
