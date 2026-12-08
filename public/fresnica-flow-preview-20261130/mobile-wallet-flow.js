/* Wallet UI fixtures and controls. No SDK, signer, Horizon or RPC calls. */
(() => {
    'use strict';
    if (window.FresnicaWallet) return;
    const F = window.FresnicaFlow;
    const S = window.FresnicaPreviewState;
    if (!F || !S) return;
    const t = (key, vars) => F.t(key, vars);
    const tx = (en, zh, zhTW) => F.tx(en, zh, zhTW);
    const esc = F.esc;
    const query = new URLSearchParams(location.search);
    const issuerA = 'GBHWA4MCSOSLLRWX5D4QUGZMHVHF64EBSKR3JROW474ASGRLHRGV4VA6';
    const issuerB = 'GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS';
    const contractId = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM';
    const recordHash = '40f68711e71c722f1ee59955a13f36160d9782a6b7e59a5d4d04388b6787c4ab';
    const baseAssets = [
        {
            id: 'xlm',
            kind: 'native',
            code: 'XLM',
            issuer: '',
            balance: '546213.0231432',
            available: '546201.0231332',
            limit: '',
            sellingLiabilities: '0',
            buyingLiabilities: '0',
            authorized: true,
            clawback: false,
        },
        {
            id: 'usdc',
            kind: 'credit',
            code: 'USDC',
            issuer: issuerA,
            balance: '250.0000000',
            available: '240.0000000',
            limit: '10000',
            sellingLiabilities: '10',
            buyingLiabilities: '3',
            authorized: true,
            clawback: false,
        },
        {
            id: 'aqua',
            kind: 'credit',
            code: 'AQUA',
            issuer: issuerB,
            balance: '860.0000000',
            available: '860.0000000',
            limit: '1000000',
            sellingLiabilities: '0',
            buyingLiabilities: '0',
            authorized: true,
            clawback: true,
        },
    ];
    const scenario = () => F.scenario() || 'ready';
    const context = () => F.context();
    const account = () => context().account;
    const accountName = (a = account()) =>
        a ? a.name?.trim() || tx('Stellar account', 'Stellar 账户', 'Stellar 帳戶') : '—';
    const networkLabel = () => (context().networkId === 'testnet' ? 'Stellar Testnet' : 'Stellar Mainnet');
    const contextStorage = (key) => `wallet:${context().networkId}:${context().accountId || 'none'}:${key}`;
    const get = (key, fallback) => S.get(contextStorage(key), fallback);
    const set = (key, value) => S.set(contextStorage(key), value);
    const pendingSwap = (item) => item?.family === 'swaps' && ['uncertain', 'submitting'].includes(item.status);
    const swapActivity = ({
        id,
        hash,
        pay,
        receive,
        source,
        sourceIssuer,
        destination,
        destinationIssuer,
        status,
        time,
        ledger,
        code,
    }) => ({
        id,
        family: 'swaps',
        status: status === 'confirmed' ? 'submitted' : status,
        amount: receive,
        code: destination,
        issuer: destinationIssuer,
        sentIssuer: sourceIssuer,
        sent: `${pay} ${source}`,
        sentAmount: pay,
        sentCode: source,
        received: `${receive} ${destination}`,
        direction: 'incoming',
        source: account()?.address,
        destination: account()?.address,
        time,
        hash,
        ledger,
        resultCode: code,
    });
    const migrateSwapActivity = () => {
        const legacy = get('swap-history', []);
        if (!legacy.length) return;
        const rows = new Map(get('activity', []).map((item) => [item.id, item]));
        for (const item of legacy) {
            const migrated = swapActivity(item);
            const existing = rows.get(item.id);
            rows.set(item.id, existing ? { ...migrated, ...existing } : migrated);
        }
        if (set('activity', [...rows.values()])) set('swap-history', []);
    };
    const ensurePendingSwapExample = () => {
        const rows = get('activity', []);
        if (rows.some((item) => item.id === 'pending-swap')) return;
        set('activity', [
            swapActivity({
                id: 'pending-swap',
                hash: recordHash,
                pay: '100',
                receive: '15',
                source: 'XLM',
                sourceIssuer: '',
                destination: 'USDC',
                destinationIssuer: issuerA,
                status: 'uncertain',
                time: new Date().toISOString(),
            }),
            ...rows,
        ]);
    };
    const capabilities = () => {
        const a = account();
        const state = scenario();
        const classic = !!a && a.identityKind !== 'contract' && !['contract', 'unsupported-account'].includes(state);
        const canSign =
            classic &&
            a.canSign !== false &&
            a.type !== 'watch-only' &&
            !['readonly', 'read-only', 'watch-only'].includes(state);
        const active =
            classic &&
            (a.active !== false || get('activation', false)) &&
            !['inactive', 'inactive-cached', 'friendbot-error', 'new-wallet'].includes(state);
        const fresh = !['loading', 'stale', 'offline', 'offline-empty', 'inactive-cached', 'error'].includes(state);
        const service = state !== 'unavailable';
        const canAct = canSign && active && fresh;
        const reasonKey =
            !a || !classic || state === 'error'
                ? 'nav.accountUnavailable'
                : !canSign
                  ? 'nav.accountReadOnly'
                  : !active
                    ? 'nav.accountInactive'
                    : !fresh
                      ? 'nav.accountChecking'
                      : !service
                        ? 'nav.accountUnavailable'
                        : '';
        return {
            classic,
            canSign,
            active,
            fresh,
            canSend: canAct,
            canSwap: canAct && service,
            canManageAssets: canAct,
            canReceive: classic && /^G[A-Z2-7]{55}$/.test(a.address || ''),
            canRequest: classic,
            reasonKey,
            state,
        };
    };
    const assets = () => {
        if (!account()) return [];
        if (
            (account().active === false && !get('activation', false)) ||
            ['inactive', 'inactive-cached', 'friendbot-error', 'new-wallet'].includes(scenario())
        )
            return [{ ...baseAssets[0], balance: '0', available: '0' }];
        if (['no-assets', 'empty-assets'].includes(scenario()))
            return [{ ...baseAssets[0], balance: '0', available: '0' }];
        const saved = get('assets', null);
        return (Array.isArray(saved) ? saved : baseAssets).map((item) => ({ ...item }));
    };
    const asset = (id) =>
        assets().find((item) => item.id === String(id).toLowerCase() || item.code === String(id).toUpperCase());
    const saveAssets = (items) => set('assets', items);
    const nativeBreakdown = () =>
        ['reserve-unavailable', 'no-assets'].includes(scenario())
            ? null
            : get('native-breakdown', {
                  reserved: '12',
                  baseReserve: '1',
                  grossEntryReserve: '11',
                  sponsorshipOffset: '0',
                  sellingLiabilities: '0',
                  subentries: '22',
                  sponsoring: '0',
                  sponsored: '0',
              });
    const amount = (value, max = 7) => {
        const number = Number(value);
        return Number.isFinite(number)
            ? new Intl.NumberFormat(F.locale() === 'en' ? 'en-US' : 'zh-CN', { maximumFractionDigits: max }).format(
                  number
              )
            : '—';
    };
    const short = (value) => (value && value.length > 20 ? `${value.slice(0, 7)}…${value.slice(-7)}` : value || '—');
    // Presentation only: native XLM has no on-chain issuer account.
    const issuerDisplay = (item) => {
        if (item?.issuer) return item.issuer;
        return item?.code === 'XLM' && item?.issuer === '' ? 'stellar.org' : '';
    };
    const validAmount = (value) => {
        if (!/^(?:\d+)(?:\.\d{1,7})?$/.test(String(value))) return false;
        const [whole, fraction = ''] = String(value).split('.');
        const stroops = BigInt(whole) * 10000000n + BigInt(fraction.padEnd(7, '0'));
        return stroops > 0n && stroops <= 9223372036854775807n;
    };
    const validAddress = (value) =>
        window.FresnicaAccountUI?.validAddress
            ? window.FresnicaAccountUI.validAddress(String(value), true)
            : /^G[A-Z2-7]{55}$/.test(String(value));
    const paths = {
        back: '<path d="m15 18-6-6 6-6"/>',
        close: '<path d="M18 6 6 18M6 6l12 12"/>',
        chevron: '<path d="m9 18 6-6-6-6"/>',
        down: '<path d="m6 9 6 6 6-6"/>',
        plus: '<path d="M5 12h14M12 5v14"/>',
        copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
        share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 13.5 6.6 4M15.3 6.5l-6.6 4"/>',
        userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 8h6m-3-3v6"/><circle cx="9" cy="7" r="4"/>',
        paste: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6m4-18h2a2 2 0 0 1 2 2v6m-6 6h8m-3-3 3 3-3 3"/>',
        refresh:
            '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/>',
        send: '<path d="M7 7h10v10M7 17 17 7"/>',
        receive: '<path d="M17 7 7 17M17 17H7V7"/>',
        swap: '<path d="M8 3 4 7l4 4M4 7h16m-4 14 4-4-4-4m4 4H4"/>',
        filter: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
        search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
        wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
        check: '<path d="m20 6-11 11-5-5"/>',
        contacts:
            '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M5.5 16a3.5 3.5 0 0 1 7 0M15 10h3M15 14h3"/>',
        scan: '<path d="M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3M7 12h10"/>',
        scanFrame: '<path d="M3 7V3h4m10 0h4v4m0 10v4h-4m-10 0H3v-4"/>',
        torch: '<path d="M6 2h12v6l-4 4v10h-4V12L6 8ZM6 6h12M12 13v2"/>',
        photo: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8h.01M3 17l6-6 4 4 4-5 4 5"/>',
        info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
        clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
        history: '<path d="M3 12a9 9 0 1 1 9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M3 21v-5h5M12 7v5l3 2"/>',
        ellipsis: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
        coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.38 18.1M7 6h1v4M16.71 13.88l.7.71-2.82 2.82"/>',
    };
    // Reuse the original Home artwork in flows that do not mount the asset rows.
    const walletArtwork = {
        xlm: '<svg class="stellar-xlm-logo" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="2449.41" height="2033.372" viewBox="0 0 2449.41 2033.372" ><path d="M2103.7,266.085,1808.771,413.514l-1424.2,711.73A815.412,815.412,0,0,1,489.895,603.3c73.575-125.778,179.364-230.514,306.887-303.835a862.609,862.609,0,0,1,842.653-8.568l168.812-84.39,25.184-12.608C1678.783,83.77,1496.119,17.739,1305.619,3.1A1053.3,1053.3,0,0,0,753.966,110.95C583.732,196.113,440.814,325.8,341,485.669a1002.469,1002.469,0,0,0-152.6,531.189q0,38.832,3.006,77.375a182.071,182.071,0,0,1-23.636,104.561,186.985,186.985,0,0,1-78.751,74.184L0,1317.511v207.722l262.082-131.059,84.873-42.5,83.63-41.789,1501.4-750.569L2100.7,475.027,2449.41,300.654V93.034ZM2449.41,508.572,515.873,1474.49l-168.71,84.492L0,1732.542v207.519l344.779-172.34,294.932-147.429L2065.36,907.549a832.228,832.228,0,0,1,7.25,109.4,820.369,820.369,0,0,1-112.531,413.755c-73.652,125.929-179.582,230.771-307.294,304.118a862.621,862.621,0,0,1-843.537,7.68l-10.363,5.389L615.876,1839.4c154.609,110.122,337.243,176.172,527.712,190.844a1053.177,1053.177,0,0,0,551.6-107.705c170.236-85.1,313.175-214.722,413.028-374.54a1002.454,1002.454,0,0,0,152.794-531.049c0-26.131-1.04-52.261-3.011-78.087a182.182,182.182,0,0,1,23.612-104.538,187.037,187.037,0,0,1,78.673-74.211l89.122-44.534Z" transform="translate(0 0.003)" fill="currentColor" fill-rule="evenodd" ></path></svg>',
        usdc: '<svg class="lucide lucide-circle-dollar-sign" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ><circle cx="12" cy="12" r="10"></circle><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"></path><path d="M12 18V6"></path></svg>',
        aqua: '<svg class="lucide lucide-waves-horizontal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ><path d="M2 12q2.5 2 5 0t5 0 5 0 5 0"></path><path d="M2 19q2.5 2 5 0t5 0 5 0 5 0"></path><path d="M2 5q2.5 2 5 0t5 0 5 0 5 0"></path></svg>',
    };
    const assetArtwork = (item) => {
        const known = baseAssets.find((asset) => asset.code === item?.code && asset.issuer === item?.issuer);
        return known ? window.FresnicaHome?.assetArtwork(known.id) || walletArtwork[known.id] : '';
    };
    const icon = (name) =>
        `<svg class="wallet-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.wallet}</svg>`;
    const tag = (key, text = t(key)) => `<span data-copy-key="${esc(key)}">${esc(text)}</span>`;
    const button = (label, action, variant = 'secondary', disabled = false, extra = '') =>
        `<button type="button" class="wallet-button wallet-button-${variant}" data-wallet-action="${esc(action)}"${disabled ? ' disabled' : ''} ${extra}>${esc(label)}</button>`;
    const pair = (label, value, options = {}) =>
        `<div class="wallet-pair${options.address ? ' wallet-pair-address' : ''}"><span>${esc(label)}</span><strong${options.address ? ' class="wallet-address"' : ''}>${options.html ? value : esc(value ?? '—')}</strong></div>`;
    const pairs = (items) =>
        `<div class="wallet-card">${items.map(([label, value, options]) => pair(label, value, options)).join('')}</div>`;
    const note = (text, tone = '') =>
        `<p class="wallet-note${tone ? ` wallet-note-${tone}` : ''}"${tone === 'error' ? ' role="alert"' : ''}>${esc(text)}</p>`;
    const field = (id, label, value = '', options = {}) =>
        `<div class="wallet-field"><label for="${esc(id)}">${esc(label)}</label><input id="${esc(id)}" name="${esc(id)}" type="${options.type || 'text'}" value="${esc(value)}" autocomplete="off"${options.inputmode ? ` inputmode="${esc(options.inputmode)}"` : ''}${options.placeholder ? ` placeholder="${esc(options.placeholder)}"` : ''}${options.maxlength ? ` maxlength="${options.maxlength}"` : ''}${options.disabled ? ' disabled' : ''}/>${options.hint ? `<small>${esc(options.hint)}</small>` : ''}</div>`;
    const select = (id, label, value, options) =>
        `<div class="wallet-field"><label for="${esc(id)}">${esc(label)}</label><select id="${esc(id)}" name="${esc(id)}">${options.map(([v, text]) => `<option value="${esc(v)}"${String(value) === String(v) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></div>`;
    const accountCard = (options = {}) => {
        const a = account();
        if (!a) return note(t('nav.emptyNetworkMessage'));
        const label = options.hideLabel ? '' : `<small>${esc(options.label || networkLabel())}</small>`;
        const name = options.hideName ? '' : `<strong>${esc(accountName(a))}</strong>`;
        return `<div class="wallet-account-card">${icon('wallet')}<div>${options.nameFirst ? name + label : label + name}<code class="wallet-address"${options.shortAddress ? ` title="${esc(a.address)}"` : ''}>${esc(options.shortAddress ? short(a.address) : a.address)}</code></div></div>`;
    };
    const phone = () => document.querySelector('.home11-phone');
    let activeSheet = null;
    const sheet = ({
        title,
        content,
        onClose,
        large = false,
        modal = false,
        stack = false,
        id = '',
        reviewSurface,
        closeLabel = t('common.close'),
    }) => {
        const previous = stack ? activeSheet : null;
        if (!stack) activeSheet?.close();
        const root = phone();
        const opener = document.activeElement;
        const overlay = document.createElement('div');
        if (reviewSurface !== undefined) overlay.dataset.reviewSurface = reviewSurface;
        overlay.className = `wallet-overlay${large ? ' wallet-overlay-large' : ''}${modal ? ' wallet-overlay-modal' : ''}`;
        overlay.innerHTML = `<div class="wallet-backdrop" data-wallet-dismiss></div><section class="wallet-sheet" role="dialog" aria-modal="true" aria-labelledby="wallet-sheet-title-${id || 'current'}"><div class="wallet-sheet-handle" aria-hidden="true"></div><header class="wallet-sheet-header"><h2 id="wallet-sheet-title-${id || 'current'}">${esc(title)}</h2><button type="button" class="wallet-icon-button" data-wallet-dismiss aria-label="${esc(closeLabel)}">${icon('close')}</button></header><div class="wallet-sheet-body">${content}</div></section>`;
        root.append(overlay);
        let closed = false;
        const api = {
            overlay,
            body: overlay.querySelector('.wallet-sheet-body'),
            close: (reason = 'cancelled') => {
                if (closed) return;
                closed = true;
                overlay.remove();
                if (activeSheet === api) activeSheet = previous?.overlay.isConnected ? previous : null;
                document.removeEventListener('keydown', keyboard, true);
                if (opener?.isConnected) opener.focus();
                onClose?.(reason);
            },
        };
        const keyboard = (event) => {
            if (activeSheet !== api || event.target.closest?.('.flow-overlay')) return;
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopImmediatePropagation();
                api.close();
            }
            if (event.key !== 'Tab') return;
            const list = [
                ...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]'),
            ].filter((node) => node.getClientRects().length);
            const first = list[0];
            const last = list[list.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        };
        document.addEventListener('keydown', keyboard, true);
        overlay.addEventListener('click', (event) => {
            if (event.target.closest('[data-wallet-dismiss]')) api.close();
        });
        activeSheet = api;
        overlay.querySelector('[data-wallet-dismiss][aria-label]')?.focus();
        return api;
    };
    const closeSheet = () => {
        while (activeSheet) activeSheet.close();
    };
    const header = (title, backAction = 'home', right = '') =>
        `<header class="wallet-page-header"><button type="button" class="wallet-icon-button" data-wallet-action="${esc(backAction)}" aria-label="${esc(t('common.back'))}">${icon('back')}</button><h1>${esc(title)}</h1>${right || '<span></span>'}</header>`;
    const renderPage = (title, content, footer = '', options = {}) => {
        const root = phone();
        root.classList.add('wallet-page');
        root.querySelectorAll(
            ':scope > .wallet-page-header,:scope > .wallet-page-scroll,:scope > .wallet-page-footer,:scope > .secondary-header,:scope > .secondary-scroll,:scope > .secondary-footer,:scope > .secondary-review-overlay'
        ).forEach((node) => node.remove());
        const island = root.querySelector('.phone-island');
        const shell = document.createElement('div');
        shell.innerHTML =
            header(title, options.back || 'home', options.right || '') +
            `<main class="wallet-page-scroll">${content}</main>` +
            (footer ? `<footer class="wallet-page-footer">${footer}</footer>` : '');
        const nodes = [...shell.childNodes];
        if (island) island.after(...nodes);
        else root.prepend(...nodes);
        return root.querySelector('.wallet-page-scroll');
    };
    const assetButton = (id, label, selected, disabled = false) =>
        `<div class="wallet-field"><label>${esc(label)}</label><button type="button" class="wallet-asset-selector" data-wallet-action="${esc(id)}"${disabled ? ' disabled' : ''}><span><strong>${esc(selected?.code || '—')}</strong><small>${esc(issuerDisplay(selected) || '—')}</small><small>${esc(t('assets.picker.balance'))}: ${esc(amount(selected?.balance))}</small>${['choose-source', 'choose-asset'].includes(id) && selected?.kind === 'credit' ? `<small>${esc(t('assets.availability.available'))}: ${esc(amount(selected.available))}</small>` : ''}</span><span>${icon('down')}</span></button></div>`;
    const openAssetPicker = ({
        selected,
        onPick,
        purpose = 'send',
        candidates = assets(),
        compact = false,
        showBalances = true,
        onClose,
        label = t('send.form.asset'),
        reviewSurface = document.body.dataset.walletPage === 'send' ? 'W06' : '',
    }) => {
        if (candidates.length < 2) return null;
        const modal = sheet({
            title: label,
            id: 'assets',
            reviewSurface,
            stack: true,
            onClose,
            content: `<div class="wallet-search">${icon('search')}<input data-wallet-asset-search aria-label="${esc(t('assets.picker.search'))}" placeholder="${esc(t('assets.picker.search'))}"/><button type="button" class="wallet-icon-button" data-wallet-clear-asset aria-label="${esc(t('assets.picker.clear'))}">${icon('close')}</button></div><div data-wallet-asset-results></div>${reviewSurface === 'W06' ? '' : `<div class="wallet-stack">${button(t('common.cancel'), 'cancel-picker')}</div>`}`,
        });
        const input = modal.body.querySelector('input');
        const render = () => {
            const matches = candidates.filter((item) =>
                `${item.code} ${issuerDisplay(item)}`.toLowerCase().includes(input.value.toLowerCase().trim())
            );
            modal.body.querySelector('[data-wallet-asset-results]').innerHTML = matches.length
                ? matches
                      .map((item) => {
                          const disabled = purpose === 'send' && (!item.authorized || Number(item.available) <= 0);
                          const issuer = issuerDisplay(item);
                          const identity =
                              compact && issuer
                                  ? `<small title="${esc(issuer)}">${esc(short(issuer))}</small>`
                                  : `<small>${esc(issuer || '—')}</small>`;
                          const name = `<strong>${esc(item.code)}</strong>`;
                          const assetIdentity =
                              reviewSurface === 'W06' && item.issuer
                                  ? `<span class="wallet-picker-issuer-inline">${name}<small title="${esc(issuer)}">${esc(short(issuer))}</small></span>`
                                  : name + identity;
                          return `<button class="wallet-list-option" data-wallet-pick="${esc(item.id)}"${disabled ? ' disabled' : ''}><span>${assetIdentity}${showBalances ? `<small>${esc(t('home.asset.available'))}: ${esc(amount(item.available))}</small>` : ''}${disabled ? `<small>${esc(t(!item.authorized ? 'assets.availability.send.unauthorized' : 'assets.availability.send.no-available-balance'))}</small>` : ''}</span><span>${compact || !showBalances ? '' : esc(amount(item.balance))}${item.id === selected ? icon('check') : ''}</span></button>`;
                      })
                      .join('')
                : note(t('assets.picker.empty'));
        };
        input.addEventListener('input', render);
        modal.body.querySelector('[data-wallet-clear-asset]')?.addEventListener('click', () => {
            input.value = '';
            render();
            input.focus();
        });
        bindActions(modal.body, { 'cancel-picker': () => modal.close() });
        modal.body.addEventListener('click', (event) => {
            const target = event.target.closest('[data-wallet-pick]');
            if (!target || target.disabled) return;
            const chosen = candidates.find((item) => item.id === target.dataset.walletPick);
            modal.close('selected');
            onPick(chosen);
        });
        render();
        return modal;
    };
    const slider = (label, disabled = false) =>
        `<div class="wallet-slide${disabled ? ' is-disabled' : ''}"><span>${esc(label)}</span><input type="range" min="0" max="100" value="0" step="1" data-wallet-slide aria-label="${esc(label)}"${disabled ? ' disabled' : ''}/></div>`;
    const bindSlide = (root, onComplete) => {
        const input = root.querySelector('[data-wallet-slide]');
        if (!input) return;
        const track = input.parentElement;
        input.addEventListener('input', () => {
            track.style.setProperty('--slide-progress', `${input.value}%`);
            if (Number(input.value) >= 95) {
                input.value = '0';
                track.style.setProperty('--slide-progress', '0%');
                onComplete();
            }
        });
        input.addEventListener('change', () => {
            input.value = '0';
            track.style.setProperty('--slide-progress', '0%');
        });
    };
    const outcome = () =>
        ['reconcile-error', 'reconcile-rejected', 'history-error'].includes(scenario())
            ? 'uncertain'
            : [
                    'uncertain',
                    'rejected',
                    'authorization-blocked',
                    'unsupported-signer',
                    'unsupported-account-signers',
                    'watch-only',
                ].includes(scenario())
              ? scenario()
              : 'submitted';
    const result = (family, status, extra = '') => {
        const key =
            family === 'swap'
                ? `swap.result.${status}`
                : family === 'claimable'
                  ? `claimable.result.${status}`
                  : family === 'market'
                    ? `market.status.${status}`
                    : `${family}.result.${status}.title`;
        const description =
            family === 'swap'
                ? t(`swap.result.description.${status}`)
                : family === 'claimable'
                  ? t('claimable.resultAdvice')
                  : family === 'market'
                    ? status === 'uncertain'
                        ? t('market.uncertainAdvice')
                        : status === 'rejected'
                          ? t('market.rejectedAdvice')
                          : ''
                    : t(`${family}.result.${status}.description`, {
                          hash: recordHash,
                          ledger: '58420319',
                          availableWeight: '0',
                          requiredWeight: '1',
                      });
        if (family === 'market' || family === 'send') {
            const symbol = status === 'submitted' ? 'check' : status === 'uncertain' ? 'clock' : 'close';
            const details = ['submitted', 'uncertain', 'rejected'].includes(status)
                ? `<details class="wallet-market-review-details"><summary class="wallet-market-group"><span>${esc(t('market.resultDetails'))}</span>${icon('down')}</summary>${pairs(
                      [
                          [t(family === 'send' ? 'send.result.hash' : 'market.hash'), recordHash, { address: true }],
                          ...(status === 'submitted' ? [[t('send.result.ledger'), '58420319']] : []),
                          ...(status === 'rejected' ? [[t('send.result.code'), 'tx_failed']] : []),
                      ]
                  )}</details>`
                : '';
            const advice = family === 'send' && status === 'submitted' ? '' : description;
            const body = `<div class="wallet-result wallet-result-${family} wallet-result-${status}"><span class="wallet-result-symbol">${icon(symbol)}</span><h2>${esc(t(key))}</h2>${advice ? note(advice) : ''}</div>`;
            return family === 'send' ? body + extra + details : body + details + extra;
        }
        return `<div class="wallet-result wallet-result-${status}"><span class="wallet-result-symbol">${icon(status === 'submitted' ? 'check' : status === 'uncertain' ? 'info' : 'close')}</span><h2>${esc(t(key))}</h2>${description ? note(description) : ''}</div>${['submitted', 'uncertain', 'rejected'].includes(status) ? pairs([[t(family === 'swap' ? 'swap.history.hash' : family === 'claimable' ? 'claimable.hash' : family === 'market' ? 'market.hash' : 'send.result.hash'), recordHash, { address: true }], ...(status === 'submitted' ? [[t('send.result.ledger'), '58420319']] : []), ...(status === 'rejected' ? [[t('send.result.code'), 'tx_failed']] : [])]) : ''}${extra}`;
    };
    const bindActions = (root, handlers) =>
        root.addEventListener('click', (event) => {
            const buttonNode = event.target.closest('[data-wallet-action]');
            if (!buttonNode || buttonNode.disabled || !root.contains(buttonNode)) return;
            const action = buttonNode.dataset.walletAction;
            if (handlers[action]) {
                event.preventDefault();
                handlers[action](buttonNode, event);
            } else if (action === 'home') {
                event.preventDefault();
                F.home();
            }
        });
    const watch = (render, invalidate) => {
        let key = F.contextKey();
        window.addEventListener('fresnica-flow-20261130:state', () => {
            const next = F.contextKey();
            if (next !== key) {
                key = next;
                closeSheet();
                invalidate?.();
            }
            render?.();
        });
        window.addEventListener('fresnica-flow-20261130:language-change', () => {
            closeSheet();
            render?.();
        });
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                closeSheet();
                invalidate?.();
            }
        });
    };
    const identity = (address, memoType = 'none', memo = '') => {
        const rows = S.contacts();
        const exact = rows.filter(
            (item) => item.address === address && (item.memoType || 'none') === memoType && (item.memo || '') === memo
        );
        const plain = rows.filter(
            (item) => item.address === address && (!item.memoType || item.memoType === 'none') && !item.memo
        );
        const found = exact.length === 1 ? exact[0] : undefined;
        const display = found || (!exact.length && memoType !== 'none' && plain.length === 1 ? plain[0] : undefined);
        const own = S.accounts().filter(
            (item) => item.address === address && !item.hidden && item.identityKind === 'classic' && item.name
        );
        const isOwn = !display && own.length === 1;
        return {
            found,
            isOwn,
            name: display?.name || (isOwn ? own[0].name : ''),
            label: display
                ? t(found ? 'contacts.source.contact' : 'contacts.source.addressOnly')
                : isOwn
                  ? t('contacts.source.account')
                  : '',
        };
    };
    const participantName = (person) => {
        if (!person.name) return '';
        if (!person.isOwn) return `<strong>${esc(person.name)}</strong>`;
        return `<span class="wallet-participant-name-line"><strong title="${esc(person.name)}">${esc(person.name)}</strong><small>${esc(person.label)}</small></span>`;
    };
    const participant = (address, { editable = true, memoType = 'none', memo = '', reviewSurface } = {}) => {
        const person = identity(address, memoType, memo);
        const failed = ['storage-error', 'contact-error'].includes(scenario());
        const key = F.contextKey();
        const actionButton = (label, action, symbol, primary = false, disabled = false) =>
            `<button type="button" class="wallet-button wallet-button-${primary ? 'primary' : 'secondary'}" data-wallet-action="${action}"${disabled ? ' disabled' : ''}>${icon(symbol)}<span>${esc(label)}</span></button>`;
        const copy = actionButton(tx('Copy', '复制', '複製'), 'copy', 'copy');
        const share = actionButton(tx('Share', '分享', '分享'), 'share', 'share');
        const edit = editable
            ? actionButton(
                  t(person.found ? 'contacts.edit' : 'contacts.add'),
                  'edit',
                  person.found ? 'contacts' : 'userPlus',
                  true,
                  failed
              )
            : '';
        const modal = sheet({
            reviewSurface,
            title: person.name || tx('Account address', '账户地址', '帳戶地址'),
            content: `<div class="wallet-participant-menu"><div class="wallet-participant-menu-identity"><span class="wallet-participant-menu-icon">${icon('wallet')}</span><div class="wallet-participant-menu-copy">${participantName(person)}${person.label && !person.isOwn ? note(person.label) : ''}${memo ? `<small>${esc(t(`send.memo.type.${memoType}`))}: ${esc(memo)}</small>` : ''}<code class="wallet-address wallet-address-block">${esc(address)}</code></div></div><div class="wallet-participant-menu-actions">${copy}${share}</div>${edit}<div data-participant-error>${failed ? note(t('contacts.error.storage'), 'error') : ''}</div></div>`,
        });
        const error = () => {
            if (modal.overlay.isConnected)
                modal.body.querySelector('[data-participant-error]').innerHTML = note(
                    t('contacts.error.storage'),
                    'error'
                );
        };
        const available = () => modal.overlay.isConnected && F.contextKey() === key;
        const shareUri = () => {
            if (window.FresnicaRequest?.build)
                return window.FresnicaRequest.build({
                    destination: address,
                    networkId: context().networkId,
                    ...(memoType !== 'none' ? { memo: { type: memoType, value: memo } } : {}),
                });
            const parameters = [['destination', address]];
            if (memoType !== 'none') {
                const value = ['hash', 'return'].includes(memoType)
                    ? btoa(String.fromCharCode(...memo.match(/.{2}/g).map((hex) => parseInt(hex, 16))))
                    : memoType === 'id'
                      ? BigInt(memo).toString()
                      : memo;
                parameters.push(['memo', value], ['memo_type', `MEMO_${memoType.toUpperCase()}`]);
            }
            if (context().networkId === 'testnet')
                parameters.push(['network_passphrase', 'Test SDF Network ; September 2015']);
            return (
                'web+stellar:pay?' + parameters.map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('&')
            );
        };
        bindActions(modal.body, {
            copy: async () => {
                if (!available()) return;
                if (await F.copy(address)) {
                    if (available()) F.notify(t('accounts.copy.success'));
                } else error();
            },
            share: async () => {
                if (!available()) return;
                try {
                    const uri = shareUri();
                    if (scenario() !== 'share-success') {
                        if (!navigator.share || scenario() === 'share-error') throw new Error('share');
                        await navigator.share({ title: t('contacts.share'), text: uri });
                    }
                    if (available()) F.notify(t('request.status.shared'));
                } catch {
                    if (available()) error();
                }
            },
            edit: () => {
                if (!available() || failed || !editable) return;
                modal.close('edit');
                window.FresnicaContacts?.openEditor({
                    contactId: person.found?.id,
                    address,
                    memoType,
                    memo,
                    opener: document.activeElement,
                    onSave: () => {},
                    onClose: () => {},
                });
            },
        });
        return modal;
    };
    const participantCard = (
        address,
        label,
        action,
        editable = true,
        memoType = 'none',
        memo = '',
        shortAddress = false
    ) => {
        const person = identity(address, memoType, memo);
        const displayAddress =
            typeof shortAddress === 'function' ? shortAddress(address) : shortAddress ? short(address) : address;
        return `<button type="button" class="wallet-participant" data-wallet-action="${esc(action)}" data-editable="${editable}"><span><small>${esc(label)}</small>${participantName(person)}<code class="wallet-address"${shortAddress ? ` title="${esc(address)}"` : ''}>${esc(displayAddress)}</code>${person.label && !person.isOwn ? `<small>${esc(person.label)}</small>` : ''}</span>${icon('chevron')}</button>`;
    };
    const accountParam = query.get('account');
    // Management account parameters identify the viewed record, not the active wallet.
    const walletDestination =
        /\/mobile-(?:demo-1-1|asset-details|manage-assets|send|receive|request|swap|markets|activity|transaction-details)\.html$/.test(
            location.pathname
        );
    if (walletDestination && accountParam && S.accounts().some((item) => item.id === accountParam && !item.hidden))
        S.setActiveAccount(accountParam);
    window.FresnicaWallet = Object.freeze({
        F,
        S,
        t,
        tx,
        esc,
        query,
        scenario,
        context,
        account,
        accountName,
        networkLabel,
        get,
        set,
        pendingSwap,
        swapActivity,
        migrateSwapActivity,
        ensurePendingSwapExample,
        capabilities,
        assets,
        asset,
        saveAssets,
        nativeBreakdown,
        baseAssets,
        issuerA,
        issuerB,
        contractId,
        recordHash,
        amount,
        short,
        issuerDisplay,
        validAmount,
        validAddress,
        icon,
        tag,
        button,
        pair,
        pairs,
        note,
        field,
        select,
        accountCard,
        phone,
        sheet,
        closeSheet,
        header,
        renderPage,
        assetButton,
        assetArtwork,
        openAssetPicker,
        slider,
        bindSlide,
        outcome,
        result,
        bindActions,
        watch,
        identity,
        participant,
        participantCard,
    });
})();
