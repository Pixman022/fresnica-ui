/* Native Home, asset sheets and ChangeTrust UI. All values are local fixtures. */
(() => {
    'use strict';
    const W = window.FresnicaWallet;
    if (!W) return;
    const { F, S, t, tx, esc, icon, button, pairs, note, field, amount } = W;
    const page = document.body.dataset.walletPage;
    if (!['home', 'asset-details', 'manage-assets'].includes(page)) return;
    const root = W.phone();
    let category = W.query.get('category') || 'assets';
    let issuerConfirmed = false;
    let showFiat = false;
    let friendbotState = 'idle';
    const readingContracts = new Set();
    root.classList.add('wallet-home-native');
    let currentAssetSheet = null;
    const retry = () =>
        F.go(page === 'manage-assets' ? 'mobile-manage-assets.html' : 'mobile-demo-1-1.html', {
            scenario: 'ready',
            category,
        });
    const pickerChanged = () => window.dispatchEvent(new Event('fresnica-flow-20261130:home-picker-change'));
    const openAccount = () => {
        const review = new URL(location.href);
        const picker = window.FresnicaAccounts?.openPicker({
            opener: document.activeElement,
            reviewSelectionError:
                page === 'home' &&
                (review.searchParams.get('selection') === 'error' ||
                    review.searchParams.get('scenario') === 'select-error'),
            onSelect: renderHome,
            onAdd: () => F.go('mobile-settings-detail.html', { view: 'add-account' }),
            onClose: () => {
                if (page !== 'home') return;
                const current = new URL(location.href);
                if (current.searchParams.get('audit') === 'AS10') current.searchParams.delete('audit');
                if (current.searchParams.get('picker') === 'account') current.searchParams.delete('picker');
                if (current.searchParams.get('selection') === 'error') current.searchParams.delete('selection');
                if (current.searchParams.get('scenario') === 'select-error') current.searchParams.delete('scenario');
                if (current.href !== location.href) history.replaceState(null, '', current);
                pickerChanged();
            },
        });
        if (page === 'home' && picker) pickerChanged();
    };
    const setCategory = (next) => {
        category = next;
        W.closeSheet();
        renderHome();
    };
    const canShowFiat = () =>
        W.context().networkId === 'mainnet' &&
        W.capabilities().fresh &&
        !['quote-unavailable', 'quote-expired'].includes(W.scenario());
    const fiat = (value) => {
        const currency = S.settings().currency || 'USD';
        const rate = { USD: 0.3, EUR: 0.28, CNY: 2.13 }[currency] || 0.3;
        return (
            new Intl.NumberFormat(F.locale() === 'en' ? 'en-US' : 'zh-CN', {
                maximumFractionDigits: 2,
                minimumFractionDigits: 2,
            }).format(Number(value) * rate) +
            ' ' +
            currency
        );
    };
    // Reuse the original home artwork and row classes; the balances still come from the active context.
    const homeAssetIcons = new Map();
    for (const id of ['xlm', 'usdc', 'aqua']) {
        const original = root.querySelector(`.phone-list a[href$="asset=${id}"] .phone-asset-icon`);
        if (original) homeAssetIcons.set(id, original.innerHTML);
    }
    const homeAssetIcon = (asset) => homeAssetIcons.get(asset.id) || icon(asset.kind === 'native' ? 'wallet' : 'swap');
    const shortIssuer = (value) =>
        value && value.length > 12 ? `${value.slice(0, 4)}...${value.slice(-4)}` : value || '—';
    const issuedAmount = (value) => {
        const number = Number(value);
        return Number.isFinite(number)
            ? new Intl.NumberFormat(F.locale() === 'en' ? 'en-US' : 'zh-CN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 7,
              }).format(number)
            : '—';
    };
    const nativeRow = () => {
        const asset = W.asset('xlm');
        if (!asset) return '';
        const breakdown = W.nativeBreakdown();
        const reserved = S.settings().reserveDisplay !== false;
        return `<div class="phone-asset is-xlm wallet-native-pinned"><button type="button" class="wallet-native-identity" data-wallet-action="asset" data-asset="xlm" aria-label="${esc(t('home.asset.openNativeDetails'))}"><span class="phone-asset-icon">${homeAssetIcon(asset)}</span><span><b>XLM</b><small>${esc(W.issuerDisplay(asset))}</small></span></button><button type="button" class="wallet-native-amount phone-asset-amount" data-wallet-action="toggle-fiat" aria-label="${esc(t(canShowFiat() ? 'home.asset.toggleFiat' : 'home.asset.fiatUnavailable'))}"${canShowFiat() ? '' : ' disabled'}>${showFiat && canShowFiat() ? '≈ ' + esc(fiat(asset.balance)) : amount(asset.balance)}</button>${reserved ? `<button type="button" class="phone-asset-reserved wallet-reserve-row" data-wallet-action="asset" data-asset="xlm"><span>${icon('info')}${esc(tx('Reserved', '储备金额', '儲備金額'))}</span><strong>${breakdown ? amount(breakdown.reserved) : '—'} XLM</strong></button>` : ''}</div>`;
    };
    const assetRows = () => {
        const issued = W.assets().filter((asset) => asset.kind === 'credit');
        return issued.length
            ? issued
                  .map(
                      (asset) =>
                          `<a class="phone-asset" href="./mobile-asset-details.html?asset=${encodeURIComponent(asset.id)}" data-wallet-action="asset" data-asset="${esc(asset.id)}"><span class="phone-asset-icon">${homeAssetIcon(asset)}</span><div><b>${esc(asset.code)}</b><small>${esc(shortIssuer(asset.issuer))}</small></div><strong>${issuedAmount(asset.balance)}</strong></a>`
                  )
                  .join('')
            : '';
    };
    const contractRows = () => {
        const ctx = W.context();
        const rows = S.trackedAssets().filter(
            (item) => item.accountId === ctx.accountId && item.networkId === ctx.networkId
        );
        return (
            note(t('assets.contract.explanation')) +
            F.disclosure(t('assets.contract.privacy')) +
            `<div class="wallet-contract-track">${field('wallet-contract-id', t('assets.contract.id'), '', { placeholder: 'C…' })}${button(t('assets.contract.track'), 'track-contract', 'primary', !F.quick())}</div>` +
            '<div id="wallet-contract-error" role="alert"></div>' +
            (rows.length
                ? rows
                      .map(
                          (item) =>
                              `<div class="wallet-card wallet-contract-record"><div class="wallet-contract-identity"><span class="wallet-claim-asset-icon">${icon('coins')}</span><span class="wallet-contract-name"><strong>${esc(item.symbol || t('assets.contract.category'))}</strong><small>${esc(W.short(item.contractId))}</small>${item.name ? `<small>${esc(item.name)}</small>` : ''}</span><strong class="wallet-contract-balance">${esc(item.balance || t('assets.contract.unknown'))}</strong></div><div class="wallet-contract-meta"><small>${esc(t('assets.contract.lastObserved'))}: ${esc(item.observedAt ? new Date(item.observedAt).toLocaleString() : '—')}</small><button type="button" class="wallet-icon-button" data-wallet-action="refresh-contract" data-contract="${esc(item.contractId)}" aria-label="${esc(t('assets.contract.refresh'))}" title="${esc(t('assets.contract.refresh'))}"${readingContracts.has(item.contractId) ? ' disabled' : ''}>${icon('refresh')}</button><button type="button" class="wallet-icon-button" data-wallet-action="contract-more" data-contract="${esc(item.contractId)}" aria-label="${esc(t('claimable.technicalDetails'))}">${icon('ellipsis')}</button></div>${readingContracts.has(item.contractId) ? note(t('assets.contract.loading')) : ''}${item.status === 'error' ? note(t('assets.contract.balanceUnavailable'), 'error') : ''}</div>`
                      )
                      .join('')
                : note(t('assets.contract.empty')))
        );
    };
    function renderHome() {
        if (page === 'manage-assets') return;
        const caps = W.capabilities();
        const account = W.account();
        const summaryName = root.querySelector('.home11-wallet-name');
        const summaryAddress = root.querySelector('.home11-wallet-address');
        if (summaryName) {
            summaryName.textContent = W.accountName();
            summaryName.title = account ? summaryName.textContent : '';
        }
        if (summaryAddress) {
            const address = account?.address || '';
            summaryAddress.textContent =
                address.length > 20 ? `${address.slice(0, 10)}…${address.slice(-10)}` : address || '—';
            summaryAddress.title = address;
        }
        root.querySelector('.wallet-account-kind')?.remove();
        if (account && !caps.canSign) {
            const badge = document.createElement('small');
            badge.className = 'wallet-account-kind';
            badge.textContent = caps.classic ? tx('Read-only', '只读', '唯讀') : tx('Contract', '合约', '合約');
            root.querySelector('.home11-wallet-name-row')?.append(badge);
        }
        const network = root.querySelector('[data-home-network-label]');
        if (network) network.textContent = W.networkLabel();
        const quick = root.querySelector('.phone-quick');
        if (quick)
            quick.innerHTML = [
                ['send', 'nav.send', caps.canSend],
                ['swap', 'nav.swap', caps.canSwap],
                ['receive', 'receive.title', caps.canReceive],
            ]
                .map(
                    ([action, key, enabled]) =>
                        `<button type="button" class="gallery-quick-link" data-wallet-action="${action}"${enabled ? '' : ' disabled'}${!enabled ? ` title="${esc(t(caps.reasonKey || 'nav.accountUnavailable'))}"` : ''}><span class="phone-quick-icon">${icon(action)}</span>${esc(t(key))}</button>`
                )
                .join('');
        const list = root.querySelector('.phone-list');
        if (!list) return;
        if (!account) {
            list.innerHTML = `<div class="wallet-empty"><h2>${esc(t('nav.emptyNetworkTitle'))}</h2>${note(t('nav.emptyNetworkMessage'))}${button(t('settings.accounts'), 'accounts')}</div>`;
            return;
        }
        const categoryLabels = {
            assets: t('claimable.category.assets'),
            claimable: tx('Claimable balances', '待领取资产', '待領取資產'),
            pools: t('market.pools'),
            contracts: t('assets.contract.category'),
        };
        if (!caps.classic) category = 'assets';
        let content = '';
        if (W.scenario() === 'loading')
            content = `<div class="wallet-loading" role="status" aria-label="${esc(t('home.asset.loading'))}"></div>${note(t('home.asset.loading'))}${button(t('balance.cache.retry'), 'refresh')}`;
        else if (!caps.classic) content = note(t('trustlines.unsupported.message'));
        else if (!caps.active) {
            const cached = W.scenario() === 'inactive-cached';
            content = `<div class="wallet-inactive"><h2>${esc(t(cached ? 'home.inactive.staleTitle' : 'home.inactive.title'))}</h2>${note(t(cached ? 'balance.cache.inactive' : 'home.inactive.fundMessage'))}<button type="button" class="wallet-address wallet-address-block" data-wallet-action="copy-address">${esc(account.address)}</button>${!cached && W.context().networkId === 'testnet' ? `<div class="wallet-stack">${button(t(friendbotState === 'funding' ? 'home.friendbot.funding' : 'home.friendbot.action'), 'friendbot', 'primary', friendbotState === 'funding')}</div>` : ''}${friendbotState === 'error' ? note(t('home.friendbot.error'), 'error') : ''}<div class="wallet-stack">${button(t('home.inactive.refreshAction'), 'refresh')}</div></div>`;
        } else if (['error', 'offline-empty'].includes(W.scenario()))
            content = note(t('home.asset.error'), 'error') + button(t('balance.cache.retry'), 'refresh');
        else {
            if (!caps.fresh)
                content +=
                    note(t(W.scenario() === 'stale' ? 'balance.cache.stale' : 'balance.cache.failed'), 'warning') +
                    button(t('balance.cache.retry'), 'refresh');
            if (category === 'assets') content += assetRows();
            if (category === 'contracts') content += contractRows();
            if (category === 'claimable')
                content += window.FresnicaMarkets?.claimableMarkup() || note(t('claimable.empty'));
            if (category === 'pools') content += window.FresnicaMarkets?.poolsMarkup() || note(t('market.empty'));
        }
        list.innerHTML = `<div class="phone-list-header wallet-home-list-header"><button type="button" class="home11-category-trigger" data-wallet-action="category" aria-haspopup="dialog"><span>${esc(categoryLabels[category] || categoryLabels.assets)}</span>${icon('down')}</button><div class="home11-asset-header-actions">${category === 'assets' ? `<button type="button" class="phone-asset-add" data-wallet-action="add-asset" aria-label="${esc(t('trustlines.add.title'))}"${caps.canManageAssets ? '' : ' disabled'}>${icon('plus')}${esc(tx('Add', '添加', '新增'))}</button>` : category === 'pools' && caps.active && caps.classic ? `<button type="button" class="wallet-icon-button" data-wallet-action="market-refresh" aria-label="${esc(t('market.refresh'))}" title="${esc(t('market.refresh'))}">${icon('refresh')}</button>` : ''}</div></div>${category === 'assets' && caps.classic && caps.active && !['loading', 'error', 'offline-empty'].includes(W.scenario()) ? nativeRow() : ''}${caps.reasonKey && !caps.canSend && caps.active ? note(t(caps.reasonKey)) : ''}<div class="wallet-home-category" data-wallet-category="${category}">${content}</div>`;
        root.querySelector('#wallet-contract-id')?.addEventListener('input', (event) => {
            const track = root.querySelector('[data-wallet-action="track-contract"]');
            if (track) track.disabled = !F.quick() && !/^C[A-Z2-7]{55}$/.test(event.target.value.trim());
        });
    }
    const openCategories = () => {
        const caps = W.capabilities();
        const claimableAvailable =
            caps.classic && (S.settings().developerMode || W.scenario() !== 'claimable-undiscovered');
        const available = [
            ['assets', 'claimable.category.assets'],
            ...(claimableAvailable ? [['claimable', 'claimable.category.claimable']] : []),
            ...(caps.classic && W.scenario() !== 'unavailable'
                ? [
                      ['pools', 'market.pools'],
                      ['contracts', 'assets.contract.category'],
                  ]
                : []),
        ];
        const modal = W.sheet({
            title: t('claimable.category.choose'),
            content:
                available
                    .map(
                        ([key, label]) =>
                            `<button type="button" class="wallet-list-option" data-category="${key}"><strong>${esc(key === 'claimable' ? tx('Claimable balances', '待领取资产', '待領取資產') : t(label))}</strong>${category === key ? icon('check') : ''}</button>`
                    )
                    .join('') +
                (caps.classic
                    ? `<button type="button" class="wallet-list-option" data-wallet-action="orders"><strong>${esc(t('market.orders'))}</strong>${icon('chevron')}</button>`
                    : ''),
        });
        modal.body.addEventListener('click', (event) => {
            const target = event.target.closest('[data-category]');
            if (target) setCategory(target.dataset.category);
        });
    };
    function openAssetDetails(id) {
        const asset = W.asset(id);
        const caps = W.capabilities();
        issuerConfirmed = false;
        if (!asset) {
            W.sheet({ title: t('home.asset.balanceTitle'), content: note(t('home.asset.missing')) });
            return;
        }
        const sourceKey = F.contextKey();
        const native = asset.kind === 'native';
        const content = () => {
            if (W.scenario() === 'loading') return note(t('home.asset.loading'));
            if (W.scenario() === 'error')
                return note(t('home.asset.error'), 'error') + button(t('balance.cache.retry'), 'refresh');
            if (!caps.active) return note(t('home.asset.inactive'));
            if (!caps.classic) return note(t('home.asset.accountUnavailable'));
            if (W.scenario() === 'asset-missing') return note(t('home.asset.missing'));
            let html = !caps.fresh ? note(t('balance.cache.stale'), 'warning') : '';
            html += `<div class="wallet-amount">${amount(asset.balance)} <small>${esc(asset.code)}</small></div>`;
            if (native) {
                html += pairs([
                    [t('home.asset.accountBalance'), `${amount(asset.balance)} XLM`],
                    [t('home.asset.available'), !W.nativeBreakdown() ? '—' : `${amount(asset.available)} XLM`],
                ]);
                if (!W.nativeBreakdown())
                    return (
                        html +
                        note(t('home.asset.availableUnavailable')) +
                        note(t('home.asset.reservedUnavailable')) +
                        button(t('balance.cache.retry'), 'refresh')
                    );
                if (!caps.canSign) html += note(t('home.asset.readOnlySpendable'));
                html +=
                    `<h3 class="wallet-section-title">${esc(t('home.asset.reserved'))}</h3>` +
                    pairs(
                        [
                            'reserved',
                            'baseReserve',
                            'grossEntryReserve',
                            'sponsorshipOffset',
                            'sellingLiabilities',
                            'subentries',
                            'sponsoring',
                            'sponsored',
                        ].map((key) => [
                            t(`home.asset.${key}`),
                            amount(W.nativeBreakdown()[key]) +
                                (['subentries', 'sponsoring', 'sponsored'].includes(key) ? '' : ' XLM'),
                        ])
                    );
                html += `<h3 class="wallet-section-title">${esc(t('home.asset.trustlines'))}</h3>`;
                html +=
                    W.assets()
                        .filter((item) => item.kind === 'credit')
                        .map((item) =>
                            pairs([
                                [
                                    item.code,
                                    t(
                                        item.authorized
                                            ? 'home.asset.trustlineAuthorized'
                                            : 'home.asset.trustlineRestricted'
                                    ),
                                ],
                                [t('home.asset.issuer'), item.issuer, { address: true }],
                            ])
                        )
                        .join('') || note(t('home.asset.noTrustlines'));
                html += note(t('home.asset.trustlineReserveNote'));
            } else {
                html += `<div class="wallet-card"><div class="wallet-pair wallet-pair-address"><span>${esc(t('home.asset.issuer'))}</span><button type="button" class="wallet-issuer-copy" data-wallet-action="copy-issuer"><code class="wallet-address">${esc(asset.issuer)}</code><small>${esc(t('home.asset.copyIssuer'))}</small></button><div data-issuer-warning></div></div>${W.pair(t('home.asset.limit'), amount(asset.limit))}${W.pair(t('assets.availability.available'), amount(asset.available))}${W.pair(t('assets.availability.sellingLiabilities'), amount(asset.sellingLiabilities))}${W.pair(t('assets.availability.buyingLiabilities'), amount(asset.buyingLiabilities))}${W.pair(t('assets.availability.receivingCapacity'), amount(Number(asset.limit) - Number(asset.balance) - Number(asset.buyingLiabilities)))}${W.pair(t('assets.availability.authorization'), t(asset.authorized ? 'assets.availability.authorization.authorized' : 'assets.availability.authorization.unauthorized'))}${W.pair(t('assets.availability.clawback'), t(asset.clawback ? 'assets.availability.enabled' : 'assets.availability.disabled'))}</div>`;
                if (asset.clawback) html += note(t('assets.availability.clawbackHint'));
                const remove =
                    caps.canManageAssets &&
                    Number(asset.balance) === 0 &&
                    Number(asset.sellingLiabilities) === 0 &&
                    Number(asset.buyingLiabilities) === 0;
                html += `<div class="wallet-stack">${button(t('home.asset.send'), 'asset-send', 'primary', !caps.canSend || !asset.authorized || Number(asset.available) <= 0)}${button(t('home.asset.remove'), 'asset-remove', 'quiet', !remove)}</div>`;
                if (!remove) html += note(t('home.asset.removeUnavailable'));
                if (caps.reasonKey) html += note(t(caps.reasonKey));
            }
            if (!caps.fresh)
                html += `<div class="wallet-stack">${button(t('balance.cache.retry'), 'refresh', 'quiet')}</div>`;
            return html;
        };
        currentAssetSheet = W.sheet({
            title: native ? t('home.asset.balanceTitle') : asset.code,
            large: true,
            id: 'asset-details',
            content: content(),
            onClose: () => {
                currentAssetSheet = null;
            },
        });
        W.bindActions(currentAssetSheet.body, {
            'copy-issuer': async () => {
                if (sourceKey !== F.contextKey()) return currentAssetSheet?.close();
                if (!issuerConfirmed) {
                    issuerConfirmed = true;
                    currentAssetSheet.body.querySelector('[data-issuer-warning]').innerHTML = note(
                        t('home.asset.copyIssuerWarning'),
                        'warning'
                    );
                    return;
                }
                const ok = await F.copy(asset.issuer);
                F.notify(t(ok ? 'accounts.copy.success' : 'accounts.copy.error'));
            },
            'asset-send': () => {
                currentAssetSheet.close('send');
                F.go('mobile-send.html', { asset: asset.id });
            },
            'asset-remove': () => {
                currentAssetSheet.close('remove');
                F.go('mobile-manage-assets.html', { action: 'remove', asset: asset.id, from: 'asset' });
            },
            refresh: (_, event) => {
                event.stopPropagation();
                F.go('mobile-asset-details.html', { asset: id, scenario: 'ready' });
            },
        });
    }
    function openAddAsset() {
        const sourceNames = ['Lobstr', 'Soroswap', 'StellarExpert'];
        const configured = W.context().networkId === 'mainnet' && W.scenario() !== 'no-catalog';
        let mode = configured ? 'list' : 'manual';
        const directory = [
            ...W.baseAssets.filter((item) => item.kind === 'credit'),
            {
                id: 'eurc',
                code: 'EURC',
                issuer: W.issuerB,
                kind: 'credit',
                balance: '0',
                available: '0',
                limit: '922337203685.4775807',
                sellingLiabilities: '0',
                buyingLiabilities: '0',
                authorized: true,
                clawback: false,
            },
        ];
        let enabledSources = [...sourceNames];
        let selectedId = 'eurc';
        let query = '';
        let manualCode = '';
        let manualIssuer = '';
        let manualUrl = '';
        let lookupLoaded = false;
        let urlLoading = false;
        let catalogState = W.scenario();
        let requestEpoch = 0;
        const contextKey = F.contextKey();
        const modal = W.sheet({
            title: t('trustlines.add.title'),
            id: 'add-asset',
            content: '',
            onClose: () => {
                requestEpoch += 1;
            },
        });
        const header = modal.overlay.querySelector('.wallet-sheet-header');
        header.classList.add('wallet-add-asset-header');
        const refreshButton = document.createElement('button');
        refreshButton.type = 'button';
        refreshButton.className = 'wallet-icon-button';
        refreshButton.dataset.walletAction = 'refresh-catalog';
        refreshButton.setAttribute('aria-label', t('preferences.refresh'));
        refreshButton.innerHTML = icon('refresh');
        header.querySelector('[data-wallet-dismiss]').before(refreshButton);
        const error = (key) => {
            const target = modal.body.querySelector('[data-add-error]');
            if (target) target.innerHTML = note(t(key), 'error');
        };
        const readManual = () => {
            manualCode = modal.body.querySelector('#wallet-asset-code')?.value.trim() || manualCode;
            manualIssuer = modal.body.querySelector('#wallet-asset-issuer')?.value.trim() || manualIssuer;
            manualUrl = modal.body.querySelector('#wallet-asset-domain')?.value.trim() || manualUrl;
        };
        const held = (item) =>
            W.assets().some((existing) => existing.code === item.code && existing.issuer === item.issuer);
        const matches = () =>
            enabledSources.length
                ? directory.filter((item) =>
                      `${item.code} ${item.issuer}`.toLowerCase().includes(query.toLowerCase().trim())
                  )
                : [];
        const candidate = () =>
            mode === 'manual'
                ? /^[A-Za-z0-9]{1,12}$/.test(manualCode) && W.validAddress(manualIssuer)
                    ? { code: manualCode, issuer: manualIssuer }
                    : F.quick()
                      ? { code: 'EURC', issuer: W.issuerB }
                      : null
                : matches().find((item) => item.id === selectedId);
        const canAdd = () => {
            const chosen = candidate();
            return (
                !!chosen &&
                !held(chosen) &&
                W.capabilities().canManageAssets &&
                !urlLoading &&
                (mode === 'manual' || !['catalog-loading', 'catalog-error'].includes(catalogState))
            );
        };
        const updateSubmit = () => {
            refreshButton.hidden = mode === 'manual' || !configured;
            refreshButton.disabled =
                !enabledSources.length || ['catalog-loading', 'catalog-cache-refreshing'].includes(catalogState);
            const submit = modal.body.querySelector('[data-wallet-action="add-selected"]');
            if (submit) submit.disabled = !canAdd();
            const load = modal.body.querySelector('[data-wallet-action="load-catalog"]');
            if (load) load.disabled = !manualUrl.trim() || urlLoading;
        };
        const renderList = () => {
            const target = modal.body.querySelector('[data-directory-results]');
            if (!target) return;
            if (!configured) {
                target.innerHTML = note(t('trustlines.add.networkListUnavailable'));
                updateSubmit();
                return;
            }
            if (catalogState === 'catalog-loading') {
                target.innerHTML =
                    '<div class="wallet-loading" role="status"></div>' + note(t('trustlines.add.loading'));
                updateSubmit();
                return;
            }
            if (catalogState === 'catalog-error') {
                target.innerHTML =
                    note(t('trustlines.add.loadError'), 'error') + button(t('trustlines.add.retry'), 'retry-catalog');
                updateSubmit();
                return;
            }
            const statusKeys = {
                'partial-catalog': 'trustlines.add.partialSourcesFailed',
                'catalog-cache': 'trustlines.add.cachedList',
                'catalog-cache-refreshing': 'trustlines.add.cacheRefreshing',
                'catalog-cache-error': 'trustlines.add.cacheRefreshFailed',
            };
            const rows = matches();
            target.innerHTML =
                (statusKeys[catalogState]
                    ? note(t(statusKeys[catalogState]), 'warning') +
                      (catalogState.includes('error') || catalogState === 'partial-catalog'
                          ? button(t('trustlines.add.retry'), 'retry-catalog', 'quiet')
                          : '')
                    : '') +
                (rows.length
                    ? rows
                          .map(
                              (item) =>
                                  `<button type="button" class="wallet-list-option" data-add-asset="${item.id}" aria-pressed="${selectedId === item.id}"${held(item) ? ' disabled' : ''}><span><strong>${esc(item.code)}</strong><small>${esc(W.short(item.issuer))}</small></span><span>${held(item) ? esc(t('trustlines.add.added')) : selectedId === item.id ? icon('check') : ''}</span></button>`
                          )
                          .join('')
                    : note(
                          t(
                              enabledSources.length
                                  ? query
                                      ? 'trustlines.add.noMatch'
                                      : 'trustlines.add.empty'
                                  : 'trustlines.add.emptySources'
                          )
                      ));
            updateSubmit();
        };
        const refreshCatalog = () => {
            catalogState = 'ready';
            renderList();
        };
        refreshButton.addEventListener('click', refreshCatalog);
        const render = () => {
            modal.body.innerHTML =
                note(t(mode === 'manual' ? 'trustlines.add.manualDescription' : 'trustlines.add.listDescription')) +
                (!W.capabilities().fresh ? note(t('assets.availability.refreshRequired'), 'warning') : '') +
                (mode === 'list'
                    ? (configured
                          ? `<div class="wallet-chips">${sourceNames.map((source) => `<button type="button" class="wallet-chip" role="checkbox" aria-checked="${enabledSources.includes(source)}" aria-pressed="${enabledSources.includes(source)}" data-directory-source="${source}">${enabledSources.includes(source) ? '✓ ' : ''}${source}</button>`).join('')}</div><div class="wallet-search">${icon('search')}<input data-directory-search value="${esc(query)}" placeholder="${esc(t('trustlines.add.search'))}" aria-label="${esc(t('trustlines.add.search'))}"/></div>`
                          : '') + '<div data-directory-results></div>'
                    : (!configured ? note(t('trustlines.add.networkListUnavailable')) : '') +
                      field('wallet-asset-domain', t('trustlines.add.domain'), manualUrl, {
                          placeholder: 'https://…',
                          disabled: urlLoading,
                      }) +
                      button(
                          t(urlLoading ? 'trustlines.add.loading' : 'trustlines.add.load'),
                          'load-catalog',
                          'secondary',
                          !manualUrl || urlLoading
                      ) +
                      (lookupLoaded
                          ? `<button type="button" class="wallet-list-option" data-wallet-action="pick-directory"><span><strong>EURC</strong><small>${esc(W.short(W.issuerB))}</small></span>${manualCode === 'EURC' && manualIssuer === W.issuerB ? icon('check') : ''}</button>`
                          : '') +
                      '<div class="wallet-section-title"></div>' +
                      field('wallet-asset-code', t('trustlines.add.assetCode'), manualCode, {
                          maxlength: 12,
                          placeholder: t('trustlines.add.assetCodePlaceholder'),
                          disabled: urlLoading,
                      }) +
                      field('wallet-asset-issuer', t('trustlines.add.issuer'), manualIssuer, {
                          maxlength: 56,
                          placeholder: t('trustlines.add.issuerPlaceholder'),
                          disabled: urlLoading,
                      })) +
                '<div data-add-error role="alert"></div>' +
                `<div class="wallet-stack wallet-add-asset-actions">${button(t(mode === 'manual' ? 'trustlines.add.list' : 'trustlines.add.manual'), 'toggle-catalog-mode')}${button(t('trustlines.add.addAndSign'), 'add-selected', 'primary', !canAdd())}</div>`;
            modal.body.querySelector('[data-directory-search]')?.addEventListener('input', (event) => {
                query = event.target.value;
                renderList();
            });
            modal.body
                .querySelectorAll('#wallet-asset-domain,#wallet-asset-code,#wallet-asset-issuer')
                .forEach((input) =>
                    input.addEventListener('input', () => {
                        manualCode = modal.body.querySelector('#wallet-asset-code')?.value.trim() || '';
                        manualIssuer = modal.body.querySelector('#wallet-asset-issuer')?.value.trim() || '';
                        manualUrl = modal.body.querySelector('#wallet-asset-domain')?.value.trim() || '';
                        updateSubmit();
                    })
                );
            renderList();
            updateSubmit();
        };
        modal.body.addEventListener('click', (event) => {
            const source = event.target.closest('[data-directory-source]');
            if (source) {
                const name = source.dataset.directorySource;
                enabledSources = enabledSources.includes(name)
                    ? enabledSources.filter((item) => item !== name)
                    : [...enabledSources, name];
                render();
            }
            const asset = event.target.closest('[data-add-asset]');
            if (asset && !asset.disabled) {
                selectedId = asset.dataset.addAsset;
                renderList();
            }
        });
        W.bindActions(modal.body, {
            'toggle-catalog-mode': () => {
                readManual();
                mode = mode === 'manual' ? 'list' : 'manual';
                render();
            },
            'retry-catalog': refreshCatalog,
            'load-catalog': () => {
                readManual();
                let parsed;
                try {
                    parsed = new URL(/^[a-z]+:/i.test(manualUrl) ? manualUrl : `https://${manualUrl}`);
                } catch {
                    return error('trustlines.add.manualUrlError');
                }
                if (
                    parsed.protocol !== 'https:' ||
                    !parsed.hostname.includes('.') ||
                    parsed.username ||
                    parsed.password
                )
                    return error('trustlines.add.manualUrlError');
                urlLoading = true;
                lookupLoaded = false;
                const lease = ++requestEpoch;
                render();
                setTimeout(() => {
                    if (lease !== requestEpoch || contextKey !== F.contextKey() || !modal.overlay.isConnected) return;
                    urlLoading = false;
                    if (['catalog-error', 'manual-url-error'].includes(W.scenario())) {
                        render();
                        error('trustlines.add.manualUrlError');
                        return;
                    }
                    lookupLoaded = true;
                    manualCode = 'EURC';
                    manualIssuer = W.issuerB;
                    render();
                }, 280);
            },
            'pick-directory': () => {
                readManual();
                manualCode = 'EURC';
                manualIssuer = W.issuerB;
                render();
            },
            'add-selected': () => {
                readManual();
                const chosen = candidate();
                if (!chosen) return error('trustlines.error.invalidAsset');
                if (held(chosen)) return error('trustlines.error.alreadyExists');
                if (!canAdd()) return;
                modal.close('selected');
                F.go('mobile-manage-assets.html', {
                    action: 'add',
                    asset: chosen.code,
                    issuer: chosen.issuer,
                    from: page === 'manage-assets' ? 'manage-assets' : 'home',
                });
            },
        });
        render();
    }
    let manageEpoch = 0;
    let manage = {
        step: 'list',
        action: '',
        asset: null,
        limit: '',
        editing: '',
        error: '',
        outcome: '',
        passphrase: '',
        busy: false,
        captured: F.contextKey(),
    };
    function renderManage() {
        if (page !== 'manage-assets') return;
        const caps = W.capabilities();
        let content = '';
        let footer = '';
        let title = t('trustlines.title');
        let back = 'home';
        if (manage.step === 'preparing') {
            title = t('trustlines.review.title');
            back = 'manage-back';
            content = '<div class="wallet-loading" role="status"></div>' + note(t('trustlines.review.preparing'));
        } else if (manage.step === 'review') {
            title = t('trustlines.review.title');
            back = 'manage-back';
            content =
                pairs([
                    [t(`trustlines.review.action.${manage.action}`), manage.asset.code],
                    [t('trustlines.review.source'), W.account()?.address || '—', { address: true }],
                    [t('trustlines.add.assetCode'), manage.asset.code],
                    [t('trustlines.add.issuer'), manage.asset.issuer, { address: true }],
                    [
                        t('trustlines.review.resultingLimit'),
                        manage.action === 'remove' ? t('trustlines.review.removeLimit') : manage.limit,
                    ],
                    [t('trustlines.review.fee'), t('trustlines.review.feeValue', { fee: '100' })],
                    [t('trustlines.review.expectedAuthorization'), t('trustlines.authorization.status.full')],
                    [
                        t('trustlines.review.expectedClawback'),
                        t(manage.asset.clawback ? 'trustlines.state.enabled' : 'trustlines.state.disabled'),
                    ],
                ]) +
                F.disclosure(t('trustlines.authorization.description')) +
                field('wallet-trustline-passphrase', t('trustlines.authorization.appPassphrase'), '', {
                    type: 'password',
                    placeholder: t('trustlines.authorization.appPassphrasePlaceholder'),
                    disabled: manage.busy,
                }) +
                (manage.error ? note(t(manage.error), 'error') : '');
            footer = W.slider(
                t(manage.busy ? 'trustlines.authorization.submitting' : 'trustlines.authorization.slideToAuthorize'),
                manage.busy || !caps.canManageAssets
            );
        } else if (manage.step === 'result') {
            content = W.result('trustlines', manage.outcome);
            footer = button(t('trustlines.result.done'), 'home', 'primary');
        } else if (!caps.classic) content = note(t('trustlines.unsupported.message'));
        else if (!caps.active) content = note(t('home.inactive.fundMessage'));
        else if (['error', 'loading'].includes(W.scenario()))
            content =
                note(t(W.scenario() === 'loading' ? 'trustlines.loading.message' : 'trustlines.load.errorMessage')) +
                button(t('trustlines.retry'), 'refresh');
        else {
            content =
                W.accountCard({ hideLabel: true, shortAddress: true }) +
                (caps.reasonKey ? note(t(caps.reasonKey)) : '') +
                `<h2 class="wallet-section-title">${esc(t('trustlines.assets.section'))}</h2>`;
            const lines = W.assets().filter((item) => item.kind === 'credit');
            content += lines.length
                ? lines
                      .map(
                          (item) =>
                              `<section class="wallet-card"><div class="wallet-asset-manage-heading"><strong>${esc(item.code)}</strong><small class="wallet-address" title="${esc(item.issuer)}">${esc(W.short(item.issuer))}</small></div>${W.pair(t('trustlines.asset.balance', { balance: amount(item.balance) }), t('trustlines.asset.limit', { limit: amount(item.limit) }))}<div class="wallet-inline-actions">${button(t('trustlines.asset.setLimit'), 'limit', 'secondary', !caps.canManageAssets, `data-asset="${esc(item.id)}"`)}${button(t('trustlines.asset.remove'), 'remove', 'quiet', !caps.canManageAssets, `data-asset="${esc(item.id)}"`)}</div>${manage.editing === item.id ? `<div class="wallet-inline-editor">${field('wallet-limit', t('trustlines.limit.inputLabel', { code: item.code }), manage.limit, { inputmode: 'decimal', hint: t('trustlines.limit.helper') })}<div class="wallet-inline-actions">${button(t('trustlines.limit.cancel'), 'cancel-limit')}${button(t('trustlines.limit.review'), 'review-limit', 'primary')}</div>${manage.error ? note(t(manage.error), 'error') : ''}</div>` : ''}</section>`
                      )
                      .join('')
                : note(t('trustlines.assets.emptyMessage'));
            content +=
                manage.error && !manage.editing
                    ? note(t(manage.error), 'error') +
                      (manage.asset && manage.action ? button(t('trustlines.retry'), 'prepare-retry') : '')
                    : '';
            footer = button(t('trustlines.add.title'), 'add-asset', 'primary', !caps.canManageAssets);
        }
        W.renderPage(title, content, footer, { back });
        root.dataset.reviewStage =
            manage.step === 'result'
                ? 'W12'
                : manage.step === 'review'
                  ? 'W11'
                  : root.querySelector('.wallet-inline-editor')
                    ? 'W10'
                    : 'W09';
        if (manage.step === 'review') {
            W.bindSlide(root, () => {
                const passphrase = root.querySelector('#wallet-trustline-passphrase')?.value || '';
                if (!F.quick() && !passphrase) {
                    manage.error = 'trustlines.authorization.passphraseRequired';
                    renderManage();
                    return;
                }
                if (manage.captured !== F.contextKey() || Date.now() >= manage.expires || W.scenario() === 'expired') {
                    manage.error = 'trustlines.error.reviewExpired';
                    renderManage();
                    return;
                }
                if (W.scenario() === 'wrong-passphrase') {
                    manage.error = 'trustlines.error.invalidPassphrase';
                    renderManage();
                    return;
                }
                if (manage.busy) return;
                manage.busy = true;
                manage.passphrase = '';
                const epoch = ++manageEpoch;
                const captured = F.contextKey();
                renderManage();
                setTimeout(() => {
                    if (epoch !== manageEpoch || captured !== F.contextKey()) return;
                    manage.outcome = W.outcome();
                    manage.step = 'result';
                    if (manage.outcome === 'submitted') {
                        const items = W.assets();
                        if (manage.action === 'add')
                            items.push({
                                ...manage.asset,
                                balance: '0',
                                available: '0',
                                limit: manage.limit,
                                sellingLiabilities: '0',
                                buyingLiabilities: '0',
                                authorized: true,
                            });
                        if (manage.action === 'setLimit') {
                            const item = items.find((item) => item.id === manage.asset.id);
                            if (item) item.limit = manage.limit;
                        }
                        W.saveAssets(
                            manage.action === 'remove' ? items.filter((item) => item.id !== manage.asset.id) : items
                        );
                    }
                    manage.busy = false;
                    renderManage();
                }, 220);
            });
        }
    }
    const prepareManage = (action, asset, limit) => {
        if (!W.capabilities().canManageAssets) {
            manage.error = 'trustlines.error.classicOnly';
            renderManage();
            return;
        }
        if (!asset || !/^[A-Za-z0-9]{1,12}$/.test(asset.code) || !W.validAddress(asset.issuer)) {
            manage.error = 'trustlines.error.invalidAsset';
            renderManage();
            return;
        }
        if (
            action === 'remove' &&
            [asset.balance, asset.sellingLiabilities, asset.buyingLiabilities].some((value) => Number(value) !== 0)
        ) {
            manage.error = 'trustlines.error.removeNonzero';
            renderManage();
            return;
        }
        if (action === 'add' && W.assets().some((item) => item.code === asset.code && item.issuer === asset.issuer)) {
            manage.error = 'trustlines.error.alreadyExists';
            renderManage();
            return;
        }
        if (asset.issuer === W.account()?.address) {
            manage.error = 'trustlines.error.ownAsset';
            renderManage();
            return;
        }
        manage = {
            ...manage,
            step: 'preparing',
            action,
            asset,
            limit: limit || '922337203685.4775807',
            error: '',
            captured: F.contextKey(),
            busy: false,
            expires: Date.now() + 120000,
        };
        const epoch = ++manageEpoch;
        renderManage();
        setTimeout(() => {
            if (epoch !== manageEpoch || manage.captured !== F.contextKey()) return;
            const requestedError = W.scenario().startsWith('trustline-error-')
                ? `trustlines.error.${W.scenario().slice('trustline-error-'.length)}`
                : '';
            if (
                W.scenario() === 'trustline-prepare-error' ||
                (requestedError && t(requestedError) !== requestedError)
            ) {
                manage.step = 'list';
                manage.error = requestedError || 'trustlines.error.generic';
            } else manage.step = 'review';
            renderManage();
        }, 260);
    };
    W.bindActions(root, {
        'toggle-fiat': () => {
            if (canShowFiat()) {
                showFiat = !showFiat;
                renderHome();
            }
        },
        send: () => F.go('mobile-send.html'),
        swap: () => F.go('mobile-swap.html'),
        receive: () =>
            window.FresnicaRequest?.openReceive ? window.FresnicaRequest.openReceive() : F.go('mobile-receive.html'),
        accounts: () => F.go('mobile-settings-detail.html', { view: 'accounts' }),
        category: openCategories,
        asset: (node) => openAssetDetails(node.dataset.asset),
        'add-asset': openAddAsset,
        orders: () => {
            W.closeSheet();
            F.go('mobile-markets.html', { view: 'orders' });
        },
        refresh: retry,
        friendbot: () => {
            if (friendbotState === 'funding') return;
            friendbotState = 'funding';
            renderHome();
            const key = F.contextKey();
            setTimeout(() => {
                if (key !== F.contextKey()) return;
                if (W.scenario() === 'friendbot-error') {
                    friendbotState = 'error';
                    renderHome();
                    return;
                }
                W.set('activation', true);
                W.set('native-breakdown', {
                    reserved: '1',
                    baseReserve: '1',
                    grossEntryReserve: '0',
                    sponsorshipOffset: '0',
                    sellingLiabilities: '0',
                    subentries: '0',
                    sponsoring: '0',
                    sponsored: '0',
                });
                W.saveAssets([{ ...W.baseAssets[0], balance: '10000.0000000', available: '9998.9999900' }]);
                friendbotState = 'idle';
                retry();
            }, 280);
        },
        'copy-address': async () =>
            F.notify(t((await F.copy(W.account()?.address || '')) ? 'accounts.copy.success' : 'accounts.copy.error')),
        'track-contract': () => {
            const input = root.querySelector('#wallet-contract-id');
            let id = input?.value.trim() || '';
            if (F.quick() && !/^C[A-Z2-7]{55}$/.test(id)) id = W.contractId;
            if (!/^C[A-Z2-7]{55}$/.test(id)) {
                root.querySelector('#wallet-contract-error').innerHTML = note(t('assets.contract.error'), 'error');
                return;
            }
            const ctx = W.context();
            const records = S.trackedAssets();
            if (
                !records.some(
                    (item) =>
                        item.accountId === ctx.accountId && item.networkId === ctx.networkId && item.contractId === id
                )
            )
                records.push({
                    accountId: ctx.accountId,
                    networkId: ctx.networkId,
                    contractId: id,
                    status: W.scenario() === 'contract-error' ? 'error' : 'unknown',
                    balance: null,
                    observedAt: null,
                });
            S.saveTrackedAssets(records);
            renderHome();
        },
        'refresh-contract': (node) => {
            const id = node.dataset.contract;
            if (readingContracts.has(id)) return;
            const captured = F.contextKey();
            readingContracts.add(id);
            renderHome();
            setTimeout(() => {
                readingContracts.delete(id);
                if (captured !== F.contextKey()) return;
                S.saveTrackedAssets(
                    S.trackedAssets().map((item) =>
                        item.contractId === id &&
                        item.accountId === W.context().accountId &&
                        item.networkId === W.context().networkId
                            ? {
                                  ...item,
                                  status: W.scenario() === 'contract-error' ? 'error' : 'ready',
                                  balance: W.scenario() === 'contract-error' ? item.balance : '125.00',
                                  ...(W.scenario() === 'contract-error'
                                      ? {}
                                      : {
                                            symbol: 'fUSD',
                                            name: 'Fixture dollar',
                                            observedAt: new Date().toISOString(),
                                        }),
                              }
                            : item
                    )
                );
                renderHome();
            }, 280);
        },
        'contract-more': (node) => {
            const ctx = W.context();
            const item = S.trackedAssets().find(
                (row) =>
                    row.accountId === ctx.accountId &&
                    row.networkId === ctx.networkId &&
                    row.contractId === node.dataset.contract
            );
            if (!item) return;
            W.sheet({
                title: t('claimable.technicalDetails'),
                content:
                    pairs([[t('assets.contract.id'), item.contractId, { address: true }]]) +
                    button(
                        t('assets.contract.remove'),
                        'remove-contract',
                        'quiet',
                        false,
                        `data-contract="${esc(item.contractId)}"`
                    ),
            });
        },
        'remove-contract': (node) => {
            W.closeSheet();
            const ctx = W.context();
            S.saveTrackedAssets(
                S.trackedAssets().filter(
                    (item) =>
                        !(
                            item.contractId === node.dataset.contract &&
                            item.accountId === ctx.accountId &&
                            item.networkId === ctx.networkId
                        )
                )
            );
            renderHome();
        },
        limit: (node) => {
            const asset = W.asset(node.dataset.asset);
            manage.editing = asset.id;
            manage.asset = asset;
            manage.limit = asset.limit;
            manage.error = '';
            renderManage();
        },
        'cancel-limit': () => {
            manage.editing = '';
            manage.error = '';
            renderManage();
        },
        'review-limit': () => {
            let value = root.querySelector('#wallet-limit').value;
            if (
                F.quick() &&
                (!W.validAmount(value) ||
                    Number(value) < Number(manage.asset.balance) + Number(manage.asset.buyingLiabilities))
            )
                value = String(Math.max(10000, Number(manage.asset.balance) + Number(manage.asset.buyingLiabilities)));
            if (!W.validAmount(value)) {
                manage.error = 'trustlines.error.invalidLimit';
                renderManage();
                return;
            }
            if (Number(value) < Number(manage.asset.balance) + Number(manage.asset.buyingLiabilities)) {
                manage.error = 'trustlines.error.limitBelowCommitment';
                manage.limit = value;
                renderManage();
                return;
            }
            prepareManage('setLimit', manage.asset, value);
        },
        remove: (node) => prepareManage('remove', W.asset(node.dataset.asset), '0'),
        'prepare-retry': () => prepareManage(manage.action, manage.asset, manage.limit),
        'manage-back': () => {
            if (manage.busy) return;
            manageEpoch += 1;
            if (W.query.get('action')) {
                if (W.query.get('from') === 'manage-assets') F.go('mobile-manage-assets.html');
                else F.home();
            } else {
                manage.step = 'list';
                manage.error = '';
                renderManage();
            }
        },
    });
    if (page === 'manage-assets') {
        const action = W.query.get('action');
        const id = W.query.get('asset');
        if (action === 'add' && id && W.query.get('issuer'))
            prepareManage('add', {
                id: `${id.toLowerCase()}-${W.query.get('issuer').slice(-8).toLowerCase()}`,
                kind: 'credit',
                code: id,
                issuer: W.query.get('issuer'),
                authorized: true,
                clawback: false,
            });
        else if (action === 'remove' && W.asset(id)) prepareManage('remove', W.asset(id), '0');
        else {
            renderManage();
            if ((W.query.get('reviewSurface') || W.query.get('audit')) === 'W10')
                root.querySelector('[data-wallet-action="limit"]:not(:disabled)')?.click();
        }
    } else {
        root.querySelector('.home11-wallet-switch')?.addEventListener('click', openAccount);
        root.querySelector('.home11-wallet-summary')?.addEventListener('click', (event) => {
            if (!event.target.closest('.home11-wallet-switch')) openAccount();
        });
        root.querySelector('.home11-network-trigger')?.addEventListener('click', () =>
            window.FresnicaNetworkSheet?.open({ source: 'home', onChanged: renderHome, onClose: () => {} })
        );
        renderHome();
        if (page === 'asset-details' || W.query.has('openAsset'))
            openAssetDetails(W.query.get('asset') || W.query.get('openAsset') || 'xlm');
        else if (
            page === 'home' &&
            (W.query.get('picker') === 'account' ||
                W.query.get('audit') === 'AS10' ||
                W.query.get('scenario') === 'select-error')
        )
            openAccount();
    }
    W.watch(
        () => (page === 'manage-assets' ? renderManage() : renderHome()),
        () => {
            manageEpoch += 1;
            friendbotState = 'idle';
            readingContracts.clear();
            showFiat = false;
            manage = {
                ...manage,
                busy: false,
                step: 'list',
                error: 'trustlines.error.contextChanged',
                passphrase: '',
                captured: F.contextKey(),
            };
        }
    );
    let pullStart = null;
    root.addEventListener('pointerdown', (event) => {
        const scroll = event.target.closest('[data-wallet-category]');
        pullStart = scroll && scroll.scrollTop <= 0 ? { x: event.clientX, y: event.clientY } : null;
    });
    root.addEventListener('pointerup', (event) => {
        if (pullStart && event.clientY - pullStart.y > 80 && Math.abs(event.clientX - pullStart.x) < 60) retry();
        pullStart = null;
    });
    window.FresnicaHome = {
        render: renderHome,
        setCategory,
        openAssetDetails,
        openAddAsset,
        assetArtwork: (id) => homeAssetIcons.get(id),
    };
})();
