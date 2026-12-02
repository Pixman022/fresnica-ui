/* In-app browser fixture. No iframe bridge, signing implementation, RPC or transaction submission. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        C = window.FresnicaC,
        N = window.FresnicaNetworkSheet;
    const phone = document.querySelector('.fc-browser-phone');
    if (!F || !S || !C || !N || !phone) return;
    const { t, tx, esc: e } = F,
        params = new URLSearchParams(location.search);
    const CONTRACT = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM';
    const DESTINATION = 'GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C';
    const ISSUER = window.FresnicaWallet?.issuerA || 'GBHWA4MCSOSLLRWX5D4QUGZMHVHF64EBSKR3JROW474ASGRLHRGV4VA6';
    const HASH = 'a42c90c25fb61d8e712c6c12c98f920ef1e6c4d35d9a1a0895eef5bd9f4279a0';
    const host = phone.querySelector('.home11-scroll'),
        header = phone.querySelector('.phone-header');
    [host, header].forEach((x) => (x.dataset.flowCopy = ''));
    host.classList.add('flow-c');
    const scenario = () => F.scenario();
    const urlValid = (value) => C.publicWebsite(value, { promoteBareDomain: false, allowHash: true });
    let url = urlValid(params.get('url') || 'https://orbit.example/swap');
    let history = url ? [url.href] : [],
        position = 0,
        docRevision = 0,
        context = F.contextKey(),
        readAccess = false,
        busy = false,
        invalidated = false;
    let error = '',
        result = '',
        activeRequest = null,
        activeMenu = null,
        connectPrompt = null,
        authorization = null,
        requestNumber = 0;
    let launch = S.get('dappLaunch', null);
    const directoryFixtures = {
        orbit: { id: 'orbit', name: 'Orbit Swap', url: 'https://orbit.example/swap', networks: ['mainnet', 'testnet'] },
        atlas: {
            id: 'atlas',
            name: 'Atlas Pools',
            url: 'https://atlas.example/pools',
            networks: ['mainnet', 'testnet'],
        },
        nova: { id: 'nova', name: 'Nova Payments', url: 'https://nova.example/pay', networks: ['mainnet'] },
    };
    const selectedCatalog = directoryFixtures[params.get('catalog')];
    const catalog =
        launch?.catalog && launch.origin === url?.origin
            ? launch.catalog
            : selectedCatalog && new URL(selectedCatalog.url).origin === url?.origin
              ? selectedCatalog
              : null;
    const isAndroid = params.get('platform') === 'android' || scenario() === 'notification-android';
    const androidUnavailable = isAndroid && scenario() === 'android-unavailable';
    const account = () => S.activeAccount();
    const network = () => N.name(S.network());
    const permission = () =>
        S.permissions().some(
            (x) => x.origin === url?.origin && x.accountId === account()?.id && x.networkId === S.network()
        );
    const newContext = () => `${F.contextKey()}|${url?.origin}|${docRevision}`;
    const address = () => account()?.address || '—';
    const publicAccount = () =>
        `<div class="fc-card">${C.pair(t('dapps.permission.network'), network())}${C.pair(t('dapps.sign.source'), address(), true)}</div>`;
    const originHeader = () =>
        `<div class="fc-request-origin">${C.icon('globe')}<span><strong>${e(url?.hostname || '')}</strong><small>${e(url?.origin || '')}</small></span></div>`;
    const canRequest = () => !!account() && !error && !androidUnavailable && !busy && !invalidated;
    const titleFor = (kind) =>
        t(
            kind === 'message'
                ? 'dapps.signMessage.title'
                : kind === 'authorization'
                  ? 'dapps.signAuth.title'
                  : 'dapps.sign.title'
        );
    if (
        launch &&
        url &&
        launch.url === url.href &&
        launch.contextKey === context &&
        Date.now() - launch.createdAt < 120000 &&
        launch.autoRead
    )
        readAccess = true;
    if (permission()) readAccess = true;
    if (launch) S.set('dappLaunch', null);
    if (!url || !account() || scenario() === 'browser-unavailable') error = t('dapps.browser.unavailable');
    if (androidUnavailable) error = t('dapps.browser.androidUnavailable');
    function finishRequest(status, message) {
        const request = activeRequest;
        activeRequest = null;
        if (request) {
            clearTimeout(request.timer);
            request.sheet?.close('complete');
        }
        busy = false;
        if (message) result = message;
        if (request)
            S.set('lastDappResult', {
                kind: request.kind,
                status: request.pendingStatus || status,
                origin: url?.origin,
                networkId: request.networkId || S.network(),
                accountId: request.accountId || account()?.id,
                time: Date.now(),
                ...(request.kind === 'transaction' ? { hash: HASH } : {}),
            });
        render();
    }
    function expireRequest() {
        if (!activeRequest || activeRequest.pendingStatus === 'uncertain') return;
        if (['track', 'notification'].includes(activeRequest.kind)) {
            finishRequest('expired');
            return;
        }
        authorization?.close('expired');
        authorization = null;
        activeRequest.expired = true;
        busy = false;
        activeRequest.sheet?.busy(false);
        activeRequest.sheet?.update(
            titleFor(activeRequest.kind),
            originHeader() +
                C.note(t('dapps.signMessage.expired'), 'error') +
                C.button('close-expired', t('common.close'), 'quiet')
        );
    }
    function invalidate(reason = 'context') {
        docRevision++;
        readAccess = reason === 'background' ? false : permission();
        launch = null;
        connectPrompt?.close('expired');
        connectPrompt = null;
        if (activeRequest) expireRequest();
        if (reason === 'background') invalidated = true;
        context = F.contextKey();
        render();
    }
    function navigate(next) {
        const target = urlValid(next);
        if (!target) return;
        invalidate('document');
        url = target;
        readAccess = permission();
        history = history.slice(0, position + 1);
        history.push(url.href);
        position = history.length - 1;
        result = '';
        render();
    }
    function closeBrowser() {
        authorization?.close('expired');
        finishRequest('cancelled');
        readAccess = false;
        F.go('mobile-dapps.html', { tab: 'home' });
    }
    function render() {
        if (!url || error || invalidated) {
            header.innerHTML = `<button type="button" class="fc-icon-button" data-browser-action="close" aria-label="${e(t('common.back'))}">${C.icon('back')}</button><h1 class="secondary-title">${e(t('nav.dapps'))}</h1>`;
            host.innerHTML = `<div class="fc-empty">${C.icon('globe')}<div>${e(error || t('dapps.browser.unavailable'))}</div></div>${C.button('close', t('common.back'), 'quiet')}`;
            return;
        }
        const listed = catalog && new URL(catalog.url).origin === url.origin ? catalog : null;
        const siteTitle = listed?.name || url.origin;
        const tool = (action, glyph, disabled = false) =>
            `<button type="button" class="fc-icon-button" data-browser-action="${action}" aria-label="${e(t('dapps.browser.' + action))}"${disabled ? ' disabled' : ''}>${C.icon(glyph)}</button>`;
        const identity = `<div class="fc-browser-identity">${listed ? `<span class="fc-browser-app-icon" aria-hidden="true">${e(listed.name.trim().slice(0, 2).toUpperCase())}</span>` : ''}<div class="fc-browser-heading"><strong title="${e(siteTitle)}">${e(siteTitle)}</strong>${siteTitle !== url.origin ? `<small title="${e(url.origin)}">${e(url.origin)}</small>` : ''}</div></div>`;
        header.innerHTML = `${identity}<div class="fc-browser-tools">${tool('back', 'back', position === 0)}${tool('forward', 'next', position >= history.length - 1)}${tool('reload', 'reload')}</div><button type="button" class="fc-icon-button fc-browser-network-tool" data-browser-action="menu" aria-label="${e(t('dapps.browser.connection') + ' · ' + network())}"><span class="fc-browser-network-dot${S.network() === 'testnet' ? ' is-testnet' : ''}" aria-hidden="true"></span>${C.icon('more')}</button>${tool('close', 'close')}`;
        const connected = readAccess && !!account();
        const websiteTitle = catalog && new URL(catalog.url).origin === url.origin ? catalog.name : url.hostname;
        host.innerHTML = `<section class="fc-website"><div class="fc-website-masthead"><span class="fc-website-logo">${e(websiteTitle[0].toUpperCase())}</span><strong>${e(websiteTitle)}</strong><span class="fc-tag">${e(network())}</span></div><div class="fc-website-hero"><span class="fc-website-eyebrow">STELLAR</span><h2>${e(tx('Your assets. More possibilities.', '你的资产，更多可能。', '你的資產，更多可能。'))}</h2><p>${e(tx('Explore swaps, payments and contract assets.', '探索兑换、支付与合约资产。', '探索兌換、付款與合約資產。'))}</p></div><div class="fc-site-connection"><span class="fc-health-dot ${connected ? 'healthy' : ''}"></span><span>${e(t(connected ? 'dapps.browser.connectedRead' : 'dapps.browser.disconnected'))}</span></div>${connected ? `<p class="fc-site-address fc-mono">${e(address())}</p>` : C.button('connect', tx('Connect wallet', '连接钱包', '連接錢包')).replace('data-c-action', 'data-browser-action')}<div class="fc-site-actions">${siteAction('transaction', 'arrow', tx('Transfer assets', '转移资产', '轉移資產'), tx('Review a Stellar payment', '审阅 Stellar 付款', '審閱 Stellar 付款'))}${siteAction('message', 'shield', tx('Verify ownership', '验证账户所有权', '驗證帳戶所有權'), tx('Sign a message to sign in', '签署登录消息', '簽署登入訊息'))}${siteAction('authorization', 'document', tx('Authorize collateral', '授权抵押', '授權抵押'), tx('Review a contract action', '审阅合约操作', '審閱合約操作'))}${siteAction('track', 'plus', tx('Track a contract token', '跟踪合约代币', '追蹤合約代幣'), tx('Add to your wallet’s read-only list', '加入钱包只读列表', '加入錢包唯讀清單'))}${isAndroid ? siteAction('notification', 'info', tx('Payment notification', '付款通知', '付款通知'), tx('Show one system notification', '显示一条系统通知', '顯示一則系統通知')) : ''}</div>${result ? `<p class="fc-site-result" role="status">${e(result)}</p>` : ''}${uncertainRecovery()}<a href="#" data-browser-action="site-next" class="fc-site-link">${e(tx('Explore project information', '了解项目详情', '了解專案詳情'))} ${C.icon('arrow')}</a></section>`;
    }
    function uncertainRecovery() {
        const items = S.get('dappUncertainTransactions', []).filter(
            (x) => x.origin === url.origin && x.networkId === S.network() && x.accountId === account()?.id
        );
        return items.length
            ? C.note(t('dapps.sign.assetUncertain'), 'warning') +
                  items.map((x) => `<div class="fc-code">${e(x.hash)}</div>`).join('')
            : '';
    }
    function siteAction(action, icon, title, detail) {
        return `<button type="button" class="fc-site-action" data-browser-action="${action}"${!canRequest() ? ' disabled' : ''}><span>${C.icon(icon)}</span><span><strong>${e(title)}</strong><small>${e(detail)}</small></span>${C.icon('next')}</button>`;
    }
    function connect(then) {
        if (!canRequest()) return;
        const captured = newContext();
        let prompt;
        prompt = C.sheet({
            title: () => t('dapps.permission.connectTitle'),
            body: () =>
                `<div class="fc-connect-hero"><div class="fc-code">${e(address())}</div><span class="fc-website-logo">${e(url.hostname[0].toUpperCase())}</span><h3>${e(url.hostname)}</h3><p>${e(url.origin)}</p></div>${C.note(t('dapps.permission.connectMessage'))}${publicAccount()}${C.note(t('dapps.permission.manageHint'))}${C.button('once', t('dapps.permission.allowOnce'))}${C.button('always', t('dapps.permission.allowAlways'), 'quiet')}${C.button('cancel', t('dapps.permission.reject'), 'quiet')}`,
            onAction(action) {
                if (action === 'cancel') {
                    prompt.close();
                    return;
                }
                if (!['once', 'always'].includes(action)) return;
                if (captured !== newContext() || document.hidden) {
                    prompt.error(() => t('dapps.browser.unavailable'));
                    return;
                }
                if (action === 'always') {
                    const records = S.permissions().filter(
                        (x) =>
                            !(x.origin === url.origin && x.accountId === account()?.id && x.networkId === S.network())
                    );
                    records.push({
                        origin: url.origin,
                        accountId: account()?.id,
                        networkId: S.network(),
                        grantedAt: Date.now(),
                    });
                    if (scenario() === 'permission-save-failed' || !S.savePermissions(records)) {
                        readAccess = false;
                        error = t('dapps.permission.storageFailed');
                        prompt.close('failed');
                        render();
                        return;
                    }
                }
                readAccess = true;
                prompt.close('complete');
                result = '';
                render();
                then?.();
            },
            onClose() {
                connectPrompt = null;
            },
        });
        connectPrompt = prompt;
    }
    function ensureConnected(action) {
        if (readAccess) action();
        else connect(action);
    }
    const browserAccounts = () =>
        S.accounts().filter(
            (x) => !x.hidden && x.networkId === S.network() && (!x.identityKind || x.identityKind === 'classic')
        );
    function showMenu() {
        if (activeMenu) {
            activeMenu.close();
            return;
        }
        const menuBody = () =>
            `<p class="fc-browser-menu-value">${e(url.origin)}</p><p class="fc-browser-menu-value">${e(t('dapps.permission.network'))}: ${e(network())}</p>` +
            (readAccess
                ? `<p class="fc-browser-menu-value fc-mono">${e(address())}</p>` +
                  C.button('disconnect', t('dapps.browser.disconnect'), 'quiet', busy)
                : '') +
            (browserAccounts().some((x) => x.id !== account()?.id)
                ? C.button('accounts', t('dapps.browser.switchAccount'), 'quiet', busy)
                : '') +
            C.button('network', t('dapps.browser.switchNetwork'), 'quiet', busy) +
            (catalog && new URL(catalog.url).origin === url.origin
                ? C.button('about', t('dapps.browser.about'), 'quiet')
                : '') +
            C.button('share', t('dapps.browser.shareOrigin'), 'quiet');
        activeMenu = C.sheet({
            className: 'fc-browser-menu-overlay',
            title: () => t(readAccess ? 'dapps.browser.connectedRead' : 'dapps.browser.disconnected'),
            body: menuBody,
            onAction(action) {
                if (busy) {
                    F.notify(t('networkManage.error.network-session-busy'));
                    return;
                }
                if (action === 'accounts') {
                    activeMenu.close('next');
                    selectAccount();
                }
                if (action === 'network') {
                    activeMenu.close('next');
                    N.open({
                        source: 'dapp',
                        onChanged() {
                            context = F.contextKey();
                            invalidate('network');
                            if (catalog && !catalog.networks.includes(S.network()))
                                error = t('dapps.browser.resumeNotListed');
                            render();
                        },
                    });
                }
                if (action === 'about') {
                    activeMenu.close('next');
                    showDetails();
                }
                if (action === 'share') {
                    if (scenario() === 'share-failed') {
                        activeMenu.error(() => t('dapps.browser.shareFailed'));
                        return;
                    }
                    F.copy(url.origin).then((ok) => {
                        if (!ok) activeMenu?.error(() => t('dapps.browser.shareFailed'));
                        else F.notify(tx('Website address copied', '已复制网站地址', '已複製網站地址'));
                    });
                }
                if (action === 'disconnect') {
                    if (scenario() === 'permission-revoke-failed') {
                        readAccess = false;
                        error = t('dapps.browser.revokeFailed');
                        activeMenu.close('failed');
                        render();
                        return;
                    }
                    const records = S.permissions().filter(
                        (x) =>
                            !(x.origin === url.origin && x.accountId === account()?.id && x.networkId === S.network())
                    );
                    if (!S.savePermissions(records)) {
                        readAccess = false;
                        error = t('dapps.browser.revokeFailed');
                        activeMenu.close('failed');
                        render();
                        return;
                    }
                    closeBrowser();
                }
            },
            onClose() {
                activeMenu = null;
            },
        });
        if (activeMenu) activeMenu.el.style.top = `${header.offsetTop + header.offsetHeight}px`;
    }
    function selectAccount() {
        let prompt;
        const items = browserAccounts();
        const accountRow = (item) => {
            const selected = item.id === account()?.id;
            const label = item.name || item.address;
            const kind = t(
                item.type === 'watch-only' || item.canSign === false
                    ? 'accounts.add.watchOnly.title'
                    : 'accounts.select.kind.classic'
            );
            return `<button type="button" class="fc-row fc-browser-account-row" role="radio" aria-checked="${selected}" aria-label="${e(label + ', ' + kind)}" data-c-action="account:${e(item.id)}"><span class="fc-browser-account-avatar" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 8V6a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V7"/><path d="M16 14h.01"/></svg></span><span class="fc-row-copy"><strong>${e(label)}</strong><small>${e(kind)}</small><small class="fc-browser-account-address" title="${e(item.address)}">${e(item.address)}</small></span>${selected ? `<span class="fc-browser-account-current">${e(t('accounts.select.current'))}</span>` : ''}</button>`;
        };
        prompt = C.sheet({
            title: () => t('accounts.select.title'),
            body: () =>
                `<p class="fc-browser-account-count">${e(t(items.length === 1 ? 'settings.accountCount.one' : 'settings.accountCount.other', { count: items.length }))}</p><div class="fc-card fc-browser-account-list" role="radiogroup" aria-label="${e(t('accounts.select.title'))}">${items.map(accountRow).join('')}</div>`,
            onAction(action) {
                if (!action.startsWith('account:')) return;
                if (action.slice(8) === account()?.id) {
                    prompt.close('complete');
                    return;
                }
                if (scenario() === 'account-switch-failed' || !S.setActiveAccount(action.slice(8))) {
                    error = t('dapps.browser.switchFailed');
                    readAccess = false;
                    prompt.close('failed');
                    render();
                    return;
                }
                context = F.contextKey();
                invalidate('account');
                prompt.close('complete');
            },
        });
    }
    function showDetails() {
        if (!catalog || new URL(catalog.url).origin !== url.origin) return;
        const online = !['details-offline', 'catalog-offline'].includes(scenario());
        let state = !online
            ? 'unavailable'
            : scenario() === 'details-loading'
              ? 'loading'
              : scenario() === 'details-error'
                ? 'error'
                : scenario() === 'details-unavailable'
                  ? 'unavailable'
                  : scenario() === 'details-cached'
                    ? 'cached'
                    : 'ready';
        const body = () => {
            const intro = `<div class="fc-detail-identity"><span class="fc-website-logo">${e(catalog.name[0])}</span><h3>${e(catalog.name)}</h3><p>${e(url.origin)}</p><span class="fc-tag">${e(network())}</span></div>${C.note(t('dapps.details.untrusted'))}`;
            if (state === 'loading') return intro + C.note(t('dapps.details.loading'));
            if (state === 'error' || state === 'unavailable')
                return (
                    intro +
                    C.note(t('dapps.details.unavailable')) +
                    C.note(
                        tx(
                            'Stellar asset tools and public project information.',
                            'Stellar 资产工具和公开项目信息。',
                            'Stellar 資產工具與公開專案資訊。'
                        )
                    ) +
                    C.button('refresh', t('dapps.details.retry'), 'quiet', !online)
                );
            const website = scenario() === 'details-url-changed' ? 'https://project.example' : url.origin;
            const links = [
                ['dapps.details.website', website],
                ['dapps.details.terms', website + '/terms'],
                ['dapps.details.privacy', website + '/privacy'],
                ['dapps.details.support', website + '/support'],
            ];
            return (
                intro +
                (state === 'cached' ? C.note(t('dapps.details.cached'), 'warning') : '') +
                C.note(
                    tx(
                        'Explore public Stellar assets, liquidity and payments. Review every wallet request separately.',
                        '探索公开的 Stellar 资产、流动性与支付，并逐次审阅钱包请求。',
                        '探索公開的 Stellar 資產、流動性與付款，並逐次審閱錢包請求。'
                    )
                ) +
                `<div class="fc-card">${C.pair(t('dapps.details.developer'), catalog.name + ' contributors')}${links.map(([key, link]) => `<a class="fc-row" href="${e(link)}" target="_blank" rel="noopener noreferrer"><span class="fc-row-copy"><strong>${e(t(key))}</strong><small>${e(link)}</small></span>${C.icon('arrow')}</a>`).join('')}${C.pair(t('dapps.details.networks'), catalog.networks.map(N.name).join(', '))}</div>` +
                (website !== url.origin
                    ? C.note(t('dapps.details.launchUrlChanged'), 'warning') + C.note(catalog.url)
                    : '') +
                C.button('refresh', t('dapps.details.retry'), 'quiet', !online)
            );
        };
        let prompt = C.sheet({
            title: () => t('dapps.details.title'),
            body: body,
            onAction(action) {
                if (action === 'refresh') {
                    state = 'loading';
                    prompt.update(t('dapps.details.title'), body());
                    setTimeout(() => {
                        state = 'ready';
                        prompt.update(t('dapps.details.title'), body());
                    }, 350);
                }
            },
        });
    }
    function operationBody(operation) {
        const pair = (key, value, mono = false) => C.pair(t(key), value, mono);
        const asset = 'USDC';
        if (operation === 'create-account')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.createAccount'))}</h3>` +
                pair('dapps.sign.destination', DESTINATION, true) +
                pair('dapps.sign.amount', '5 XLM')
            );
        if (operation === 'path-payment-send')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.pathPayment'))}</h3>` +
                pair('dapps.sign.destination', DESTINATION, true) +
                pair('dapps.sign.exactSend', '20 XLM') +
                pair('dapps.sign.minimumReceive', '4.9 USDC') +
                pair('dapps.sign.issuer', ISSUER, true) +
                pair('dapps.sign.intermediateAssets', 'XLM → USDC')
            );
        if (operation === 'path-payment')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.pathPayment'))}</h3>` +
                pair('dapps.sign.destination', DESTINATION, true) +
                pair('dapps.sign.maximumSend', '20 XLM') +
                pair('dapps.sign.exactReceive', '5 USDC') +
                pair('dapps.sign.issuer', ISSUER, true) +
                pair('dapps.sign.intermediateAssets', 'XLM → USDC')
            );
        if (operation === 'trustline')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.addTrustline'))}</h3>` +
                pair('dapps.sign.asset', asset) +
                pair('dapps.sign.issuer', ISSUER, true) +
                pair('dapps.sign.trustlineLimit', '1000000') +
                `<div class="fc-operation-note">${C.note(t('dapps.sign.trustlineReserve'))}</div>`
            );
        if (operation === 'contract-transfer' || operation === 'collateral')
            return (
                `<h3 class="fc-operation-title">${e(t(operation === 'collateral' ? 'dapps.sign.supplyCollateral' : 'dapps.sign.contractTransfer'))}</h3>` +
                pair('dapps.sign.contract', CONTRACT, true) +
                pair('dapps.sign.destination', DESTINATION, true) +
                pair('dapps.sign.amount', '2.5') +
                pair('dapps.sign.asset', 'USDC')
            );
        return (
            `<h3 class="fc-operation-title">${e(t('dapps.sign.payment'))}</h3>` +
            pair('dapps.sign.destination', DESTINATION, true) +
            pair('dapps.sign.amount', '2.5 XLM') +
            pair('dapps.sign.asset', 'XLM')
        );
    }
    function reviewBody(request) {
        const pair = (key, value, mono = false) => C.pair(t(key), value, mono);
        if (request.pendingStatus === 'uncertain')
            return (
                C.note(t('dapps.sign.assetUncertain'), 'warning') +
                `<div class="fc-code">${HASH}</div>` +
                C.button('copy-hash', t('activity.detail.hashCopy.action'), 'quiet') +
                C.button('close-result', t('common.close'), 'quiet')
            );
        const invalid = request.expired || request.captured !== newContext();
        let body = originHeader();
        if (request.kind === 'message') {
            const message = params.get('message') || `Sign in to ${url.hostname}\nAccount: ${address()}\nNonce: 753901`;
            body +=
                C.note(t('dapps.signMessage.notice')) +
                publicAccount() +
                `<h3 class="fc-operation-title plain">${e(t('dapps.signMessage.payload'))}</h3><pre class="fc-message-payload">${e(JSON.stringify(message))}</pre>`;
        } else if (request.kind === 'authorization') {
            body +=
                C.note(t('dapps.signAuth.notice'), 'warning') +
                publicAccount() +
                `<div class="fc-card fc-contract-review">${pair('dapps.sign.contract', CONTRACT, true)}${pair('dapps.signAuth.function', 'supply_collateral')}${pair('dapps.sign.destination', DESTINATION, true)}${pair('dapps.sign.amount', '2.5 USDC')}${pair('dapps.signAuth.nonce', '920841387055')}${pair('dapps.signAuth.expires', '65791234')}${pair('dapps.sign.hash', HASH, true)}</div>`;
        } else {
            body +=
                C.note(
                    t(request.operation === 'trustline' ? 'dapps.sign.addAssetNotice' : 'dapps.sign.message'),
                    request.operation === 'trustline' ? 'warning' : ''
                ) +
                `<div class="fc-card">${pair('dapps.permission.network', network())}${pair('dapps.sign.source', address(), true)}${pair('dapps.sign.sequence', '612345678901234')}${pair('dapps.sign.fee', '100 stroops')}${pair('dapps.sign.memo', request.memo || t('dapps.sign.none'))}${pair('dapps.sign.timeBounds', '1796068800 – 1796069100')}${pair('dapps.sign.hash', HASH, true)}</div><h3 class="fc-operation-title plain">${e(t('dapps.sign.operations'))} · 1</h3><div class="fc-card">${operationBody(request.operation)}</div>`;
            if (request.memoRequired) body += C.note(t('dapps.sign.memoRequired'), 'error');
            if (request.memoUnchecked)
                body +=
                    C.note(t('dapps.sign.memoUnchecked'), 'warning') +
                    `<label class="fc-memo-check"><input type="checkbox" data-memo-ack${request.memoAcknowledged ? ' checked' : ''}><span>${e(t('dapps.sign.acknowledgeMemo'))}</span></label>`;
        }
        if (invalid) body += C.note(t('dapps.signMessage.expired'), 'error');
        if (request.failed) body += C.note(t('dapps.sign.retryError'), 'error');
        if (request.unsupported) body += C.note(t('dapps.browser.unavailable'), 'error');
        const disabled =
            invalid ||
            request.memoRequired ||
            (request.memoUnchecked && !request.memoAcknowledged) ||
            request.unsupported ||
            busy;
        body +=
            C.button('sign', busy ? t('dapps.sign.signing') : t('dapps.sign.confirm'), '', disabled) +
            C.button('reject', t('dapps.sign.reject'), 'quiet', busy);
        return body;
    }
    function signRequest(kind) {
        if (!canRequest()) return;
        ensureConnected(() => {
            if (activeRequest) finishRequest('cancelled');
            const request = {
                id: ++requestNumber,
                kind,
                networkId: S.network(),
                accountId: account()?.id,
                captured: newContext(),
                expired: scenario() === 'dapp-expired',
                operation: params.get('operation') || 'payment',
                memo: scenario() === 'memo-changed' ? 'Updated Memo' : '',
                memoRequired: scenario() === 'memo-required',
                memoUnchecked: scenario() === 'memo-unchecked',
                memoAcknowledged: false,
                unsupported: scenario() === 'contract-unsupported' || account()?.canSign === false,
                failed: false,
                reviewRevision: 0,
            };
            activeRequest = request;
            request.sheet = C.sheet({
                title: () => titleFor(kind),
                body: () => reviewBody(request),
                onAction(action) {
                    if (action === 'reject' || action === 'close-expired' || action === 'close-result') {
                        finishRequest('rejected', tx('Request cancelled.', '请求已取消。', '請求已取消。'));
                        return;
                    }
                    if (
                        action !== 'sign' ||
                        request.expired ||
                        request.memoRequired ||
                        (request.memoUnchecked && !request.memoAcknowledged) ||
                        request.unsupported
                    )
                        return;
                    if (scenario() === 'memo-changed' && !request.memoChanged && kind === 'transaction') {
                        reviseMemo('Invoice 2026-1130');
                        return;
                    }
                    const reviewRevision = request.reviewRevision;
                    authorization = F.requestPassphrase({
                        title: t('dapps.sign.passphrase'),
                        description: t('dapps.sign.passphraseRequired'),
                        inputLabel: t('dapps.sign.passphrase'),
                        confirmLabel: t('dapps.sign.confirm'),
                        cancelLabel: t('dapps.sign.backToReview'),
                        busyLabel: t('dapps.sign.signing'),
                        failureMessage: t('dapps.sign.retryError'),
                        contextKey: F.contextKey(),
                        async onConfirm() {
                            if (
                                activeRequest !== request ||
                                request.captured !== newContext() ||
                                reviewRevision !== request.reviewRevision ||
                                request.expired
                            ) {
                                expireRequest();
                                return false;
                            }
                            busy = true;
                            request.sheet.busy(true);
                            render();
                            await new Promise((resolve) => setTimeout(resolve, 350));
                            if (
                                activeRequest !== request ||
                                request.captured !== newContext() ||
                                reviewRevision !== request.reviewRevision
                            ) {
                                busy = false;
                                return false;
                            }
                            if (scenario() === 'signing-failed') {
                                busy = false;
                                request.failed = true;
                                request.sheet.busy(false);
                                request.sheet.update(titleFor(kind), reviewBody(request));
                                throw new Error('fixture-signing-failed');
                            }
                            if (
                                kind === 'transaction' &&
                                request.operation === 'trustline' &&
                                scenario() === 'trustline-uncertain'
                            ) {
                                busy = false;
                                request.sheet.busy(false);
                                request.pendingStatus = 'uncertain';
                                clearTimeout(request.timer);
                                const pending = S.get('dappUncertainTransactions', []);
                                if (
                                    !pending.some(
                                        (x) =>
                                            x.hash === HASH &&
                                            x.networkId === request.networkId &&
                                            x.accountId === request.accountId
                                    )
                                )
                                    S.set('dappUncertainTransactions', [
                                        ...pending,
                                        {
                                            hash: HASH,
                                            networkId: request.networkId,
                                            accountId: request.accountId,
                                            origin: url.origin,
                                            status: 'uncertain',
                                        },
                                    ]);
                                request.sheet.update(
                                    t('dapps.sign.addTrustline'),
                                    C.note(t('dapps.sign.assetUncertain'), 'warning') +
                                        `<div class="fc-code">${HASH}</div>` +
                                        C.button('copy-hash', t('activity.detail.hashCopy.action'), 'quiet') +
                                        C.button('close-result', t('common.close'), 'quiet')
                                );
                                return true;
                            }
                            const message =
                                kind === 'transaction' && request.operation === 'trustline'
                                    ? tx('Trustline transaction submitted.', '信任线交易已提交。', '信任線交易已提交。')
                                    : tx('Signature returned to the website.', '签名已返回网站。', '簽名已傳回網站。');
                            finishRequest(
                                kind === 'transaction' && request.operation === 'trustline' ? 'submitted' : 'signed',
                                message
                            );
                            return true;
                        },
                        onCancel(reason) {
                            authorization = null;
                            busy = false;
                            if (reason === 'expired') expireRequest();
                            else if (activeRequest === request) {
                                request.sheet.busy(false);
                                request.sheet.update(titleFor(kind), reviewBody(request));
                            }
                        },
                    });
                },
                onClose(reason) {
                    if (reason === 'cancelled' && activeRequest === request) finishRequest('rejected');
                },
            });
            request.sheet.el.addEventListener('change', (event) => {
                if (event.target.matches('[data-memo-ack]')) {
                    request.memoAcknowledged = event.target.checked;
                    request.sheet.update(titleFor(kind), reviewBody(request));
                }
            });
            request.sheet.el.addEventListener('click', (event) => {
                if (event.target.closest('[data-c-action="copy-hash"]')) F.copy(HASH);
            });
            request.timer = setTimeout(() => {
                if (activeRequest === request) expireRequest();
            }, 120000);
        });
    }
    function reviseMemo(value) {
        const request = activeRequest;
        if (!request || request.kind !== 'transaction' || request.pendingStatus) return;
        request.reviewRevision++;
        request.memo = String(value);
        request.memoChanged = true;
        request.memoRequired = false;
        request.memoUnchecked = true;
        request.memoAcknowledged = false;
        authorization?.close('cancelled');
        authorization = null;
        busy = false;
        request.sheet.busy(false);
        request.sheet.update(titleFor(request.kind), reviewBody(request));
    }
    window.FresnicaDappFixture = Object.freeze({ reviseMemo });
    function trackContract() {
        if (!canRequest()) return;
        ensureConnected(() => {
            const captured = newContext(),
                networkId = S.network(),
                accountId = account()?.id;
            let prompt;
            const request = { kind: 'track', captured };
            activeRequest = request;
            prompt = C.sheet({
                title: () => t('dapps.contract.title'),
                body: () =>
                    originHeader() +
                    publicAccount() +
                    `<div class="fc-card">${C.pair(t('assets.contract.id'), CONTRACT, true)}</div>` +
                    C.note(t('assets.contract.privacy'), 'warning') +
                    C.button('track', t('dapps.contract.confirm')) +
                    C.button('cancel', t('common.cancel'), 'quiet'),
                onAction(action) {
                    if (action === 'cancel') {
                        finishRequest('cancelled');
                        return;
                    }
                    if (action !== 'track' || busy) return;
                    if (captured !== newContext() || scenario() === 'track-timeout') {
                        prompt.error(() => t('dapps.browser.unavailable'));
                        return;
                    }
                    busy = true;
                    prompt.busy(true);
                    setTimeout(() => {
                        if (activeRequest !== request || captured !== newContext()) {
                            busy = false;
                            return;
                        }
                        if (scenario() === 'contract-error') {
                            busy = false;
                            prompt.busy(false);
                            prompt.error(() => t('assets.contract.error'));
                            return;
                        }
                        const list = S.trackedAssets();
                        const existing = list.some(
                            (x) => x.networkId === networkId && x.accountId === accountId && x.contractId === CONTRACT
                        );
                        if (
                            !existing &&
                            !S.saveTrackedAssets([
                                ...list,
                                {
                                    networkId,
                                    accountId,
                                    contractId: CONTRACT,
                                    status: 'unknown',
                                    balance: null,
                                    observedAt: null,
                                },
                            ])
                        ) {
                            busy = false;
                            prompt.busy(false);
                            prompt.error(() => t('assets.contract.error'));
                            return;
                        }
                        finishRequest(
                            existing ? 'already-tracked' : 'tracked',
                            tx('Token added to contract assets.', '代币已加入合约资产。', '代幣已加入合約資產。')
                        );
                    }, 400);
                },
                onClose(reason) {
                    if (reason === 'cancelled' && activeRequest === request) finishRequest('cancelled');
                },
            });
            request.sheet = prompt;
            request.timer = setTimeout(() => {
                if (activeRequest === request) finishRequest('cancelled');
            }, 60000);
        });
    }
    function notifyRequest() {
        if (!isAndroid || scenario() === 'notification-unavailable') {
            F.notify(t('dapps.browser.unavailable'));
            return;
        }
        if (!canRequest()) return;
        ensureConnected(() => {
            const captured = newContext();
            const request = { kind: 'notification', captured };
            activeRequest = request;
            request.sheet = C.sheet({
                title: () => t('dapps.notification.title'),
                body: () =>
                    originHeader() +
                    C.note(tx('Your payment is ready for review.', '你的付款已可供审阅。', '你的付款已可供審閱。')) +
                    C.button('allow', t('dapps.notification.allow')) +
                    C.button('cancel', t('common.cancel'), 'quiet'),
                onAction(action) {
                    if (action === 'cancel') {
                        finishRequest('cancelled');
                        return;
                    }
                    if (action === 'allow') {
                        if (document.hidden || captured !== newContext() || scenario() === 'notification-expired') {
                            finishRequest('expired');
                            return;
                        }
                        finishRequest('displayed', tx('Notification displayed.', '通知已显示。', '通知已顯示。'));
                    }
                },
                onClose(reason) {
                    if (reason === 'cancelled' && activeRequest === request) finishRequest('cancelled');
                },
            });
            request.timer = setTimeout(() => {
                if (activeRequest === request) finishRequest('expired');
            }, 30000);
        });
    }
    phone.addEventListener('click', (event) => {
        const action =
            event.target.closest('[data-browser-action]')?.dataset.browserAction ||
            event.target.closest('[data-c-action="close"]')?.dataset.cAction;
        if (!action) return;
        if (action === 'close') closeBrowser();
        if (action === 'menu') showMenu();
        if (action === 'connect') connect();
        if (['transaction', 'message', 'authorization'].includes(action)) signRequest(action);
        if (action === 'track') trackContract();
        if (action === 'notification') notifyRequest();
        if (action === 'reload') {
            invalidate('document');
            result = '';
            render();
        }
        if (action === 'back' && position > 0) {
            invalidate('document');
            position--;
            url = new URL(history[position]);
            readAccess = permission();
            render();
        }
        if (action === 'forward' && position < history.length - 1) {
            invalidate('document');
            position++;
            url = new URL(history[position]);
            readAccess = permission();
            render();
        }
        if (action === 'site-next') {
            event.preventDefault();
            navigate(
                scenario() === 'browser-origin-change' ? 'https://atlas.example/pools' : new URL('/about', url).href
            );
        }
    });
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        render();
        if (activeRequest && ['transaction', 'message', 'authorization'].includes(activeRequest.kind))
            activeRequest.sheet.update(titleFor(activeRequest.kind), reviewBody(activeRequest));
    });
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (F.contextKey() !== context) {
            invalidate('context');
            if (!account()) {
                error = t('dapps.browser.unavailable');
                render();
            }
        }
        if (event.detail?.type === 'permissions' && !permission()) {
            readAccess = false;
            render();
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) invalidate('background');
    });
    window.addEventListener('pagehide', () => {
        authorization?.close('expired');
        if (activeRequest) clearTimeout(activeRequest.timer);
        readAccess = false;
    });
    render();
    const initialRequest = params.get('request');
    if (initialRequest)
        setTimeout(() => {
            if (initialRequest === 'connect') connect();
            if (['transaction', 'message', 'authorization'].includes(initialRequest)) signRequest(initialRequest);
            if (initialRequest === 'track') trackContract();
            if (initialRequest === 'notification') notifyRequest();
        }, 0);
})();
