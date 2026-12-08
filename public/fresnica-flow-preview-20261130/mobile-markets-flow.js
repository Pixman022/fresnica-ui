/* Claimable balances, SDEX offers and pool withdrawal. Controlled local fixtures only. */
(() => {
    'use strict';
    const W = window.FresnicaWallet;
    if (!W || !['home', 'asset-details', 'markets'].includes(document.body.dataset.walletPage)) return;
    const { F, t, esc, button, pairs, note, field } = W;
    const root = W.phone();
    const page = document.body.dataset.walletPage;
    const poolId = '54a8be7701dd68e95cb7c7f007c0f4d96c7ad942611eb2c9c9be8ea3a9f24524';
    let flow = null;
    let modal = null;
    let claimAuthorization = null;
    let suspectOpen = true;
    let spamOpen = false;
    let spamCount = 20;
    let listError = '';
    let operationEpoch = 0;
    const now = () => new Date().toISOString();
    const assetKey = (asset) =>
        `${asset.code}${asset.issuer ? `:${asset.issuer}` : W.issuerDisplay(asset) ? ` · ${W.issuerDisplay(asset)}` : ''}`;
    const canSign = () => W.capabilities().canSend;
    const claimFixtures = () => [
        {
            id: '00000000' + 'b1'.repeat(32),
            code: 'USDC',
            issuer: W.issuerA,
            amount: '25.0000000',
            risk: 'SAFE',
            availability: 'claimable',
            sponsor: W.issuerB,
        },
        {
            id: '00000000' + 'b2'.repeat(32),
            code: 'XLM',
            issuer: '',
            amount: '8.0000000',
            risk: 'SAFE',
            availability: 'locked',
            nextAt: Date.now() + 3 * 86400000,
            sponsor: W.issuerB,
        },
        {
            id: '00000000' + 'b3'.repeat(32),
            code: 'EURC',
            issuer: W.issuerB,
            amount: '12.5000000',
            risk: 'SUSPECT',
            availability: 'claimable',
            sponsor: W.issuerA,
        },
        {
            id: '00000000' + 'b4'.repeat(32),
            code: 'MYST',
            issuer: W.issuerB,
            amount: '100.0000000',
            risk: 'SUSPECT',
            availability: W.scenario() === 'claimable-unclaimable' ? 'unclaimable' : 'unknown',
            sponsor: W.issuerA,
        },
        ...Array.from({ length: W.scenario() === 'spam-many' ? 23 : 1 }, (_, index) => ({
            id: '00000000' + (index + 128).toString(16).padStart(2, '0').repeat(32),
            code: 'SPAM',
            issuer: W.issuerB,
            amount: `${index + 1}.0000000`,
            risk: 'SPAM',
            availability: 'claimable',
            sponsor: W.issuerB,
        })),
    ];
    const claimables = () => {
        if (
            W.account()?.active === false ||
            ['claimable-empty', 'claimable-undiscovered', 'empty'].includes(W.scenario())
        )
            return [];
        const claimed = W.get('claimed', []);
        const risks = W.get('claimable-risks', {});
        return claimFixtures()
            .filter((item) => !claimed.includes(item.id))
            .map((item) => ({ ...item, risk: risks[item.id] || item.risk }));
    };
    const availability = (item) =>
        item.availability === 'locked'
            ? t('claimable.unlockInDays', { days: Math.max(1, Math.ceil((item.nextAt - Date.now()) / 86400000)) })
            : t(`claimable.${item.availability === 'claimable' ? 'ready' : item.availability}`);
    const assetBadge = (item, className = 'wallet-claim-asset-icon') => {
        const artwork = W.assetArtwork(item);
        return `<span class="${className}" aria-hidden="true">${artwork || esc(item.code.slice(0, 2))}</span>`;
    };
    const claimSummary = (item) =>
        `<div class="wallet-claim-summary">${assetBadge(item)}<div class="wallet-amount">${esc(W.amount(item.amount))} <small>${esc(item.code)}</small></div><p class="wallet-note wallet-claim-issuer">${esc(W.short(W.issuerDisplay(item)))}</p></div>`;
    const claimRow = (item) =>
        `<button type="button" class="wallet-list-option wallet-claim-row${item.risk === 'SUSPECT' ? ' is-suspect' : ''}" data-wallet-action="claim-detail" data-claim="${esc(item.id)}"><span class="wallet-claim-identity">${assetBadge(item)}<span class="wallet-claim-identity-copy"><strong>${esc(item.code)}</strong><small>${esc(W.short(W.issuerDisplay(item)))}</small></span></span><span><strong class="wallet-claim-quantity">${esc(W.amount(item.amount))}</strong><small>${esc(availability(item))}</small></span></button>`;
    const claimableMarkup = () => {
        const rows = claimables();
        const state = W.scenario();
        let html = note(t('claimable.description'));
        if (!W.capabilities().canSign) html += note(t('market.readOnly'));
        if (state === 'claimable-loading')
            return (
                html + `<div class="wallet-loading" role="status" aria-label="${esc(t('claimable.preparing'))}"></div>`
            );
        if (state === 'claimable-error')
            return html + note(t('claimable.loadError'), 'error') + button(t('claimable.refresh'), 'market-refresh');
        if (!W.capabilities().fresh || state === 'claimable-stale')
            html += note(t('claimable.stale'), 'warning') + button(t('claimable.refresh'), 'market-refresh');
        if (listError) html += note(t(listError), 'error');
        if (!rows.length)
            return html + note(t('claimable.empty')) + button(t('claimable.refresh'), 'market-refresh', 'quiet');
        const safe = rows.filter((item) => item.risk === 'SAFE');
        const suspect = rows.filter((item) => item.risk === 'SUSPECT');
        const spam = rows.filter((item) => item.risk === 'SPAM');
        html += safe.map(claimRow).join('');
        if (suspect.length)
            html +=
                `<button type="button" class="wallet-market-group is-suspect" data-wallet-action="claim-suspect" aria-expanded="${suspectOpen}"><span>${esc(t('claimable.suspect'))} (${suspect.length})</span>${W.icon('down')}</button>` +
                (suspectOpen ? suspect.map(claimRow).join('') : '');
        if (spam.length)
            html +=
                `<button type="button" class="wallet-market-group" data-wallet-action="claim-spam" aria-expanded="${spamOpen}"><span>${esc(t('claimable.spam'))} (${spam.length})</span>${W.icon('down')}</button>` +
                (spamOpen
                    ? spam.slice(0, spamCount).map(claimRow).join('') +
                      (spam.length > spamCount ? button(t('claimable.viewMore'), 'claim-more', 'quiet') : '')
                    : '');
        return html;
    };
    const defaultOffers = () => [
        {
            id: '31742051',
            selling: 'usdc',
            buying: 'xlm',
            amount: '40.0000000',
            price: '6.6666667',
            n: '66666667',
            d: '10000000',
        },
        { id: '31742052', selling: 'aqua', buying: 'usdc', amount: '100.0000000', price: '0.001', n: '1', d: '1000' },
    ];
    const offers = () =>
        ['orders-empty', 'empty'].includes(W.scenario())
            ? []
            : W.get('offers', W.account()?.active === false ? [] : defaultOffers());
    const positions = () =>
        ['pools-empty', 'empty'].includes(W.scenario())
            ? []
            : W.get(
                  'pools',
                  W.account()?.active === false
                      ? []
                      : [
                            {
                                id: poolId,
                                shares: '25.0000000',
                                assetA: 'xlm',
                                assetB: 'usdc',
                                underlyingA: '450.0000000',
                                underlyingB: '63.5000000',
                                sponsor: W.scenario() === 'pool-sponsored' ? W.issuerB : '',
                                ledger: '58420305',
                            },
                        ]
              );
    const poolRow = (item) => {
        const assetA = W.asset(item.assetA) || { code: item.assetA.toUpperCase() };
        const assetB = W.asset(item.assetB) || { code: item.assetB.toUpperCase() };
        const underlying =
            W.scenario() === 'pool-unavailable'
                ? t('market.poolUnavailable')
                : `${W.amount(item.underlyingA)} ${assetA.code} / ${W.amount(item.underlyingB)} ${assetB.code}`;
        return `<button type="button" class="wallet-list-option wallet-pool-row" data-wallet-action="pool-detail" data-pool="${esc(item.id)}"><span class="wallet-order-main"><span class="wallet-order-icons">${assetBadge(assetA, 'wallet-order-asset-icon')}${assetBadge(assetB, 'wallet-order-asset-icon')}</span><span class="wallet-order-copy"><strong>${esc(assetA.code)} / ${esc(assetB.code)}</strong><small>${esc(underlying)}</small></span></span><span class="wallet-pool-end"><span class="wallet-pool-shares"><strong>${esc(W.amount(item.shares))}</strong><small>${esc(t('market.shareUnit'))}</small></span>${W.icon('chevron')}</span></button>`;
    };
    const poolsMarkup = () => {
        let html = !W.capabilities().canSign ? note(t('market.readOnly')) : '';
        if (W.scenario() === 'pools-loading') return html + '<div class="wallet-loading" role="status"></div>';
        if (['pools-error', 'market-error'].includes(W.scenario())) return html + note(t('market.loadError'), 'error');
        html += positions().map(poolRow).join('') || note(t('market.empty'));
        if (listError) html += note(t(listError), 'error');
        return html;
    };
    const orderPrice = (item, selling, buying) => {
        const ratio = Number(item.n) / Number(item.d);
        const price = new Intl.NumberFormat('en-US', {
            useGrouping: false,
            maximumSignificantDigits: 9,
        }).format(ratio);
        return `1 ${selling.code} ${Number(price) === ratio ? '=' : '≈'} ${price} ${buying.code}`;
    };
    const orderRow = (item) => {
        const selling = W.asset(item.selling) || { code: item.selling.toUpperCase() };
        const buying = W.asset(item.buying) || { code: item.buying.toUpperCase() };
        return `<button type="button" class="wallet-list-option wallet-order-row" data-wallet-action="offer-detail" data-offer="${esc(item.id)}"><span class="wallet-order-main"><span class="wallet-order-icons">${assetBadge(selling, 'wallet-order-asset-icon')}${assetBadge(buying, 'wallet-order-asset-icon')}</span><span class="wallet-order-copy"><span class="wallet-order-amount-line"><strong>${esc(selling.code)} → ${esc(buying.code)}</strong><strong class="wallet-order-quantity">${esc(W.amount(item.amount))}</strong></span><small class="wallet-order-price">${esc(orderPrice(item, selling, buying))}</small></span></span>${W.icon('chevron')}</button>`;
    };
    const renderHost = () => {
        if (page !== 'markets') {
            window.FresnicaHome?.render();
            return;
        }
        const caps = W.capabilities();
        let html = W.accountCard({ nameFirst: true, shortAddress: true, hideLabel: true });
        let footer = '';
        let right = '';
        if (!caps.classic) html += note(t('trustlines.unsupported.message'));
        else if (!caps.active) html += note(t('home.inactive.fundMessage'));
        else {
            if (!caps.canSign) html += note(t('market.readOnly'));
            if (!caps.fresh) html += note(t('balance.cache.stale'), 'warning');
            if (['orders-loading', 'loading'].includes(W.scenario()))
                html += '<div class="wallet-loading" role="status"></div>';
            if (['orders-error', 'market-error', 'error'].includes(W.scenario()))
                html += note(t('market.loadError'), 'error');
            const refreshLabel = esc(t('market.refresh'));
            right = `<button type="button" class="wallet-icon-button" data-wallet-action="market-refresh" aria-label="${refreshLabel}" title="${refreshLabel}">${W.icon('refresh')}</button>`;
            const unavailable = ['orders-loading', 'orders-error', 'market-error'].includes(W.scenario());
            footer = button(t('market.create'), 'offer-create', 'primary', !canSign() || unavailable);
            if (!['orders-error', 'market-error', 'error', 'orders-loading', 'loading'].includes(W.scenario()))
                html += offers().map(orderRow).join('') || note(t('market.empty'));
            if (listError) html += note(t(listError), 'error');
        }
        W.renderPage(t('market.orders'), html, footer, { right });
        root.dataset.reviewStage = 'W17';
    };
    const leave = () => {
        operationEpoch += 1;
        flow = null;
        const current = modal;
        modal = null;
        current?.close('done');
        renderHost();
    };
    const ensureModal = (title, full) => {
        if (!modal || !modal.overlay.isConnected)
            modal = W.sheet({
                title,
                content: '',
                modal: full,
                large: !full,
                id: 'market-flow',
                onClose: () => {
                    modal = null;
                    flow = null;
                    operationEpoch += 1;
                    claimAuthorization?.close('expired');
                    claimAuthorization = null;
                    renderHost();
                },
            });
        modal.overlay.classList.toggle('wallet-overlay-modal', full);
        modal.overlay.classList.toggle('wallet-overlay-large', !full);
        modal.overlay.querySelector('h2').textContent = title;
        const close = modal.overlay.querySelector('[data-wallet-dismiss][aria-label]');
        const isClaim = flow?.kind.startsWith('claim-');
        modal.overlay.classList.toggle('wallet-market-result-page', flow?.kind === 'market-result');
        modal.overlay.querySelector('.wallet-sheet-header').classList.toggle('wallet-claim-header', isClaim && full);
        close.setAttribute('aria-label', t(isClaim && full ? 'common.back' : 'common.close'));
        close.innerHTML = W.icon(isClaim && full ? 'back' : 'close');
        return modal;
    };
    const currentLease = () => ({ epoch: operationEpoch, context: F.contextKey() });
    const current = (lease) => !!flow && lease.epoch === operationEpoch && lease.context === F.contextKey();
    const claimAllowed = (item) =>
        canSign() &&
        W.capabilities().fresh &&
        !['claimable-stale', 'claimable-error', 'claimable-loading'].includes(W.scenario()) &&
        item.availability === 'claimable' &&
        item.risk !== 'SPAM';
    const openClaim = (id) => {
        const item = claimables().find((row) => row.id === id);
        if (!item) return;
        flow = {
            kind: 'claim-detail',
            item,
            technical: false,
            error: '',
            busy: false,
            applied: false,
            context: F.contextKey(),
        };
        renderFlow();
    };
    const openOffer = (id) => {
        const offer = id ? offers().find((item) => item.id === id) : null;
        flow = {
            kind: 'offer',
            offer,
            base: offer?.selling || 'xlm',
            counter: offer?.buying || W.assets().find((item) => item.id !== 'xlm')?.id,
            side: 'sell',
            amount: offer?.amount || '',
            price: offer?.price || '',
            error: '',
            busy: false,
            applied: false,
            context: F.contextKey(),
        };
        renderFlow();
    };
    const openPool = (id) => {
        const item = positions().find((row) => row.id === id);
        if (!item) return;
        flow = {
            kind: 'pool',
            position: item,
            all: true,
            closeLine: false,
            amount: '',
            slippagePercent: '0.5',
            technical: false,
            error: '',
            busy: false,
            applied: false,
            context: F.contextKey(),
        };
        renderFlow();
    };
    const readFields = () => {
        if (!modal || !flow) return;
        for (const [id, key] of [
            ['wallet-order-amount', 'amount'],
            ['wallet-order-price', 'price'],
            ['wallet-pool-shares', 'amount'],
            ['wallet-pool-slippage', 'slippagePercent'],
        ]) {
            const input = modal.body.querySelector(`#${id}`);
            if (input) flow[key] = input.value;
        }
        const close = modal.body.querySelector('#wallet-pool-close');
        if (close) flow.closeLine = close.checked;
    };
    const slippageBps = (percent) =>
        /^\d{1,2}(?:\.\d{1,2})?$/.test(percent) ? Math.round(Number(percent) * 100) : NaN;
    const poolEstimate = () => {
        const p = flow.position;
        const shares = flow.all ? Number(p.shares) : Number(flow.amount);
        if (!flow.all && (!W.validAmount(flow.amount) || shares > Number(p.shares))) return null;
        if (W.scenario() === 'pool-unavailable') return null;
        const ratio = shares / Number(p.shares);
        return [Number(p.underlyingA) * ratio, Number(p.underlyingB) * ratio];
    };
    const updatePoolEstimate = () => {
        if (flow?.kind !== 'pool') return;
        const values = poolEstimate();
        for (const [index, key] of ['assetA', 'assetB'].entries()) {
            const node = modal.body.querySelector(`[data-pool-estimate="${key}"]`);
            if (node) {
                const asset = W.asset(flow.position[key])?.code || flow.position[key].toUpperCase();
                node.textContent = values ? `${W.amount(values[index])} ${asset}` : '—';
            }
        }
    };
    const reviewFacts = () => {
        const common = [
            [t('market.network'), W.networkLabel()],
            [t('market.source'), `${W.accountName()} · ${W.short(W.account()?.address)}`],
        ];
        const source = [t('market.source'), W.account()?.address || '—', { address: true }];
        if (flow.operation === 'exit') {
            const p = flow.position;
            const assetA = W.asset(p.assetA);
            const assetB = W.asset(p.assetB);
            const shares = flow.all ? Number(p.shares) : Number(flow.amount);
            const ratio = shares / Number(p.shares);
            const a = Number(p.underlyingA) * ratio;
            const b = Number(p.underlyingB) * ratio;
            const minFactor = 1 - slippageBps(flow.slippagePercent) / 10000;
            const minimum = (amount) => W.amount(Math.floor(amount * minFactor * 1e7) / 1e7);
            return {
                summary: `<div class="wallet-claim-summary wallet-pool-summary"><span class="wallet-order-icons">${assetBadge(assetA, 'wallet-order-asset-icon')}${assetBadge(assetB, 'wallet-order-asset-icon')}</span><strong>${esc(assetA.code)} / ${esc(assetB.code)}</strong><div class="wallet-amount">${esc(W.amount(shares))} <small>${esc(t('market.shareUnit'))}</small></div></div>`,
                primary: [
                    [t('market.estimatedReceived'), `${W.amount(a)} ${assetA.code} / ${W.amount(b)} ${assetB.code}`],
                    [t('market.minimumReceived'), `${minimum(a)} ${assetA.code} / ${minimum(b)} ${assetB.code}`],
                    [t('market.mode'), t(flow.all ? 'market.all' : 'market.exact_shares')],
                    [t('market.slippagePercent'), `${W.amount(Number(flow.slippagePercent), 2)}%`],
                    [t('market.cleanup'), t(flow.closeLine ? 'market.close' : 'market.keep')],
                    ...(flow.closeLine
                        ? [
                              [t('market.reserveReleased'), !p.sponsor ? '1' : '0'],
                              [t('market.sponsorReserveReleased'), p.sponsor ? '1' : '0'],
                          ]
                        : []),
                    ...common,
                    [t('market.fee'), flow.closeLine ? '0.0000200' : '0.0000100'],
                    [t('market.expires'), new Date(flow.expires).toLocaleString()],
                ],
                technical: [
                    source,
                    [t('market.poolId'), p.id, { address: true }],
                    [t('market.assetA'), assetKey(assetA), { address: true }],
                    [t('market.assetB'), assetKey(assetB), { address: true }],
                    [t('market.shares'), W.amount(shares)],
                    [t('market.subentriesReleased'), flow.closeLine ? '2' : '0'],
                    [t('market.sponsor'), p.sponsor || '—'],
                    [t('market.snapshot'), new Date(flow.preparedAt).toLocaleString()],
                    [t('market.ledger'), p.ledger],
                    [t('market.operations'), t(flow.closeLine ? 'market.op.withdraw_close' : 'market.op.withdraw')],
                ],
            };
        }
        const base = W.asset(flow.base);
        const counter = W.asset(flow.counter);
        const cancel = flow.action === 'cancel';
        const quantity = cancel ? 0 : Number(flow.amount);
        const total = quantity * Number(flow.price);
        const selling = flow.side === 'sell' ? base : counter;
        const buying = flow.side === 'sell' ? counter : base;
        const sellQuantity = flow.side === 'sell' ? quantity : total;
        const buyQuantity = flow.side === 'sell' ? total : quantity;
        const ratio = { n: Math.round(Number(flow.price || 1) * 10000000), d: 10000000 };
        const price = cancel ? orderPrice(flow.offer, selling, buying) : orderPrice(ratio, base, counter);
        const summaryAmount = cancel ? W.amount(flow.offer.amount) : W.amount(sellQuantity);
        const summaryNote = cancel
            ? t('market.cancelReviewNote')
            : `${t('market.estimatedBuy')} ${W.amount(buyQuantity)} ${buying.code}`;
        return {
            summary: `<div class="wallet-claim-summary wallet-market-review-summary"><div class="wallet-market-direction">${assetBadge(selling)}<span aria-hidden="true">→</span>${assetBadge(buying)}</div><strong>${esc(selling.code)} → ${esc(buying.code)}</strong><div class="wallet-amount">${esc(summaryAmount)} <small>${esc(selling.code)}</small></div>${note(summaryNote)}</div>`,
            primary: [
                [t('market.orderPrice'), price],
                [t('market.action'), t(`market.${flow.action}`)],
                ...common,
                [t('market.fee'), '0.0000100'],
                [t('market.expires'), new Date(flow.expires).toLocaleString()],
            ],
            technical: [
                source,
                [t('market.side'), t(`market.${flow.side}`)],
                [t('market.offerId'), flow.offer?.id || '0'],
                [t('market.base'), assetKey(base), { address: true }],
                [t('market.counter'), assetKey(counter), { address: true }],
                [t('market.amount'), W.amount(quantity)],
                [t('market.requestedPrice'), cancel ? '1' : flow.price],
                [t('market.effectivePrice'), `${ratio.n}/${ratio.d}`],
                [t('market.counterTotal'), W.amount(total)],
                [t('market.requiredSelling'), `${W.amount(sellQuantity)} ${selling.code}`],
                [t('market.requiredBuying'), `${W.amount(buyQuantity)} ${buying.code}`],
                [t('market.operations'), t(flow.side === 'buy' ? 'market.op.buy_offer' : 'market.op.sell_offer')],
            ],
        };
    };
    function renderFlow() {
        if (!flow) return;
        let title;
        let html = '';
        let footer = '';
        const full = flow.kind !== 'claim-detail';
        if (flow.kind === 'claim-detail') {
            const item = flow.item;
            title = t('claimable.details');
            html =
                claimSummary(item) +
                pairs([
                    [t('claimable.status'), availability(item)],
                    [t('claimable.risk'), t(`claimable.risk.${item.risk}`)],
                ]);
            if (item.availability === 'locked')
                html += note(t('claimable.availableAt', { time: new Date(item.nextAt).toLocaleString() }));
            if (item.availability === 'unknown') html += note(t('claimable.unknownReason'));
            if (item.risk !== 'SAFE') html += note(t('claimable.caution'), 'warning');
            html += button(t('claimable.claim'), 'claim-prepare', 'primary', !claimAllowed(item));
            if (item.risk !== 'SAFE')
                html += `<div class="wallet-stack">${button(t(item.risk === 'SPAM' ? 'claimable.restore' : 'claimable.markSpam'), 'claim-risk', 'quiet')}</div>`;
            html += `<button type="button" class="wallet-market-group" data-wallet-action="claim-technical" aria-expanded="${flow.technical}"><span>${esc(t('claimable.technicalDetails'))}</span>${W.icon('down')}</button>`;
            if (flow.technical)
                html += pairs([
                    [t('claimable.balanceId'), item.id, { address: true }],
                    [t('claimable.status'), availability(item)],
                    [t('claimable.risk'), t(`claimable.risk.${item.risk}`)],
                    [t('claimable.sponsor'), item.sponsor, { address: true }],
                    [t('claimable.issuer'), W.issuerDisplay(item), { address: !!item.issuer }],
                    [t('claimable.ledgerTime'), new Date(Date.now() - 60000).toLocaleString()],
                ]);
        } else if (flow.kind === 'claim-preparing') {
            title = t('claimable.review');
            html = '<div class="wallet-loading" role="status"></div>' + note(t('claimable.preparing'));
        } else if (flow.kind === 'claim-review') {
            title = t('claimable.review');
            const item = flow.item;
            html =
                note(t('claimable.reviewWarning')) +
                claimSummary(item) +
                pairs([
                    [t('claimable.source'), W.account().address, { address: true }],
                    [t('claimable.balanceId'), item.id, { address: true }],
                    [t('claimable.fee'), '100'],
                    [t('claimable.risk'), item.risk],
                ]) +
                (item.risk !== 'SAFE' ? note(t('claimable.caution'), 'warning') : '') +
                (flow.error ? note(t(flow.error), 'error') : '');
            footer = W.slider(t('claimable.slideToClaim'), flow.busy || !canSign());
        } else if (flow.kind === 'claim-result') {
            title = t('claimable.result');
            html =
                W.result('claimable', flow.outcome) +
                (flow.outcome === 'uncertain'
                    ? button(t('claimable.checkStatus'), 'market-check', 'secondary', flow.busy)
                    : '') +
                `<div class="wallet-stack">${button(t('claimable.done'), 'market-close', 'primary')}</div>`;
        } else if (flow.kind === 'offer') {
            title = t('market.orderDetails');
            if (!W.capabilities().canSign) html += note(t('market.readOnly'));
            if (flow.offer) {
                const selling = W.asset(flow.base);
                const buying = W.asset(flow.counter);
                const identity = (asset, label) =>
                    `<div class="wallet-order-detail-asset">${assetBadge(asset)}<strong>${esc(asset.code)}</strong><small>${esc(t(label))}</small></div>`;
                const issuerRow = (label, address) => [
                    t(label),
                    `<span class="wallet-address" title="${esc(address)}">${esc(W.short(address))}</span>`,
                    { html: true },
                ];
                html +=
                    `<div class="wallet-order-detail-pair">${identity(selling, 'market.selling')}<span aria-hidden="true">→</span>${identity(buying, 'market.buying')}</div>` +
                    pairs([
                        [t('market.offerId'), flow.offer.id],
                        ...(W.issuerDisplay(selling) ? [issuerRow('market.selling', W.issuerDisplay(selling))] : []),
                        ...(W.issuerDisplay(buying) ? [issuerRow('market.buying', W.issuerDisplay(buying))] : []),
                        [t('market.currentPrice'), orderPrice(flow.offer, selling, buying)],
                    ]) +
                    field('wallet-order-amount', `${t('market.orderAmount')} (${selling.code})`, flow.amount, {
                        inputmode: 'decimal',
                    }) +
                    field(
                        'wallet-order-price',
                        `${t('market.orderPrice')} (${buying.code} / ${selling.code})`,
                        flow.price,
                        {
                            inputmode: 'decimal',
                        }
                    ) +
                    note(t('market.offerWarning'));
                footer = `<div class="wallet-inline-actions wallet-order-actions">${button(t('market.cancelOffer'), 'offer-cancel', 'secondary', !canSign() || flow.busy)}${button(t('market.update'), 'offer-prepare', 'primary', !canSign() || flow.busy || !flow.counter)}</div>`;
            } else {
                html +=
                    note(t('market.pairHint')) +
                    W.assetButton('market-base', t('market.base'), W.asset(flow.base)) +
                    W.assetButton('market-counter', t('market.counter'), W.asset(flow.counter)) +
                    `<div class="wallet-chips">${['sell', 'buy'].map((side) => `<button type="button" class="wallet-chip" data-wallet-action="market-side" data-side="${side}" aria-pressed="${flow.side === side}">${esc(t(`market.${side}`))}</button>`).join('')}</div>` +
                    field('wallet-order-amount', t('market.amount'), flow.amount, { inputmode: 'decimal' }) +
                    field('wallet-order-price', t('market.price'), flow.price, { inputmode: 'decimal' }) +
                    note(t('market.offerWarning'));
                footer = button(
                    t('market.create'),
                    'offer-prepare',
                    'primary',
                    !canSign() || flow.busy || !flow.counter
                );
            }
        } else if (flow.kind === 'pool') {
            title = t('market.poolDetails');
            const p = flow.position;
            const assetA = W.asset(p.assetA) || { code: p.assetA.toUpperCase() };
            const assetB = W.asset(p.assetB) || { code: p.assetB.toUpperCase() };
            html = `<div class="wallet-claim-summary wallet-pool-summary"><span class="wallet-order-icons">${assetBadge(assetA, 'wallet-order-asset-icon')}${assetBadge(assetB, 'wallet-order-asset-icon')}</span><strong>${esc(assetA.code)} / ${esc(assetB.code)}</strong><div class="wallet-amount">${esc(W.amount(p.shares))} <small>${esc(t('market.shareUnit'))}</small></div></div>`;
            if (W.scenario() === 'pool-unavailable') html += note(t('market.poolUnavailable'), 'error');
            else
                html +=
                    `<h3 class="wallet-section-title">${esc(t('market.estimatedReceived'))}</h3>` +
                    pairs([
                        [assetA.code, '<span data-pool-estimate="assetA">—</span>', { html: true }],
                        [assetB.code, '<span data-pool-estimate="assetB">—</span>', { html: true }],
                    ]);
            html +=
                note(t('market.liveWarning')) +
                `<div class="wallet-chips wallet-pool-modes">${[
                    ['all', true],
                    ['partial', false],
                ]
                    .map(
                        ([key, all]) =>
                            `<button type="button" class="wallet-chip" data-wallet-action="pool-mode" data-all="${all}" aria-pressed="${flow.all === all}">${esc(t(`market.${key}`))}</button>`
                    )
                    .join('')}</div>` +
                (flow.all
                    ? ''
                    : field('wallet-pool-shares', t('market.shares'), flow.amount, { inputmode: 'decimal' })) +
                `<div class="wallet-pool-slippage">${field(
                    'wallet-pool-slippage',
                    t('market.slippagePercent'),
                    flow.slippagePercent,
                    {
                        inputmode: 'decimal',
                        hint: t('market.slippagePercentHint'),
                    }
                )}<span class="wallet-pool-percent" aria-hidden="true">%</span></div>` +
                `<label class="wallet-toggle"><span>${esc(t('market.closeLine'))}</span><input id="wallet-pool-close" class="wallet-activity-switch" role="switch" type="checkbox"${flow.closeLine ? ' checked' : ''}${!flow.all || flow.busy ? ' disabled' : ''}/></label>` +
                note(t('market.closeWarning')) +
                `<button type="button" class="wallet-market-group" data-wallet-action="pool-technical" aria-expanded="${flow.technical}"><span>${esc(t('claimable.technicalDetails'))}</span>${W.icon('down')}</button>`;
            if (flow.technical)
                html += pairs([
                    [t('market.poolId'), p.id, { address: true }],
                    [assetA.code, W.issuerDisplay(assetA), { address: !!assetA.issuer }],
                    [assetB.code, W.issuerDisplay(assetB), { address: !!assetB.issuer }],
                ]);
            footer = button(t('market.exit'), 'pool-prepare', 'primary', !canSign() || flow.busy);
        } else if (flow.kind === 'market-review') {
            title = t(flow.operation === 'exit' ? 'market.exit' : `market.review.${flow.action}`);
            const review = reviewFacts();
            html =
                note(t('market.reviewWarning')) +
                review.summary +
                pairs(review.primary) +
                `<details class="wallet-market-review-details"><summary class="wallet-market-group"><span>${esc(t('claimable.technicalDetails'))}</span>${W.icon('down')}</summary>${pairs(review.technical)}</details>` +
                field('wallet-market-passphrase', t('market.passphrase'), '', {
                    type: 'password',
                    hint: t('market.passphraseHint'),
                });
            footer = W.slider(t('market.confirm'), !F.quick() || flow.busy || !canSign());
        } else if (flow.kind === 'market-result') {
            title = t('market.result');
            html = W.result('market', flow.outcome);
            footer =
                (flow.outcome === 'uncertain'
                    ? `<div class="wallet-market-result-check">${button(t('market.check'), 'market-check', 'secondary', flow.busy)}</div>`
                    : '') +
                button(
                    t('claimable.done'),
                    'market-close',
                    flow.outcome === 'submitted' ? 'primary' : 'secondary',
                    flow.busy
                );
        }
        if (flow.busy && !flow.kind.includes('preparing'))
            html = '<div class="wallet-loading" role="status"></div>' + html;
        if (flow.error) html += note(t(flow.error), 'error');
        const target = ensureModal(title, full);
        target.overlay.dataset.reviewSurface =
            {
                'claim-detail': 'W14',
                'claim-review': 'W15',
                'claim-result': 'W16',
                offer: 'W18',
                pool: 'W20',
                'market-review': 'W21',
                'market-result': 'W22',
            }[flow.kind] || '';
        target.body.innerHTML = html;
        updatePoolEstimate();
        if (flow.busy)
            target.body.querySelectorAll('input,select,button').forEach((node) => {
                node.disabled = true;
            });
        target.overlay.querySelector('.wallet-modal-footer')?.remove();
        if (footer)
            target.body.after(
                Object.assign(document.createElement('footer'), { className: 'wallet-modal-footer', innerHTML: footer })
            );
        target.body.querySelectorAll('input').forEach((input) =>
            input.addEventListener('input', () => {
                readFields();
                updatePoolEstimate();
            })
        );
        target.body.querySelector('#wallet-market-passphrase')?.addEventListener('input', (event) => {
            if (flow?.kind !== 'market-review') return;
            const slide = target.overlay.querySelector('[data-wallet-slide]');
            slide.disabled = (!F.quick() && !event.target.value) || flow.busy || !canSign();
            slide.parentElement.classList.toggle('is-disabled', slide.disabled);
        });
        if (flow.kind === 'claim-review') W.bindSlide(target.overlay, authorizeClaim);
        if (flow.kind === 'market-review') W.bindSlide(target.overlay, submit);
    }
    const prepareClaim = () => {
        if (!flow || !claimAllowed(flow.item)) return;
        operationEpoch += 1;
        flow.kind = 'claim-preparing';
        flow.error = '';
        renderFlow();
        const lease = currentLease();
        setTimeout(() => {
            if (!current(lease)) return;
            if (
                W.scenario() === 'claimable-prepare-error' ||
                (flow.item.issuer &&
                    !W.assets().some(
                        (item) => item.code === flow.item.code && item.issuer === flow.item.issuer && item.authorized
                    ))
            ) {
                listError = 'claimable.prepareError';
                leave();
                return;
            }
            flow.kind = 'claim-review';
            flow.preparedAt = now();
            flow.expires = Date.now() + 120000;
            renderFlow();
            modal.body.scrollTop = 0;
        }, 260);
    };
    const prepareMarket = (operation, cancel = false) => {
        if (!flow || !canSign() || flow.busy) return;
        readFields();
        if (F.quick() && !cancel) {
            if (operation === 'exit') {
                const bps = slippageBps(flow.slippagePercent);
                if (!Number.isFinite(bps) || bps > 1000) flow.slippagePercent = '0.5';
                if (!flow.all && (!W.validAmount(flow.amount) || Number(flow.amount) > Number(flow.position.shares)))
                    flow.amount = String(Math.min(1, Number(flow.position.shares)));
            } else {
                if (!W.validAmount(flow.amount)) flow.amount = '1';
                if (!W.validAmount(flow.price)) flow.price = '1';
            }
        }
        let error = '';
        if (operation === 'exit') {
            const bps = slippageBps(flow.slippagePercent);
            if (!Number.isFinite(bps) || bps > 1000) error = 'market.error.slippage_out_of_range';
            else if (!flow.all && (!W.validAmount(flow.amount) || Number(flow.amount) > Number(flow.position.shares)))
                error = 'market.error.insufficient_pool_shares';
            else if (flow.closeLine && !flow.all) error = 'market.error.close_requires_full_exit';
            else if (W.scenario() === 'pool-unavailable') error = 'market.error.pool_state_unavailable';
        } else if (!cancel) {
            if (
                !flow.base ||
                !flow.counter ||
                flow.base === flow.counter ||
                !W.validAmount(flow.amount) ||
                !W.validAmount(flow.price)
            )
                error = 'market.error.invalid_request';
            else if (!W.asset(flow.base)?.authorized || !W.asset(flow.counter)?.authorized)
                error = 'market.error.not_authorized';
            else if (
                (flow.side === 'sell' ? Number(flow.amount) : Number(flow.amount) * Number(flow.price)) >
                Number(W.asset(flow.side === 'sell' ? flow.base : flow.counter)?.available)
            )
                error = 'market.error.insufficient_source';
        }
        if (!error && W.scenario().startsWith('market-error-')) {
            const code = W.scenario().slice('market-error-'.length);
            if (t(`market.error.${code}`) !== `market.error.${code}`) error = `market.error.${code}`;
        }
        if (error) {
            flow.error = error;
            renderFlow();
            return;
        }
        flow.busy = true;
        flow.error = '';
        renderFlow();
        const lease = currentLease();
        setTimeout(() => {
            if (!current(lease)) return;
            flow.busy = false;
            flow.operation = operation;
            flow.action = cancel ? 'cancel' : flow.offer ? 'update' : 'create';
            if (cancel) {
                flow.amount = '0';
                flow.price = '1';
            }
            flow.preparedAt = now();
            flow.expires = Date.now() + 120000;
            flow.kind = 'market-review';
            renderFlow();
            modal.body.scrollTop = 0;
        }, 260);
    };
    const addActivity = (family, record) =>
        W.set(
            'activity',
            [
                {
                    id: `${family}-${Date.now()}`,
                    family,
                    status: 'submitted',
                    direction: family === 'payments' ? 'incoming' : 'neutral',
                    source: W.account().address,
                    destination: W.account().address,
                    hash: W.recordHash,
                    time: now(),
                    ...record,
                },
                ...W.get('activity', []),
            ].slice(0, 50)
        );
    const applyOutcome = () => {
        if (!flow || flow.applied || flow.outcome !== 'submitted') return;
        flow.applied = true;
        if (flow.kind.startsWith('claim-')) {
            W.set('claimed', [...W.get('claimed', []), flow.item.id]);
            const assets = W.assets();
            const asset = assets.find((item) => item.code === flow.item.code && item.issuer === flow.item.issuer);
            if (asset) {
                asset.balance = (Number(asset.balance) + Number(flow.item.amount)).toFixed(7);
                asset.available = (Number(asset.available) + Number(flow.item.amount)).toFixed(7);
                W.saveAssets(assets);
            }
            addActivity('other', {
                detailKind: 'claimable-reference',
                direction: 'incoming',
                balanceId: flow.item.id,
                effects: true,
                amount: flow.item.amount,
                code: flow.item.code,
                type: 'claim_claimable_balance',
                title: 'activity.entry.claimableClaimed',
            });
        } else if (flow.operation === 'exit') {
            const position = flow.position;
            const shares = flow.all ? Number(position.shares) : Number(flow.amount);
            const ratio = shares / Number(position.shares);
            W.set(
                'pools',
                positions()
                    .filter((item) => !(flow.closeLine && item.id === position.id))
                    .map((item) =>
                        item.id === position.id
                            ? {
                                  ...item,
                                  shares: (Number(item.shares) - shares).toFixed(7),
                                  underlyingA: (Number(item.underlyingA) * (1 - ratio)).toFixed(7),
                                  underlyingB: (Number(item.underlyingB) * (1 - ratio)).toFixed(7),
                              }
                            : item
                    )
            );
            addActivity('pools', {
                amount: (Number(position.underlyingB) * ratio).toFixed(7),
                code: W.asset(position.assetB).code,
                shares: shares.toFixed(7),
                reserves: `${W.amount(Number(position.underlyingA) * ratio)} ${W.asset(position.assetA).code} / ${W.amount(Number(position.underlyingB) * ratio)} ${W.asset(position.assetB).code}`,
                type: 'liquidity_pool_withdraw',
                title: 'activity.entry.poolWithdrawal',
            });
        } else {
            const currentOffers = offers();
            if (flow.action === 'cancel')
                W.set(
                    'offers',
                    currentOffers.filter((item) => item.id !== flow.offer.id)
                );
            else {
                const next = {
                    id: flow.offer?.id || String(31742053 + currentOffers.length),
                    selling: flow.side === 'sell' ? flow.base : flow.counter,
                    buying: flow.side === 'sell' ? flow.counter : flow.base,
                    amount: flow.side === 'sell' ? flow.amount : String(Number(flow.amount) * Number(flow.price)),
                    price: flow.side === 'sell' ? flow.price : String(1 / Number(flow.price)),
                    n: String(Math.round(Number(flow.price) * 10000000)),
                    d: '10000000',
                };
                W.set('offers', [...currentOffers.filter((item) => item.id !== next.id), next]);
            }
            addActivity('offers', {
                amount: flow.action === 'cancel' ? '0' : flow.amount,
                code: W.asset(flow.base).code,
                buying: W.asset(flow.counter).code,
                offerId: flow.offer?.id || '31742053',
                price: flow.price,
                type: flow.side === 'buy' ? 'manage_buy_offer' : 'manage_sell_offer',
                title: flow.side === 'buy' ? 'activity.entry.buyOfferChanged' : 'activity.entry.sellOfferChanged',
            });
        }
    };
    function authorizeClaim() {
        if (claimAuthorization || flow?.kind !== 'claim-review' || flow.busy || !claimAllowed(flow.item)) return;
        if (flow.context !== F.contextKey() || Date.now() >= flow.expires || W.scenario() === 'expired') {
            flow.error = 'claimable.prepareError';
            renderFlow();
            return;
        }
        const lease = currentLease();
        claimAuthorization = F.requestPassphrase({
            reviewSurface: 'W15',
            title: F.tx('Enter App Passphrase', '输入应用口令', '輸入應用程式口令'),
            inputLabel: t('claimable.passphrase'),
            compact: true,
            contextKey: lease.context,
            failureMessage: t('claimable.submitError'),
            onCancel: (reason) => {
                claimAuthorization = null;
                if (reason === 'expired' && current(lease) && flow.kind === 'claim-review') {
                    flow.error = 'claimable.prepareError';
                    renderFlow();
                }
            },
            onConfirm: () => {
                claimAuthorization = null;
                if (current(lease) && flow.kind === 'claim-review' && claimAllowed(flow.item)) submit(true);
            },
        });
    }
    function submit(claimAuthorized = false) {
        if (!flow || flow.busy || !canSign()) return;
        const claim = flow.kind === 'claim-review';
        if (claim && !claimAuthorized) return;
        const input = modal.body.querySelector('#wallet-market-passphrase');
        if (!claim && !F.quick() && !input?.value) {
            flow.error = 'market.error.general';
            renderFlow();
            return;
        }
        if (flow.context !== F.contextKey() || Date.now() >= flow.expires || W.scenario() === 'expired') {
            flow.error = claim ? 'claimable.prepareError' : 'market.selectionChanged';
            renderFlow();
            return;
        }
        if (W.scenario() === 'wrong-passphrase') {
            flow.error = claim ? 'claimable.submitError' : 'market.error.general';
            renderFlow();
            return;
        }
        if (input) input.value = '';
        flow.busy = true;
        flow.error = '';
        renderFlow();
        const lease = currentLease();
        setTimeout(() => {
            if (!current(lease)) return;
            flow.busy = false;
            flow.outcome = W.outcome();
            if (
                !claim &&
                !['submitted', 'rejected', 'uncertain', 'unsupported-signer', 'authorization-blocked'].includes(
                    flow.outcome
                )
            )
                flow.outcome = 'authorization-blocked';
            flow.kind = claim ? 'claim-result' : 'market-result';
            applyOutcome();
            renderFlow();
            renderHost();
        }, 260);
    }
    const check = () => {
        if (!flow || flow.busy) return;
        flow.busy = true;
        flow.error = '';
        renderFlow();
        const lease = currentLease();
        setTimeout(() => {
            if (!current(lease)) return;
            flow.busy = false;
            if (W.scenario() === 'reconcile-error')
                flow.error = flow.kind === 'claim-result' ? 'claimable.submitError' : 'market.error.general';
            else {
                flow.outcome = W.scenario() === 'reconcile-rejected' ? 'rejected' : 'submitted';
                applyOutcome();
            }
            renderFlow();
            renderHost();
        }, 280);
    };
    W.bindActions(root, {
        'claim-detail': (node) => openClaim(node.dataset.claim),
        'claim-suspect': () => {
            suspectOpen = !suspectOpen;
            renderHost();
        },
        'claim-spam': () => {
            spamOpen = !spamOpen;
            renderHost();
        },
        'claim-more': () => {
            spamCount += 20;
            renderHost();
        },
        'claim-technical': () => {
            flow.technical = !flow.technical;
            renderFlow();
        },
        'claim-prepare': prepareClaim,
        'claim-risk': () => {
            if (W.scenario() === 'risk-save-error') {
                flow.error = 'claimable.error';
                renderFlow();
                return;
            }
            W.set('claimable-risks', {
                ...W.get('claimable-risks', {}),
                [flow.item.id]: flow.item.risk === 'SPAM' ? 'SUSPECT' : 'SPAM',
            });
            leave();
        },
        'offer-create': () => openOffer(),
        'offer-detail': (node) => openOffer(node.dataset.offer),
        'pool-detail': (node) => openPool(node.dataset.pool),
        'market-base': () => {
            readFields();
            W.openAssetPicker({
                selected: flow.base,
                label: t('market.base'),
                purpose: 'receive',
                onPick: (asset) => {
                    if (!flow) return;
                    flow.base = asset.id;
                    flow.error = '';
                    renderFlow();
                },
            });
        },
        'market-counter': () => {
            readFields();
            W.openAssetPicker({
                selected: flow.counter,
                label: t('market.counter'),
                purpose: 'receive',
                onPick: (asset) => {
                    if (!flow) return;
                    flow.counter = asset.id;
                    flow.error = '';
                    renderFlow();
                },
            });
        },
        'market-side': (node) => {
            readFields();
            flow.side = node.dataset.side;
            renderFlow();
        },
        'offer-prepare': () => prepareMarket('offer'),
        'offer-cancel': () => prepareMarket('offer', true),
        'pool-mode': (node) => {
            readFields();
            flow.all = node.dataset.all === 'true';
            if (!flow.all) flow.closeLine = false;
            renderFlow();
        },
        'pool-technical': () => {
            readFields();
            flow.technical = !flow.technical;
            renderFlow();
        },
        'pool-prepare': () => prepareMarket('exit'),
        'market-close': leave,
        'market-check': check,
        'market-refresh': () => {
            listError = '';
            F.go(page === 'markets' ? 'mobile-markets.html' : 'mobile-demo-1-1.html', {
                scenario: 'ready',
                ...(page === 'markets'
                    ? { view: 'orders' }
                    : {
                          category: root.querySelector('[data-wallet-category]')?.dataset.walletCategory || 'claimable',
                      }),
            });
        },
    });
    W.watch(renderHost, () => {
        leave();
        suspectOpen = true;
        spamOpen = false;
        listError = '';
    });
    window.FresnicaMarkets = Object.freeze({
        claimableMarkup,
        poolsMarkup,
        openClaim,
        openOffer,
        openPool,
        claimableCount: () =>
            claimables().filter((item) => item.availability === 'claimable' && item.risk !== 'SPAM').length,
    });
    renderHost();
    if (page === 'markets' && (W.query.get('reviewSurface') || W.query.get('audit')) === 'W18')
        root.querySelector('[data-wallet-action="offer-create"]:not(:disabled)')?.click();
})();
