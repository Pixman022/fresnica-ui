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
            featured: false,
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
            `<span class="fc-tag">${e(t('dapps.website.unreviewed'))}</span><h3 class="fc-origin-title">${e(url.origin)}</h3><div class="fc-code">${e(url.href)}</div>${C.note(t('dapps.website.trustBoundary'))}${['browser-unavailable', 'fex-browser-unavailable'].includes(F.scenario()) ? C.note(t('dapps.browser.androidUnavailable'), 'warning') : C.button('inside', t('dapps.website.openInApp'))}${C.button('outside', opening ? t('dapps.website.opening') : t('dapps.website.confirm'), 'quiet', opening)}${C.button('cancel', t('dapps.website.cancel'), 'quiet')}`;
        prompt = C.sheet({
            title: () => t('dapps.website.preview'),
            body: body,
            onAction(action) {
                if (action === 'cancel') prompt.close();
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
            title: () => t('dapps.website.customTitle'),
            body: () =>
                C.note(t('dapps.website.customNotice')) +
                C.field('fc-website', t('dapps.website.input'), '', 'url', t('dapps.website.placeholder')) +
                C.button('review', t('dapps.website.preview')) +
                C.button('cancel', t('dapps.website.cancel'), 'quiet'),
            onAction(action) {
                if (action === 'cancel') prompt.close();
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
        return `<div class="${featured ? 'fc-featured-grid' : 'fc-card'}">${items.map((item) => `<button type="button" class="${featured ? 'fc-featured-app' : 'fc-row fc-dapp-row'}" data-c-action="app:${item.id}"${opening ? ' disabled' : ''}><span class="fc-app-icon ${item.id}" aria-hidden="true">${item.initials}</span><span class="fc-row-copy"><strong>${e(item.name)}</strong><small>${e(tx(...item.description))}</small>${featured ? '' : `<small>${e(new URL(item.url).hostname)}</small>`}</span>${featured ? '' : C.icon('next')}</button>`).join('')}</div>`;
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
                recentStrip()
            );
        const matches = catalog().filter(
            (x) =>
                (category === 'all' || x.category === category) &&
                (!search ||
                    `${x.name} ${x.description.join(' ')} ${x.url}`.toLowerCase().includes(search.toLowerCase()))
        );
        const featured = matches.filter((x) => x.featured);
        const notice = ['cached', 'stale'].includes(phase)
            ? C.note(t(`dapps.catalog.${phase}`), 'warning') +
              C.button('retry', t('dapps.catalog.retry'), 'quiet small')
            : '';
        if (!matches.length)
            return (
                controls +
                notice +
                recentStrip() +
                `<div class="fc-empty">${C.icon('search')}<div>${e(t(catalog().length ? 'dapps.catalog.noMatch' : 'dapps.catalog.empty'))}</div></div>`
            );
        return (
            controls +
            notice +
            (featured.length
                ? `<h2 class="fc-section">${e(t('dapps.catalog.featured'))}</h2>${appRows(featured, true)}`
                : '') +
            recentStrip() +
            `<h2 class="fc-section">${e(t('dapps.catalog.allApps'))}</h2>` +
            appRows(matches)
        );
    }
    function recent() {
        if (recentUnavailable())
            return (
                C.note(t('dapps.website.recentUnavailable'), 'error') +
                C.button('retry-recent', t('dapps.catalog.retry'), 'quiet')
            );
        const items = recentRecords();
        return (
            C.note(t('dapps.website.recentNotice')) +
            (items.length
                ? `<div class="fc-card">${items.map((x, index) => `<div class="fc-recent-row"><button type="button" class="fc-row" data-c-action="recent:${index}"${opening ? ' disabled' : ''}><span class="fc-app-icon">${C.icon('history')}</span><span class="fc-row-copy"><strong>${e(catalog().filter((c) => new URL(c.url).origin === x.origin).length === 1 ? catalog().find((c) => new URL(c.url).origin === x.origin).name : x.origin)}</strong><small>${e(x.origin)}</small></span></button><button type="button" class="fc-icon-button" data-c-action="remove:${index}" aria-label="${e(t('dapps.website.recentRemoveLabel', { origin: x.origin }))}"${opening ? ' disabled' : ''}>${C.icon('trash')}</button></div>`).join('')}</div>${C.button('clear-recent', t('dapps.website.recentClear'), 'quiet', opening)}`
                : `<div class="fc-empty">${C.icon('history')}<div>${e(t('dapps.website.recentEmpty'))}</div></div>`)
        );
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
        let prompt;
        prompt = C.sheet({
            title: () => t('dapps.website.recentClearTitle'),
            body: () =>
                C.note(t('dapps.website.recentClearNotice')) +
                C.button('clear', t('dapps.website.recentClearConfirm'), 'danger') +
                C.button('keep', t('dapps.website.recentClearCancel'), 'quiet'),
            onAction(a) {
                if (a === 'keep') prompt.close();
                if (a === 'clear') {
                    if (!S.saveRecent(S.recent().filter((x) => x.networkId !== S.network())))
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
        const prompt = C.sheet({
            title,
            body: recent,
            onAction(action) {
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
        header.innerHTML = `<h1 class="gallery-screen-title">${e(t('nav.dapps'))}</h1><button type="button" class="fc-icon-button" data-c-open-url aria-label="${e(t('dapps.website.customTitle'))}">${C.icon('plus')}</button>`;
        host.innerHTML = directory() + (error ? C.note(error, 'error') : '');
        if (focus) {
            const input = host.querySelector('#fc-search');
            input?.focus();
        }
    }
    phone.addEventListener('click', (event) => {
        if (event.target.closest('[data-c-open-url]')) customWebsite();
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
        if (action === 'app') {
            const item = entries.find((x) => x.id === arg);
            if (!item) return;
            const url = new URL(item.url);
            if (phase === 'ready') launchInApp(url, item, true);
            else reviewWebsite(url, item);
        }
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
        if (['network', 'recent'].includes(event.detail?.type)) render();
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
