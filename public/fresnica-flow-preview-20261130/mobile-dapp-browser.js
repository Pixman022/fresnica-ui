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
    phone.dataset.reviewStage = 'DS05';
    const notificationPanel = document.createElement('section');
    notificationPanel.className = 'fc-notification-panel';
    notificationPanel.dataset.reviewSurface = 'DS14';
    notificationPanel.hidden = true;
    notificationPanel.setAttribute('aria-labelledby', 'fc-notification-heading');
    host.before(notificationPanel);
    [host, header, notificationPanel].forEach((x) => (x.dataset.flowCopy = ''));
    host.classList.add('flow-c');
    const scenario = () => F.scenario();
    const displayUrl = (value) => value.replace(/^https:\/\//i, '');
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
        tools: { id: 'tools', name: 'Stellar Tools', url: 'https://tools.example/stellar', networks: ['mainnet'] },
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
    const originHeader = () =>
        `<div class="fc-request-origin">${C.icon('globe')}<span><strong>${e(url?.hostname || '')}</strong><small>${e(url?.origin || '')}</small></span></div>`;
    const canRequest = () =>
        !!account() && !error && !androidUnavailable && !busy && !invalidated && activeRequest?.kind !== 'notification';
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
    if (androidUnavailable) error = t('dapps.browser.unavailable');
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
        const notificationPending = !!url && !error && !invalidated && activeRequest?.kind === 'notification';
        notificationPanel.hidden = !notificationPending;
        notificationPanel.innerHTML = notificationPending
            ? `<div class="fc-notification-identity"><span class="fc-notification-icon">${C.icon('bell')}</span><div class="fc-row-copy"><h2 id="fc-notification-heading">${e(tx('Notification request', '通知请求', '通知請求'))}</h2><small>${e(catalog && new URL(catalog.url).origin === url.origin ? catalog.name : url.hostname)}</small></div></div><p class="fc-notification-question">${e(t('dapps.notification.title'))}</p><p class="fc-notification-origin">${e(url.origin)}</p><div class="fc-sign-review-actions">${C.button('notification-cancel', t('common.cancel'), 'quiet').replace('data-c-action', 'data-browser-action')}${C.button('notification-allow', t('dapps.permission.allowOnce')).replace('data-c-action', 'data-browser-action')}</div>`
            : '';
        if (!url || error || invalidated) {
            header.innerHTML = `<button type="button" class="fc-icon-button" data-browser-action="close" aria-label="${e(t('common.back'))}">${C.icon('back')}</button><h1 class="secondary-title">${e(t('nav.dapps'))}</h1>`;
            if (androidUnavailable && url && account() && !invalidated) {
                host.innerHTML = `<section class="fc-browser-fallback">
                    <div class="fc-browser-fallback-origin"><span class="fc-browser-app-icon">${C.icon('globe')}</span><strong>${e(url.hostname)}</strong><small>${e(displayUrl(url.href))}</small></div>
                    ${C.browserFallback('android-outside')}
                </section>`;
                return;
            }
            host.innerHTML = `<div class="fc-empty">${C.icon('globe')}<div>${e(error || t('dapps.browser.unavailable'))}</div></div>${C.button('close', t('common.back'), 'quiet')}`;
            return;
        }
        const listed = catalog && new URL(catalog.url).origin === url.origin ? catalog : null;
        const displayOrigin = displayUrl(url.origin);
        const siteTitle = listed?.name || displayOrigin;
        const tool = (action, glyph, disabled = false) =>
            `<button type="button" class="fc-icon-button" data-browser-action="${action}" aria-label="${e(t('dapps.browser.' + action))}"${disabled ? ' disabled' : ''}>${C.icon(glyph)}</button>`;
        const identity = `<div class="fc-browser-identity">${listed ? `<span class="fc-browser-app-icon" aria-hidden="true">${e(listed.name.trim().slice(0, 2).toUpperCase())}</span>` : ''}<div class="fc-browser-heading"><strong title="${e(siteTitle)}">${e(siteTitle)}</strong>${listed && siteTitle !== displayOrigin ? `<small title="${e(displayOrigin)}">${e(displayOrigin)}</small>` : ''}</div></div>`;
        header.innerHTML = `${identity}<div class="fc-browser-tools"><button type="button" class="fc-icon-button fc-browser-network-tool" data-browser-action="menu" aria-haspopup="dialog" aria-expanded="${!!activeMenu}" aria-label="${e(tx('More browser options', '更多浏览器选项', '更多瀏覽器選項') + ' · ' + network())}"><span class="fc-browser-network-dot${S.network() === 'testnet' ? ' is-testnet' : ''}" aria-hidden="true"></span>${C.icon('more')}</button>${tool('close', 'close')}</div>`;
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
            className: 'fc-dapp-connect-overlay',
            title: () => t('dapps.permission.connectTitle'),
            label: t('dapps.permission.reject'),
            body: () => {
                const listed = catalog && new URL(catalog.url).origin === url.origin ? catalog : null;
                const name = listed?.name || url.hostname;
                return `<div class="fc-connect-hero"><span class="fc-website-logo" aria-hidden="true">${e(name[0].toUpperCase())}</span><h3>${e(name)}</h3><p class="fc-connect-origin">${e(url.origin)}</p>${C.note(t('dapps.permission.connectMessage'))}</div><div class="fc-connect-account-card"><div class="fc-connect-account"><small>${e(tx('Account to connect', '连接账户', '連接帳戶'))}</small><div class="fc-connect-account-row"><span class="fc-connect-account-icon">${C.icon('wallet')}</span><span class="fc-row-copy"><strong>${e(account()?.name || '')}</strong><details class="fc-connect-address fc-review-address fc-mono"><summary><span>${e(reviewShort(address()))}</span>${C.icon('next')}</summary><code>${e(address())}</code></details></span></div></div></div><div class="fc-connect-hint">${C.note(t('dapps.permission.manageHint'))}</div><div class="fc-connect-actions">${C.button('once', t('dapps.permission.allowOnce'), 'quiet')}${C.button('always', t('dapps.permission.allowAlways'))}</div>`;
            },
            onAction(action) {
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
        prompt.el.dataset.reviewSurface = 'DS08';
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
        const menuRow = (action, glyph, label, detail = '', disabled = false) =>
            `<button type="button" class="fc-browser-menu-row" data-c-action="${action}"${disabled ? ' disabled' : ''}>${C.icon(glyph)}<span class="fc-row-copy"><strong>${e(label)}</strong>${detail}</span>${C.icon('next')}</button>`;
        const navigation = (action, glyph, label, disabled = false) =>
            `<button type="button" data-browser-action="${action}"${disabled ? ' disabled' : ''}>${C.icon(glyph)}<span>${e(label)}</span></button>`;
        const menuBody = () => {
            const listed = catalog && new URL(catalog.url).origin === url.origin ? catalog : null;
            const name = listed?.name || url.hostname;
            const current = account();
            const canSwitch = browserAccounts().some((item) => item.id !== current?.id);
            const shortAddress = address().slice(0, 7) + '…' + address().slice(-7);
            const accountDetail = readAccess
                ? `<small class="fc-mono" title="${e(address())}">${e(shortAddress)}</small>`
                : '';
            const accountRow = canSwitch
                ? menuRow('accounts', 'wallet', current?.name || t('dapps.browser.switchAccount'), accountDetail, busy)
                : `<div class="fc-browser-menu-row">${C.icon('wallet')}<span class="fc-row-copy"><strong>${e(current?.name || t('dapps.browser.switchAccount'))}</strong>${accountDetail}</span></div>`;
            return (
                `<div class="fc-browser-menu-identity"><span class="fc-browser-app-icon" aria-hidden="true">${e(name[0].toUpperCase())}</span><span class="fc-row-copy"><strong>${e(name)}</strong>${name !== displayUrl(url.origin) ? `<small>${e(displayUrl(url.origin))}</small>` : ''}</span></div>` +
                `<div class="fc-browser-menu-state"><span class="fc-health-dot${readAccess ? ' healthy' : ''}"></span>${e(tx(readAccess ? 'Connected' : 'Not connected', readAccess ? '已连接' : '未连接', readAccess ? '已連線' : '未連線'))}</div>` +
                `<div class="fc-browser-menu-nav" role="group" aria-label="${e(tx('Page navigation', '网页导航', '網頁導覽'))}">${navigation('back', 'back', tx('Back', '返回', '返回'), position === 0)}${navigation('forward', 'next', t('dapps.browser.forward'), position >= history.length - 1)}${navigation('reload', 'reload', t('dapps.browser.reload'))}</div>` +
                `<div class="fc-card fc-browser-menu-group">${accountRow}${menuRow('network', 'globe', network(), '', busy)}</div>` +
                `<div class="fc-card fc-browser-menu-group">${listed ? menuRow('about', 'info', t('dapps.browser.about')) : ''}${menuRow('share', 'share', t('dapps.browser.shareOrigin'))}</div>` +
                (readAccess
                    ? C.button('disconnect', t('dapps.browser.disconnect'), 'danger fc-browser-disconnect', busy)
                    : '')
            );
        };
        activeMenu = C.sheet({
            className: 'fc-browser-menu-overlay',
            showClose: false,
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
                header.querySelector('[data-browser-action="menu"]')?.setAttribute('aria-expanded', 'false');
            },
        });
        if (activeMenu) {
            header.querySelector('[data-browser-action="menu"]')?.setAttribute('aria-expanded', 'true');
            activeMenu.el.dataset.reviewSurface = 'DS06';
            activeMenu.el.style.top = `${header.offsetTop + header.offsetHeight}px`;
        }
    }
    function selectAccount() {
        const previous = account()?.id;
        const picker = window.FresnicaAccounts.openPicker({
            opener: header.querySelector('[data-browser-action="menu"]'),
            accounts: browserAccounts,
            onAdd: false,
            selectAccount(id) {
                if (id === previous) return true;
                if (scenario() === 'account-switch-failed' || !S.setActiveAccount(id)) {
                    error = t('dapps.browser.switchFailed');
                    readAccess = false;
                    picker.close();
                    render();
                    return false;
                }
                return true;
            },
            onSelect(picked) {
                if (picked?.id === previous) return;
                context = F.contextKey();
                invalidate('account');
            },
        });
        const pickerSurface = phone.querySelector('.accounts-picker-overlay');
        if (pickerSurface) pickerSurface.dataset.reviewSurface = 'DS06';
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
        const detailsTitle = () => tx('App details', '应用详情', '應用詳情');
        const body = () => {
            const intro = `<div class="fc-detail-identity"><span class="fc-website-logo fc-detail-icon" aria-hidden="true">${e(catalog.name[0])}</span><strong>${e(catalog.name)}</strong><p class="fc-detail-origin">${e(url.origin)}</p></div>`;
            const trust = t('dapps.details.untrusted');
            const shareButton = C.button('share-details', t('dapps.browser.shareOrigin'), 'quiet');
            const share =
                state === 'cached'
                    ? `<div class="fc-website-fallback fc-detail-cached-footer">${C.statusCard(t('dapps.details.cached'), trust)}${shareButton}</div>`
                    : C.note(trust) + shareButton;
            const fallback = C.note(
                tx(
                    'Stellar asset tools and public project information.',
                    'Stellar 资产工具和公开项目信息。',
                    'Stellar 資產工具與公開專案資訊。'
                ),
                'fc-detail-intro-copy'
            );
            if (state === 'loading')
                return (
                    intro +
                    fallback +
                    `<p class="fc-detail-value fc-detail-intro-copy" role="status">${e(t('dapps.details.loading'))}</p>` +
                    share
                );
            if (state === 'error' || state === 'unavailable')
                return intro + fallback + C.note(t('dapps.details.unavailable'), 'fc-detail-intro-copy') + share;
            const website = scenario() === 'details-url-changed' ? 'https://project.example' : url.origin;
            const links = [
                ['dapps.details.website', website],
                ['dapps.details.terms', website + '/terms'],
                ['dapps.details.privacy', website + '/privacy'],
                ['dapps.details.support', website + '/support'],
            ];
            return (
                intro +
                C.note(
                    tx(
                        'Explore public Stellar assets, liquidity and payments. Review every wallet request separately.',
                        '探索公开的 Stellar 资产、流动性与支付，并逐次审阅钱包请求。',
                        '探索公開的 Stellar 資產、流動性與付款，並逐次審閱錢包請求。'
                    ),
                    'fc-detail-intro-copy'
                ) +
                `<div class="fc-card fc-detail-group">${C.pair(t('dapps.details.developer'), catalog.name + ' contributors')}${C.pair(t('dapps.details.networks'), catalog.networks.map(N.name).join(' / '))}</div>` +
                '<div class="fc-card fc-detail-links">' +
                links
                    .map(
                        ([key, link]) =>
                            `<div class="fc-detail-link"><h3>${e(t(key))}</h3><p class="fc-detail-origin">${e(link)}</p></div>`
                    )
                    .join('') +
                '</div>' +
                (website !== url.origin
                    ? C.note(t('dapps.details.launchUrlChanged'), 'warning') + C.note(catalog.url)
                    : '') +
                share
            );
        };
        const prompt = C.sheet({
            className: 'fc-dapp-detail-overlay',
            title: detailsTitle,
            headerAction: () =>
                online
                    ? `<button type="button" class="fc-icon-button fc-detail-refresh" data-c-action="refresh" aria-label="${e(t('dapps.details.retry'))}"${state === 'loading' ? ' disabled aria-busy="true"' : ''}>${C.icon('reload')}</button>`
                    : '',
            body,
            onAction(action) {
                if (action === 'refresh') {
                    state = 'loading';
                    prompt.update(detailsTitle, body);
                    setTimeout(() => {
                        state = 'ready';
                        prompt.update(detailsTitle, body);
                    }, 350);
                }
                if (action === 'share-details') {
                    if (scenario() === 'share-failed') {
                        prompt.error(() => t('dapps.browser.shareFailed'));
                        return;
                    }
                    F.copy(url.origin).then((ok) => {
                        if (!ok) prompt.error(() => t('dapps.browser.shareFailed'));
                        else F.notify(tx('Website address copied', '已复制网站地址', '已複製網站地址'));
                    });
                }
            },
        });
        prompt.el.dataset.reviewSurface = 'DS07';
    }
    const reviewShort = (value) => (value.length > 18 ? value.slice(0, 7) + '…' + value.slice(-7) : value);
    function reviewAddress(key, value, name = '') {
        return `<div class="fc-pair fc-review-address-row"><span>${e(t(key))}</span><details class="fc-review-address"><summary>${name ? `<b>${e(name)}</b>` : ''}<span>${e(reviewShort(value))}</span>${C.icon('next')}</summary><code>${e(value)}</code></details></div>`;
    }
    function reviewAmount(label, amount, code, issuer = '', contract = '') {
        const art = contract ? '' : window.FresnicaWallet?.assetArtwork({ code, issuer });
        const identity = contract || window.FresnicaWallet?.issuerDisplay({ code, issuer }) || issuer;
        return `<div class="fc-sign-payment-summary"><span class="fc-review-asset-icon" aria-hidden="true">${art || e(code.slice(0, 2))}</span><strong class="fc-sign-payment-amount" aria-label="${e(label + ': ' + amount + ' ' + code)}">${e(amount)} ${e(code)}</strong>${identity ? `<small class="fc-review-asset-issuer" title="${e(identity)}">${contract ? e(t('dapps.sign.contract')) + ': ' : ''}${e(reviewShort(identity))}</small>` : ''}<h3 class="fc-operation-title">${e(label)}</h3></div>`;
    }
    function operationBody(operation) {
        const pair = (key, value, mono = false) => C.pair(t(key), value, mono);
        const asset = 'USDC';
        if (operation === 'create-account')
            return (
                reviewAmount(t('dapps.sign.createAccount') + ' 1', '5', 'XLM') +
                reviewAddress('dapps.sign.destination', DESTINATION)
            );
        if (operation === 'path-payment-send')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.pathPayment'))} 1</h3>` +
                reviewAmount(t('dapps.sign.exactSend'), '20', 'XLM') +
                reviewAmount(t('dapps.sign.minimumReceive'), '4.9', 'USDC', ISSUER) +
                reviewAddress('dapps.sign.destination', DESTINATION) +
                pair('dapps.sign.issuer', ISSUER, true) +
                pair('dapps.sign.intermediateAssets', 'XLM → USDC')
            );
        if (operation === 'path-payment')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.pathPayment'))} 1</h3>` +
                reviewAmount(t('dapps.sign.maximumSend'), '20', 'XLM') +
                reviewAmount(t('dapps.sign.exactReceive'), '5', 'USDC', ISSUER) +
                reviewAddress('dapps.sign.destination', DESTINATION) +
                pair('dapps.sign.issuer', ISSUER, true) +
                pair('dapps.sign.intermediateAssets', 'XLM → USDC')
            );
        if (operation === 'trustline')
            return (
                `<h3 class="fc-operation-title">${e(t('dapps.sign.addTrustline'))} 1</h3>` +
                pair('dapps.sign.asset', asset) +
                pair('dapps.sign.issuer', ISSUER, true) +
                pair('dapps.sign.trustlineLimit', '1000000') +
                `<div class="fc-operation-note">${C.note(t('dapps.sign.trustlineReserve'))}</div>`
            );
        if (operation === 'contract-transfer' || operation === 'collateral')
            return (
                `<h3 class="fc-operation-title">${e(t(operation === 'collateral' ? 'dapps.sign.supplyCollateral' : 'dapps.sign.contractTransfer'))} 1</h3>` +
                reviewAmount(t('dapps.sign.amount'), '2.5', 'USDC', '', CONTRACT) +
                pair('dapps.sign.contract', CONTRACT, true) +
                reviewAddress('dapps.sign.destination', DESTINATION) +
                pair('dapps.sign.asset', 'USDC')
            );
        return null;
    }
    function reviewIdentity() {
        const listed = catalog && new URL(catalog.url).origin === url.origin ? catalog : null;
        return `<div class="fc-request-origin fc-sign-review-identity">${listed ? `<div class="fc-browser-app-icon" aria-hidden="true">${e(listed.name.trim().slice(0, 2).toUpperCase())}</div>` : C.icon('globe')}<span><strong>${e(listed?.name || url.hostname)}</strong><small>${e(url.origin)}</small></span></div>`;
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
        const identity = reviewIdentity();
        let body;
        if (request.kind === 'message') {
            const message = params.get('message') || `Sign in to ${url.hostname}\nAccount: ${address()}\nNonce: 753901`;
            body =
                `<div class="fc-review-message-identity">${identity}</div>` +
                `<section class="fc-sign-review-operation"><h3 class="fc-operation-title">${e(t('dapps.signMessage.payload'))}</h3><pre class="fc-message-payload">${e(JSON.stringify(message))}</pre></section>` +
                `<div class="fc-sign-review-meta fc-review-meta-group">${reviewAddress('dapps.sign.source', address(), account()?.name)}${pair('dapps.permission.network', network())}</div>` +
                C.note(t('dapps.signMessage.notice'));
        } else if (request.kind === 'authorization') {
            body =
                `<section class="fc-sign-review-operation">${reviewAmount(t('dapps.sign.supplyCollateral'), '2.5', 'USDC', '', CONTRACT)}</section>` +
                identity +
                `<div class="fc-sign-review-meta fc-review-meta-group">${reviewAddress('dapps.sign.source', address(), account()?.name)}${reviewAddress('dapps.sign.destination', DESTINATION)}${pair('dapps.permission.network', network())}${pair('dapps.signAuth.function', 'supply_collateral')}<details class="fc-review-technical"><summary>${e(tx('Authorization details', '授权详情', '授權詳情'))}${C.icon('next')}</summary>${pair('dapps.signAuth.nonce', '920841387055')}${pair('dapps.signAuth.expires', '65791234')}${reviewAddress('dapps.sign.contract', CONTRACT)}${pair('dapps.sign.hash', HASH, true)}</details></div>` +
                `<div class="fc-website-fallback-note fc-sign-auth-notice"><p>${e(t('dapps.signAuth.notice'))}</p></div>`;
        } else {
            const operation = operationBody(request.operation);
            const summary = operation ?? reviewAmount(t('dapps.sign.payment') + ' 1', '2.5', 'XLM');
            const recipient = operation === null ? reviewAddress('dapps.sign.destination', DESTINATION) : '';
            body =
                `<section class="fc-sign-review-operation">${summary}</section>` +
                identity +
                `<div class="fc-sign-review-meta fc-review-meta-group">${reviewAddress('dapps.sign.source', address(), account()?.name)}${recipient}${pair('dapps.permission.network', network())}${pair('dapps.sign.fee', '0.00001 XLM')}${pair('dapps.sign.memo', request.memo || t('dapps.sign.none'))}<details class="fc-review-technical"><summary>${e(tx('Transaction details', '交易详情', '交易詳情'))}${C.icon('next')}</summary>${pair('dapps.sign.sequence', '612345678901234')}${pair('dapps.sign.timeBounds', '1796068800 – 1796069100')}${pair('dapps.sign.hash', HASH, true)}</details></div>` +
                C.note(
                    t(request.operation === 'trustline' ? 'dapps.sign.addAssetNotice' : 'dapps.sign.message'),
                    request.operation === 'trustline' ? 'warning' : ''
                );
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
        body += `<div class="fc-sign-review-actions">${C.button('reject', t('dapps.sign.reject'), 'quiet', busy)}${C.button('sign', busy ? t('dapps.sign.signing') : tx('Continue', '继续', '繼續'), '', disabled)}</div>`;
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
                className: 'fc-sign-review-overlay',
                title: () => titleFor(kind),
                showClose: false,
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
                        reviewSurface: 'DS12',
                        title: tx('Enter App Passphrase', '输入应用密码', '輸入應用程式密碼'),
                        compact: true,
                        showPasswordToggle: true,
                        inputLabel: t('dapps.sign.passphrase'),
                        confirmLabel: t('passphrase.prompt.sign'),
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
            request.sheet.el.dataset.reviewSurface = { transaction: 'DS09', message: 'DS10', authorization: 'DS11' }[
                kind
            ];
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
                className: 'fc-sign-review-overlay',
                title: () => tx('Track contract token', '跟踪合约代币', '追蹤合約代幣'),
                showClose: false,
                body: () =>
                    `<div class="fc-review-message-identity">${reviewIdentity()}</div>` +
                    `<div class="fc-sign-review-meta fc-review-meta-group">${reviewAddress('assets.contract.id', CONTRACT)}${reviewAddress('dapps.sign.source', address(), account()?.name)}${C.pair(t('dapps.permission.network'), network())}</div>` +
                    C.note(t('assets.contract.privacy'), 'warning') +
                    `<div class="fc-sign-review-actions">${C.button('cancel', t('common.cancel'), 'quiet')}${C.button('track', t('dapps.contract.confirm'))}</div>`,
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
            prompt.el.dataset.reviewSurface = 'DS13';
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
        if (!canRequest() || activeRequest) return;
        ensureConnected(() => {
            const request = { kind: 'notification', captured: newContext() };
            activeRequest = request;
            request.timer = setTimeout(() => {
                if (activeRequest === request) finishRequest('expired');
            }, 30000);
            render();
        });
    }
    function answerNotification(allowed) {
        const request = activeRequest;
        if (request?.kind !== 'notification') return;
        if (!allowed) {
            finishRequest('cancelled');
            return;
        }
        if (document.hidden || request.captured !== newContext() || scenario() === 'notification-expired') {
            finishRequest('expired');
            return;
        }
        finishRequest('displayed', tx('Notification displayed.', '通知已显示。', '通知已顯示。'));
    }
    phone.addEventListener('click', (event) => {
        const action =
            event.target.closest('[data-browser-action]')?.dataset.browserAction ||
            event.target.closest('[data-c-action="close"],[data-c-action="android-outside"]')?.dataset.cAction;
        if (!action) return;
        if (action === 'close') closeBrowser();
        if (action === 'android-outside' && androidUnavailable && url && account() && !invalidated) {
            event.preventDefault();
            if (!F.openExternal(url.href) && !host.querySelector('.fc-browser-fallback-error'))
                host.querySelector('.fc-website-fallback')?.insertAdjacentHTML(
                    'beforeend',
                    '<div class="fc-browser-fallback-error">' + C.note(t('dapps.website.failed'), 'error') + '</div>'
                );
        }
        if (action === 'menu') showMenu();
        if (action === 'connect') connect();
        if (['transaction', 'message', 'authorization'].includes(action)) signRequest(action);
        if (action === 'track') trackContract();
        if (action === 'notification') notifyRequest();
        if (action === 'notification-allow') answerNotification(true);
        if (action === 'notification-cancel') answerNotification(false);
        const fromNavigationMenu = event.target.closest('.fc-browser-menu-nav');
        if (fromNavigationMenu && ['back', 'forward', 'reload'].includes(action)) activeMenu?.close();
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
        if (fromNavigationMenu && event.detail === 0) header.querySelector('[data-browser-action="menu"]')?.focus();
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
    const review = params.get('reviewSurface') || params.get('audit');
    if (!initialRequest && url && !error) {
        if (review === 'DS06') showMenu();
        if (review === 'DS07') showDetails();
    }
    if (initialRequest)
        setTimeout(() => {
            if (initialRequest === 'connect') connect();
            if (['transaction', 'message', 'authorization'].includes(initialRequest)) signRequest(initialRequest);
            if (initialRequest === 'track') trackContract();
            if (initialRequest === 'notification') notifyRequest();
        }, 0);
})();
