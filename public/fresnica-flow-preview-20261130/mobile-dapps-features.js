/* Network-scoped catalog and recent website flows. Catalog entries are controlled fixtures. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        C = window.FresnicaC;
    const phone = document.querySelector('.gallery-dapps-enhanced');
    if (!F || !S || !C || !phone) return;
    const { t, tx, esc: e } = F,
        host = phone.querySelector('.home11-scroll'),
        header = phone.querySelector('.phone-header');
    host.classList.add('flow-c', 'fc-dapps');
    host.dataset.flowCopy = '';
    header.dataset.flowCopy = '';
    const query = new URLSearchParams(location.search);
    let search = '',
        category = 'all',
        error = '',
        opening = false;
    const initial = F.scenario();
    let phase =
        ['offline', 'loading', 'unavailable', 'error', 'stale', 'cached', 'empty'].find(
            (value) => initial === `catalog-${value}`
        ) || 'ready';
    let interfaceSample = initial === 'catalog-unavailable-dev';
    if (interfaceSample) phase = 'unavailable';
    const entries = [
        {
            id: 'orbit',
            name: 'Orbit Swap',
            url: 'https://orbit.example/swap',
            category: 'defi',
            featured: true,
            initials: 'O',
            description: ['Explore Stellar asset swaps.', '探索 Stellar 资产兑换。'],
            networks: ['mainnet', 'testnet'],
        },
        {
            id: 'atlas',
            name: 'Atlas Pools',
            url: 'https://atlas.example/pools',
            category: 'defi',
            featured: true,
            initials: 'A',
            description: ['Browse liquidity pools and positions.', '查看流动性池与持仓。'],
            networks: ['mainnet', 'testnet'],
        },
        {
            id: 'nova',
            name: 'Nova Payments',
            url: 'https://nova.example/pay',
            category: 'payments',
            featured: true,
            initials: 'N',
            description: ['Send and receive on Stellar.', '通过 Stellar 付款和收款。'],
            networks: ['mainnet'],
        },
        {
            id: 'tools',
            name: 'Stellar Tools',
            url: 'https://tools.example/stellar',
            category: 'defi',
            featured: true,
            initials: 'S',
            description: ['Explore Stellar tools.', '探索 Stellar 工具。'],
            networks: ['mainnet'],
        },
    ];
    const catalog = () => (phase === 'empty' ? [] : entries.filter((x) => x.networks.includes(S.network())));
    const categories = () => [
        { id: 'all', name: t('dapps.catalog.all') },
        { id: 'defi', name: 'DeFi' },
        { id: 'payments', name: tx('Payments', '支付', '付款') },
    ];
    const validWebsite = (value) => C.publicWebsite(value, { promoteBareDomain: true, allowHash: false });
    function remember(url, catalogId) {
        if (F.scenario() === 'recent-save-failed') {
            error = t('dapps.website.recentUnavailable');
            S.set('recentFailure', true);
            return false;
        }
        const records = S.recent().filter((x) => !(x.networkId === S.network() && x.origin === url.origin));
        records.unshift({
            origin: url.origin,
            url: url.href,
            networkId: S.network(),
            openedAt: Date.now(),
            ...(catalogId ? { catalogId } : {}),
        });
        if (!S.saveRecent(records)) {
            error = t('dapps.website.recentUnavailable');
            S.set('recentFailure', true);
            return false;
        }
        S.set('recentFailure', false);
        return true;
    }
    function launchInApp(url, item, fresh = false) {
        if (opening) return;
        if (F.scenario() === 'browser-unavailable') {
            reviewWebsite(url, item);
            return;
        }
        opening = true;
        remember(url, item?.id);
        const catalogInfo = item ? { id: item.id, name: item.name, url: item.url, networks: item.networks } : null;
        S.set('dappLaunch', {
            origin: url.origin,
            url: url.href,
            catalog: catalogInfo,
            contextKey: F.contextKey(),
            createdAt: Date.now(),
            autoRead: !!fresh,
        });
        F.go('mobile-dapp-browser.html', { url: url.href, ...(item ? { catalog: item.id } : {}) });
    }
    function reviewWebsite(url, item) {
        let prompt;
        const body = () =>
            `<div class="fc-website-review-identity"><span class="fc-app-icon">${C.icon('globe')}</span><h3 class="fc-origin-title">${e(url.hostname)}</h3><div class="fc-website-review-url">${e(url.href)}</div></div>${C.note(t('dapps.website.reviewNotice'))}${['browser-unavailable', 'fex-browser-unavailable'].includes(F.scenario()) ? C.note(t('dapps.browser.androidUnavailable'), 'warning') : C.button('inside', t('dapps.website.openInAppShort'))}${C.button('outside', opening ? t('dapps.website.opening') : t('dapps.website.confirm'), 'quiet', opening)}`;
        prompt = C.sheet({
            title: () => t('dapps.website.unreviewed'),
            body: body,
            onAction(action) {
                if (action === 'inside') {
                    prompt.close('complete');
                    launchInApp(url, item, false);
                }
                if (action === 'outside') {
                    if (opening) return;
                    opening = true;
                    prompt.busy(true);
                    // Keep the browser handoff in the user's click activation.
                    if (!F.openExternal(url.href)) {
                        opening = false;
                        prompt.busy(false);
                        prompt.error(() => t('dapps.website.failed'));
                        return;
                    }
                    remember(url, item?.id);
                    prompt.close('complete');
                    render();
                }
            },
            onClose() {
                opening = false;
            },
        });
    }
    function customWebsite() {
        let prompt;
        prompt = C.sheet({
            title: () => tx('Open website', '打开网站', '開啟網站'),
            body: () =>
                `<div class="fc-website-entry">${C.icon('globe')}<input id="fc-website" type="url" autocomplete="off" spellcheck="false" aria-label="${e(t('dapps.website.input'))}" placeholder="${e(t('dapps.website.placeholder'))}"><button class="fc-icon-button" type="button" data-c-action="paste-url" aria-label="${e(tx('Paste', '粘贴', '貼上'))}">${C.icon('clipboard')}</button></div>` +
                C.button('review', t('dapps.website.openInAppShort')),
            async onAction(action) {
                if (action === 'paste-url') {
                    try {
                        const value = await navigator.clipboard.readText();
                        const input = prompt.el.querySelector('#fc-website');
                        if (prompt.el.isConnected && input) input.value = value;
                    } catch {
                        if (prompt.el.isConnected)
                            prompt.error(() =>
                                tx('Paste the address manually.', '请手动粘贴网址。', '請手動貼上網址。')
                            );
                    }
                    return;
                }
                if (action !== 'review') return;
                const url = validWebsite(prompt.el.querySelector('#fc-website').value);
                if (!url) {
                    prompt.error(() => t('dapps.website.invalid'));
                    return;
                }
                prompt.close('complete');
                reviewWebsite(url);
            },
        });
    }
    function appRows(items, featured = false) {
        return `<div class="${featured ? `fc-featured-grid${items.length < 3 ? ' is-short' : ''}` : 'fc-card'}">${items.map((item) => `<button type="button" class="${featured ? 'fc-featured-app' : 'fc-row fc-dapp-row'}" data-c-action="app:${item.id}"${opening ? ' disabled' : ''}><span class="fc-app-icon ${item.id}" aria-hidden="true">${item.initials}</span><span class="fc-row-copy"><strong>${e(item.name)}</strong><small>${e(tx(...item.description))}</small>${featured ? '' : `<small>${e(new URL(item.url).hostname)}</small>`}</span>${featured ? '' : C.icon('next')}</button>`).join('')}</div>`;
    }
    const recentRecords = () =>
        S.recent()
            .filter((x) => x.networkId === S.network())
            .sort((a, b) => b.openedAt - a.openedAt);
    const recentUnavailable = () =>
        (F.scenario() === 'recent-load-failed' && !S.get('recentRetry', false)) || S.get('recentFailure', false);
    function recentStrip() {
        const items = recentRecords();
        const unavailable = recentUnavailable();
        const heading = `<div class="fc-recent-heading"><h2 class="fc-section">${e(t('dapps.catalog.recent'))}</h2>${!unavailable && items.length ? `<button type="button" class="fc-recent-manage" data-c-action="manage-recent"${opening ? ' disabled' : ''}>${e(t('dapps.website.recentManage'))}</button>` : ''}</div>`;
        if (unavailable)
            return (
                heading +
                C.note(t('dapps.website.recentUnavailable'), 'error') +
                C.button('retry-recent', t('dapps.catalog.retry'), 'quiet')
            );
        if (!items.length) return heading + `<p class="fc-recent-empty">${e(t('dapps.website.recentEmpty'))}</p>`;
        const cards = items
            .map((item, index) => {
                const matches = catalog().filter((entry) => new URL(entry.url).origin === item.origin);
                const entry = matches.length === 1 ? matches[0] : null;
                const hostname = new URL(item.origin).hostname;
                return `<button type="button" class="fc-recent-app" data-c-action="recent:${index}" aria-label="${e(item.origin)}"${opening ? ' disabled' : ''}><span class="fc-app-icon${entry ? ' ' + entry.id : ''}" aria-hidden="true">${e(entry?.initials || hostname.slice(0, 2).toUpperCase())}</span><strong>${e(entry?.name || hostname)}</strong></button>`;
            })
            .join('');
        return heading + `<div class="fc-recent-strip">${cards}</div>`;
    }
    const myAppsTitle = () => tx('My apps', '我的应用', '我的應用');
    const popularTitle = () => tx('Popular apps', '热门应用', '熱門應用');
    const savedApps = () => S.get('my-dapps', []).filter((item) => item.networkId === S.network());
    const savedName = (item) =>
        catalog().find((entry) => new URL(entry.url).origin === item.origin)?.name || new URL(item.url).hostname;
    const saveError = () => tx('Unable to save apps.', '无法保存应用。', '無法儲存應用。');
    function myApps() {
        const items = savedApps();
        const heading = `<div class="fc-recent-heading"><h2 class="fc-section">${e(myAppsTitle())}</h2>${items.length ? `<button type="button" class="fc-recent-manage" data-c-action="manage-apps">${e(t('dapps.website.recentManage'))}</button>` : ''}</div>`;
        const cards = items
            .map(
                (item, index) =>
                    `<button type="button" class="fc-recent-app" data-c-action="saved:${index}" aria-label="${e(item.url)}"><span class="fc-app-icon">${e(savedName(item).slice(0, 2).toUpperCase())}</span><strong>${e(savedName(item))}</strong></button>`
            )
            .join('');
        return (
            heading +
            `<div class="fc-recent-strip fc-my-apps">${cards}<button type="button" class="fc-recent-app" data-c-action="add-app"><span class="fc-app-icon fc-add-app-icon">${C.icon('plus')}</span><strong>${e(tx('Add', '添加', '新增'))}</strong></button></div>`
        );
    }
    function addSavedApp() {
        const networkId = S.network();
        const prompt = C.sheet({
            title: () => tx('Add app', '添加应用', '新增應用'),
            body: () =>
                C.field('fc-saved-url', t('dapps.website.input'), '', 'url', t('dapps.website.placeholder')) +
                C.button('save-app', tx('Add', '添加', '新增')),
            onAction(action) {
                if (action !== 'save-app') return;
                if (networkId !== S.network()) {
                    prompt.close();
                    return;
                }
                const url = validWebsite(prompt.el.querySelector('#fc-saved-url').value);
                if (!url) {
                    prompt.error(() => t('dapps.website.invalid'));
                    return;
                }
                const items = S.get('my-dapps', []);
                if (
                    !items.some((item) => item.networkId === networkId && item.url === url.href) &&
                    !S.set('my-dapps', [...items, { origin: url.origin, url: url.href, networkId }])
                ) {
                    prompt.error(saveError);
                    return;
                }
                prompt.close('complete');
                render();
            },
        });
    }
    function openSavedApp(index) {
        const item = savedApps()[Number(index)];
        const url = item && validWebsite(item.url);
        if (url) reviewWebsite(url);
    }
    function manageSavedApps() {
        const networkId = S.network();
        const title = myAppsTitle;
        const body = () => {
            const items = savedApps();
            return items.length
                ? `<div class="fc-card">${items.map((item, index) => `<div class="fc-recent-row"><button type="button" class="fc-row" data-c-action="saved:${index}"><span class="fc-app-icon">${e(savedName(item).slice(0, 2).toUpperCase())}</span><span class="fc-row-copy"><strong>${e(savedName(item))}</strong><small>${e(item.url)}</small></span></button><button type="button" class="fc-icon-button" data-c-action="remove-app:${index}" aria-label="${e(tx('Remove', '移除', '移除') + ' ' + savedName(item))}">${C.icon('trash')}</button></div>`).join('')}</div>`
                : `<div class="fc-empty">${e(tx('No saved apps', '暂无应用', '暫無應用'))}</div>`;
        };
        const prompt = C.sheet({
            title,
            body,
            onAction(action) {
                if (networkId !== S.network()) {
                    prompt.close();
                    return;
                }
                const [kind, index] = action.split(':');
                if (kind === 'saved') {
                    prompt.close();
                    openSavedApp(index);
                } else if (kind === 'remove-app') {
                    const item = savedApps()[Number(index)];
                    if (!item) return;
                    const items = S.get('my-dapps', []);
                    if (
                        !S.set(
                            'my-dapps',
                            items.filter((row) => row.networkId !== networkId || row.url !== item.url)
                        )
                    )
                        prompt.error(saveError);
                    else prompt.update(title, body);
                }
            },
        });
    }
    const matchedCatalog = () =>
        catalog().filter(
            (x) =>
                (category === 'all' || x.category === category) &&
                (!search ||
                    `${x.name} ${x.description.join(' ')} ${x.url}`.toLowerCase().includes(search.toLowerCase()))
        );
    function openCatalogApp(id) {
        const item = catalog().find((entry) => entry.id === id);
        if (!item) return;
        const url = new URL(item.url);
        if (phase === 'ready') launchInApp(url, item, true);
        else reviewWebsite(url, item);
    }
    function openMore() {
        const networkId = S.network();
        const body = () =>
            `<label class="fc-dapp-search">${C.icon('search')}<input id="fc-more-search" type="search" aria-label="${e(t('dapps.catalog.search'))}" placeholder="${e(t('dapps.catalog.search'))}"></label>` +
            appRows(matchedCatalog());
        const prompt = C.sheet({
            title: popularTitle,
            body,
            onAction(action) {
                if (networkId !== S.network()) {
                    prompt.close();
                    return;
                }
                const [kind, id] = action.split(':');
                if (kind !== 'app') return;
                prompt.close();
                openCatalogApp(id);
            },
        });
        prompt.el.addEventListener('input', (event) => {
            if (event.target.id !== 'fc-more-search') return;
            const value = event.target.value.trim().toLowerCase();
            prompt.el.querySelectorAll('.fc-dapp-row').forEach((row) => {
                row.hidden = !row.textContent.toLowerCase().includes(value);
            });
        });
    }
    function directory() {
        const controls = `<label class="fc-dapp-search" for="fc-search">${C.icon('search')}<input id="fc-search" type="search" value="${e(search)}" aria-label="${e(t('dapps.catalog.search'))}" placeholder="${e(t('dapps.catalog.search'))}"></label><div class="fc-categories" aria-label="${e(t('dapps.catalog.all'))}">${categories()
            .map(
                (x) =>
                    `<button type="button" data-c-action="category:${x.id}" aria-pressed="${category === x.id}">${e(x.name)}</button>`
            )
            .join('')}</div>`;
        if (['offline', 'loading', 'unavailable', 'error'].includes(phase))
            return (
                controls +
                `<div class="fc-empty">${phase === 'loading' ? '<span class="fc-spinner" aria-hidden="true"></span>' : C.icon('globe')}<div>${e(t(`dapps.catalog.${phase}`))}</div></div>` +
                (['loading', 'unavailable'].includes(phase)
                    ? ''
                    : C.button('retry', t('dapps.catalog.retry'), 'quiet')) +
                (interfaceSample
                    ? C.note(t('dapps.catalog.previewNotice')) +
                      `<div class="fc-card">${C.row(t('dapps.catalog.sample.directory.title'), t('dapps.catalog.sample.directory.body'))}${C.row(t('dapps.catalog.sample.tools.title'), t('dapps.catalog.sample.tools.body'))}</div>` +
                      C.button('clear-sample', t('dapps.catalog.previewClear'), 'quiet')
                    : '') +
                myApps() +
                recentStrip()
            );
        const matches = matchedCatalog();
        const featured = matches.filter((x) => x.featured);
        const notice = ['cached', 'stale'].includes(phase)
            ? C.note(t(`dapps.catalog.${phase}`), 'warning') +
              C.button('retry', t('dapps.catalog.retry'), 'quiet small')
            : '';
        if (!matches.length)
            return (
                controls +
                notice +
                myApps() +
                recentStrip() +
                `<div class="fc-empty">${C.icon('search')}<div>${e(t(catalog().length ? 'dapps.catalog.noMatch' : 'dapps.catalog.empty'))}</div></div>`
            );
        return (
            controls +
            notice +
            `<div class="fc-recent-heading fc-popular-heading"><h2 class="fc-section">${e(popularTitle())}</h2><button type="button" class="fc-recent-manage" data-c-action="more-apps">${e(tx('More', '更多', '更多'))}</button></div>` +
            appRows(featured.length ? featured : matches, true) +
            myApps() +
            recentStrip()
        );
    }
    function recent() {
        if (recentUnavailable())
            return (
                C.note(t('dapps.website.recentUnavailable'), 'error') +
                C.button('retry-recent', t('dapps.catalog.retry'), 'quiet')
            );
        const items = recentRecords();
        if (!items.length)
            return `<div class="fc-empty">${C.icon('history')}<div>${e(t('dapps.website.recentEmpty'))}</div></div>`;
        const rows = items
            .map((item, index) => {
                const entry = catalog().find((app) => new URL(app.url).origin === item.origin);
                const hostname = new URL(item.origin).hostname;
                return `<div class="fc-recent-row"><button type="button" class="fc-row" data-c-action="recent:${index}"${opening ? ' disabled' : ''}><span class="fc-app-icon${entry ? ' ' + entry.id : ''}">${e(entry?.initials || hostname.slice(0, 2).toUpperCase())}</span><span class="fc-row-copy"><strong>${e(entry?.name || hostname)}</strong><small>${e(hostname)}</small></span></button><button type="button" class="fc-icon-button" data-c-action="remove:${index}" aria-label="${e(t('dapps.website.recentRemoveLabel', { origin: item.origin }))}"${opening ? ' disabled' : ''}>${C.icon('trash')}</button></div>`;
            })
            .join('');
        return `<div class="fc-card">${rows}</div>${C.button('clear-recent', t('dapps.website.recentClear'), 'danger fc-clear-history', opening)}`;
    }
    function openRecent(index) {
        const item = recentRecords()[Number(index)];
        const url = item && validWebsite(item.url || item.origin);
        if (url) reviewWebsite(url);
    }
    function retryRecent() {
        S.set('recentRetry', true);
        S.set('recentFailure', false);
        error = '';
        render();
    }
    function confirmClearRecent() {
        const networkId = S.network();
        let prompt;
        prompt = C.sheet({
            showClose: false,
            title: () => t('dapps.website.recentClearTitle'),
            body: () =>
                C.note(
                    tx(
                        'Only recent visits on this network will be cleared. Saved apps and wallet permissions are unchanged.',
                        '仅清空当前网络的访问记录，不影响我的应用及钱包连接权限。',
                        '只清除目前網路的瀏覽記錄，不影響我的應用及錢包連線權限。'
                    )
                ) +
                '<div class="fc-history-confirm-actions">' +
                C.button('keep', t('common.cancel'), 'quiet') +
                C.button('clear', tx('Clear', '清空', '清除'), 'danger') +
                '</div>',
            onAction(a) {
                if (a === 'keep') prompt.close();
                if (a === 'clear') {
                    if (networkId !== S.network()) {
                        prompt.close();
                        return;
                    }
                    if (!S.saveRecent(S.recent().filter((x) => x.networkId !== networkId)))
                        prompt.error(() => t('dapps.website.recentUnavailable'));
                    else {
                        prompt.close('complete');
                        render();
                    }
                }
            },
        });
    }
    function manageRecent() {
        const title = () => t('dapps.catalog.recent');
        const networkId = S.network();
        const prompt = C.sheet({
            title,
            body: recent,
            onAction(action) {
                if (networkId !== S.network()) {
                    prompt.close();
                    return;
                }
                const [kind, index] = action.split(':');
                if (kind === 'recent') {
                    prompt.close();
                    openRecent(index);
                }
                if (kind === 'remove') {
                    const item = recentRecords()[Number(index)];
                    if (!item) return;
                    if (
                        !S.saveRecent(
                            S.recent().filter((x) => !(x.networkId === item.networkId && x.origin === item.origin))
                        )
                    )
                        prompt.error(() => t('dapps.website.recentUnavailable'));
                    else prompt.update(title, recent);
                }
                if (kind === 'retry-recent') {
                    retryRecent();
                    prompt.update(title, recent);
                }
                if (kind === 'clear-recent') {
                    prompt.close();
                    confirmClearRecent();
                }
            },
        });
    }
    function render() {
        const focus = document.activeElement?.id === 'fc-search';
        header.innerHTML = `<h1 class="gallery-screen-title">${e(t('nav.dapps'))}</h1><div class="fc-directory-actions"><button type="button" class="fc-icon-button" data-c-open-url aria-label="${e(t('dapps.website.customTitle'))}">${C.icon('globe')}</button><button type="button" class="fc-icon-button" data-c-open-connections aria-label="${e(t('settings.connectedDapps'))}">${C.icon('link')}</button></div>`;
        host.innerHTML = directory() + (error ? C.note(error, 'error') : '');
        if (focus) {
            const input = host.querySelector('#fc-search');
            input?.focus();
        }
    }
    phone.addEventListener('click', (event) => {
        if (event.target.closest('[data-c-open-url]')) customWebsite();
        if (event.target.closest('[data-c-open-connections]'))
            F.go('mobile-settings-detail.html', { view: 'connected-dapps' });
        const target = event.target.closest('[data-c-action]');
        if (!target || target.disabled || !host.contains(target)) return;
        const [action, arg] = target.dataset.cAction.split(':');
        if (action === 'category') {
            category = arg;
            render();
        }
        if (action === 'clear-sample') {
            interfaceSample = false;
            render();
        }
        if (action === 'retry') {
            phase = 'loading';
            render();
            setTimeout(() => {
                phase = 'ready';
                render();
            }, 450);
        }
        if (action === 'app') openCatalogApp(arg);
        if (action === 'more-apps') openMore();
        if (action === 'add-app') addSavedApp();
        if (action === 'manage-apps') manageSavedApps();
        if (action === 'saved') openSavedApp(arg);
        if (action === 'recent') openRecent(arg);
        if (action === 'manage-recent') manageRecent();
        if (action === 'retry-recent') retryRecent();
    });
    host.addEventListener('input', (event) => {
        if (event.target.id === 'fc-search') {
            search = event.target.value;
            render();
        }
    });
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['network', 'recent', 'my-dapps'].includes(event.detail?.type)) render();
    });
    window.FresnicaDapps = {
        openWebsite: (value) => {
            const url = validWebsite(value);
            if (url) reviewWebsite(url);
            else F.notify(t('dapps.website.invalid'));
        },
        validWebsite,
    };
    render();
    const scannedUrl = query.get('scannedUrl');
    if (scannedUrl) {
        const scanned = validWebsite(scannedUrl);
        if (scanned) reviewWebsite(scanned);
        else {
            error = t('dapps.website.invalid');
            render();
        }
    } else if (query.get('openFex') === '1') {
        const fixed = new URL('https://fex.fresnica.com');
        if (F.scenario() === 'fex-open-failed') {
            error = t('dapps.website.failed');
            render();
        } else if (['fex-browser-unavailable', 'browser-unavailable'].includes(F.scenario()) || !S.activeAccount())
            reviewWebsite(fixed);
        else launchInApp(fixed, null, false);
    } else if (query.get('tab') === 'recent') manageRecent();
})();
