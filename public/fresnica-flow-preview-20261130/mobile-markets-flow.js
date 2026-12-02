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
    let suspectOpen = true;
    let spamOpen = false;
    let spamCount = 20;
    let listError = '';
    let operationEpoch = 0;
    const now = () => new Date().toISOString();
    const assetKey = (asset) => `${asset.code}${asset.issuer ? `:${asset.issuer}` : ''}`;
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
    const claimIcon = (item) => {
        const known = W.baseAssets.find((asset) => asset.code === item.code && asset.issuer === item.issuer);
        const artwork = known && window.FresnicaHome?.assetArtwork(known.id);
        return `<span class="wallet-claim-asset-icon" aria-hidden="true">${artwork || esc(item.code.slice(0, 2))}</span>`;
    };
    const claimSummary = (item) =>
        `<div class="wallet-claim-summary">${claimIcon(item)}<div class="wallet-amount">${esc(W.amount(item.amount))} <small>${esc(item.code)}</small></div></div>`;
    const claimRow = (item) =>
        `<button type="button" class="wallet-list-option wallet-claim-row${item.risk === 'SUSPECT' ? ' is-suspect' : ''}" data-wallet-action="claim-detail" data-claim="${esc(item.id)}"><span class="wallet-claim-identity">${claimIcon(item)}<span class="wallet-claim-identity-copy"><strong>${esc(item.code)}</strong><small>${esc(item.issuer ? W.short(item.issuer) : t('claimable.nativeIssuer'))}</small></span></span><span><strong class="wallet-claim-quantity">${esc(W.amount(item.amount))}</strong><small>${esc(availability(item))}</small></span></button>`;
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
    const poolsMarkup = () => {
        let html = !W.capabilities().canSign ? note(t('market.readOnly')) : '';
        if (W.scenario() === 'pools-loading') html += '<div class="wallet-loading" role="status"></div>';
        if (['pools-error', 'market-error'].includes(W.scenario()))
            return html + note(t('market.loadError'), 'error') + button(t('market.refresh'), 'market-refresh');
        html += button(t('market.refresh'), 'market-refresh', 'quiet');
        const rows = positions();
        html += rows.length
            ? rows
                  .map(
                      (item) =>
                          `<button type="button" class="wallet-list-option" data-wallet-action="pool-detail" data-pool="${esc(item.id)}"><span><strong>${esc(W.asset(item.assetA)?.code || item.assetA)} / ${esc(W.asset(item.assetB)?.code || item.assetB)}</strong><small>${esc(t('market.shares'))}: ${esc(W.amount(item.shares))}</small><small>${esc(W.scenario() === 'pool-unavailable' ? t('market.poolUnavailable') : `${W.amount(item.underlyingA)} / ${W.amount(item.underlyingB)}`)}</small></span>${W.icon('chevron')}</button>`
                  )
                  .join('')
            : note(t('market.empty'));
        if (listError) html += note(t(listError), 'error');
        return html;
    };
    const renderHost = () => {
        if (page !== 'markets') {
            window.FresnicaHome?.render();
            return;
        }
        const caps = W.capabilities();
        let html = W.accountCard();
        if (!caps.classic) html += note(t('trustlines.unsupported.message'));
        else if (!caps.active) html += note(t('home.inactive.fundMessage'));
        else {
            if (!caps.canSign) html += note(t('market.readOnly'));
            if (!caps.fresh) html += note(t('balance.cache.stale'), 'warning');
            if (['orders-loading', 'loading'].includes(W.scenario()))
                html += '<div class="wallet-loading" role="status"></div>';
            if (['orders-error', 'market-error', 'error'].includes(W.scenario()))
                html += note(t('market.loadError'), 'error');
            html += `<div class="wallet-inline-actions">${button(t('market.refresh'), 'market-refresh')}${button(t('market.create'), 'offer-create', 'primary', !canSign() || ['orders-loading', 'orders-error', 'market-error'].includes(W.scenario()))}</div>`;
            if (!['orders-error', 'market-error', 'error', 'orders-loading', 'loading'].includes(W.scenario()))
                html +=
                    offers()
                        .map(
                            (item) =>
                                `<button type="button" class="wallet-list-option" data-wallet-action="offer-detail" data-offer="${esc(item.id)}"><span><strong>${esc(W.asset(item.selling)?.code || item.selling)} → ${esc(W.asset(item.buying)?.code || item.buying)}</strong><small>${esc(W.amount(item.amount))} · ${esc(item.n)}/${esc(item.d)}</small><small>${esc(t('market.offerId'))}: ${esc(item.id)}</small></span>${W.icon('chevron')}</button>`
                        )
                        .join('') || note(t('market.empty'));
            if (listError) html += note(t(listError), 'error');
        }
        W.renderPage(t('market.orders'), html);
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
                    renderHost();
                },
            });
        modal.overlay.classList.toggle('wallet-overlay-modal', full);
        modal.overlay.classList.toggle('wallet-overlay-large', !full);
        modal.overlay.querySelector('h2').textContent = title;
        const close = modal.overlay.querySelector('[data-wallet-dismiss][aria-label]');
        const isClaim = flow?.kind.startsWith('claim-');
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
            slippage: '50',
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
            ['wallet-pool-slippage', 'slippage'],
        ]) {
            const input = modal.body.querySelector(`#${id}`);
            if (input) flow[key] = input.value;
        }
        const close = modal.body.querySelector('#wallet-pool-close');
        if (close) flow.closeLine = close.checked;
    };
    const reviewFacts = () => {
        const common = [
            [t('market.network'), W.networkLabel()],
            [t('market.source'), W.account()?.address || '—', { address: true }],
        ];
        if (flow.operation === 'exit') {
            const p = flow.position;
            const shares = flow.all ? Number(p.shares) : Number(flow.amount);
            const ratio = shares / Number(p.shares);
            const a = Number(p.underlyingA) * ratio;
            const b = Number(p.underlyingB) * ratio;
            const minFactor = 1 - Number(flow.slippage) / 10000;
            return common.concat([
                [t('market.poolId'), p.id, { address: true }],
                [t('market.assetA'), assetKey(W.asset(p.assetA)), { address: true }],
                [t('market.assetB'), assetKey(W.asset(p.assetB)), { address: true }],
                [t('market.mode'), t(flow.all ? 'market.all' : 'market.exact_shares')],
                [t('market.shares'), W.amount(shares)],
                [t('market.expectedA'), `${W.amount(a)} ${W.asset(p.assetA).code}`],
                [t('market.expectedB'), `${W.amount(b)} ${W.asset(p.assetB).code}`],
                [t('market.minimumA'), `${W.amount(Math.floor(a * minFactor * 1e7) / 1e7)} ${W.asset(p.assetA).code}`],
                [t('market.minimumB'), `${W.amount(Math.floor(b * minFactor * 1e7) / 1e7)} ${W.asset(p.assetB).code}`],
                [t('market.slippage'), flow.slippage],
                [t('market.cleanup'), t(flow.closeLine ? 'market.close' : 'market.keep')],
                [t('market.reserveReleased'), flow.closeLine && !p.sponsor ? '1' : '0'],
                [t('market.sponsorReserveReleased'), flow.closeLine && p.sponsor ? '1' : '0'],
                [t('market.subentriesReleased'), flow.closeLine ? '2' : '0'],
                [t('market.sponsor'), p.sponsor || '—'],
                [t('market.snapshot'), new Date(flow.preparedAt).toLocaleString()],
                [t('market.ledger'), p.ledger],
                [t('market.operations'), t(flow.closeLine ? 'market.op.withdraw_close' : 'market.op.withdraw')],
                [t('market.fee'), flow.closeLine ? '0.0000200' : '0.0000100'],
                [t('market.expires'), new Date(flow.expires).toLocaleString()],
            ]);
        }
        const base = W.asset(flow.base);
        const counter = W.asset(flow.counter);
        const quantity = flow.action === 'cancel' ? 0 : Number(flow.amount);
        const total = quantity * Number(flow.price);
        return common.concat([
            [t('market.action'), t(`market.${flow.action}`)],
            [t('market.side'), t(`market.${flow.side}`)],
            [t('market.offerId'), flow.offer?.id || '0'],
            [t('market.base'), assetKey(base), { address: true }],
            [t('market.counter'), assetKey(counter), { address: true }],
            [t('market.amount'), W.amount(quantity)],
            [t('market.requestedPrice'), flow.action === 'cancel' ? '1' : flow.price],
            [t('market.effectivePrice'), `${Math.round(Number(flow.price || 1) * 10000000)}/10000000`],
            [t('market.counterTotal'), W.amount(total)],
            [
                t('market.requiredSelling'),
                `${W.amount(flow.side === 'sell' ? quantity : total)} ${flow.side === 'sell' ? base.code : counter.code}`,
            ],
            [
                t('market.requiredBuying'),
                `${W.amount(flow.side === 'sell' ? total : quantity)} ${flow.side === 'sell' ? counter.code : base.code}`,
            ],
            [t('market.operations'), t(flow.side === 'buy' ? 'market.op.buy_offer' : 'market.op.sell_offer')],
            [t('market.fee'), '0.0000100'],
            [t('market.expires'), new Date(flow.expires).toLocaleString()],
        ]);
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
                note(item.issuer ? W.short(item.issuer) : t('claimable.nativeIssuer')) +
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
                    [t('claimable.issuer'), item.issuer || t('claimable.nativeIssuer'), { address: !!item.issuer }],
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
                    ...(item.issuer ? [[t('claimable.issuer'), item.issuer, { address: true }]] : []),
                    [t('claimable.source'), W.account().address, { address: true }],
                    [t('claimable.balanceId'), item.id, { address: true }],
                    [t('claimable.fee'), '100'],
                    [t('claimable.risk'), item.risk],
                ]) +
                (item.risk !== 'SAFE' ? note(t('claimable.caution'), 'warning') : '') +
                field('wallet-market-passphrase', t('claimable.passphrase'), '', { type: 'password' });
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
            if (flow.offer)
                html += pairs([
                    [t('market.offerId'), flow.offer.id],
                    [t('market.selling'), assetKey(W.asset(flow.base)), { address: true }],
                    [t('market.buying'), assetKey(W.asset(flow.counter)), { address: true }],
                    [t('market.effectivePrice'), `${flow.offer.n}/${flow.offer.d}`],
                ]);
            else
                html +=
                    note(t('market.pairHint')) +
                    W.assetButton('market-base', t('market.base'), W.asset(flow.base)) +
                    W.assetButton('market-counter', t('market.counter'), W.asset(flow.counter)) +
                    `<div class="wallet-chips">${['sell', 'buy'].map((side) => `<button type="button" class="wallet-chip" data-wallet-action="market-side" data-side="${side}" aria-pressed="${flow.side === side}">${esc(t(`market.${side}`))}</button>`).join('')}</div>`;
            html +=
                field('wallet-order-amount', t('market.amount'), flow.amount, { inputmode: 'decimal' }) +
                field('wallet-order-price', t('market.price'), flow.price, { inputmode: 'decimal' }) +
                note(t('market.offerWarning')) +
                button(
                    t(flow.offer ? 'market.update' : 'market.create'),
                    'offer-prepare',
                    'primary',
                    !canSign() || flow.busy || !flow.counter
                );
            if (flow.offer)
                html += `<div class="wallet-stack">${button(t('market.cancelOffer'), 'offer-cancel', 'secondary', !canSign() || flow.busy)}</div>`;
            footer = button(t('common.close'), 'market-close');
        } else if (flow.kind === 'pool') {
            title = t('market.poolDetails');
            const p = flow.position;
            html = pairs([
                [t('market.poolId'), p.id, { address: true }],
                [t('market.shares'), W.amount(p.shares)],
            ]);
            if (W.scenario() === 'pool-unavailable') html += note(t('market.poolUnavailable'), 'error');
            else
                html += pairs([
                    [t('market.assetA'), assetKey(W.asset(p.assetA)), { address: true }],
                    [t('market.assetB'), assetKey(W.asset(p.assetB)), { address: true }],
                    [t('market.expectedA'), W.amount(p.underlyingA)],
                    [t('market.expectedB'), W.amount(p.underlyingB)],
                ]);
            html +=
                note(t('market.liveWarning')) +
                `<div class="wallet-chips">${[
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
                field('wallet-pool-slippage', t('market.slippage'), flow.slippage, {
                    inputmode: 'numeric',
                    hint: t('market.slippageHint'),
                }) +
                `<label class="wallet-toggle"><span>${esc(t('market.closeLine'))}</span><input id="wallet-pool-close" type="checkbox"${flow.closeLine ? ' checked' : ''}${!flow.all || flow.busy ? ' disabled' : ''}/></label>` +
                note(t('market.closeWarning')) +
                button(t('market.exit'), 'pool-prepare', 'primary', !canSign() || flow.busy);
            footer = button(t('common.close'), 'market-close');
        } else if (flow.kind === 'market-review') {
            title = t('market.review');
            html =
                note(t('market.reviewWarning')) +
                pairs(reviewFacts()) +
                field('wallet-market-passphrase', t('market.passphrase'), '', {
                    type: 'password',
                    hint: t('market.passphraseHint'),
                });
            footer =
                W.slider(t('market.confirm'), !F.quick() || flow.busy || !canSign()) +
                `<div class="wallet-stack">${button(t('common.close'), 'market-close')}</div>`;
        } else if (flow.kind === 'market-result') {
            title = t('market.result');
            html =
                W.result('market', flow.outcome) +
                (flow.outcome === 'uncertain' ? button(t('market.check'), 'market-check', 'secondary', flow.busy) : '');
            footer = button(t('common.close'), 'market-close');
        }
        if (flow.busy && !flow.kind.includes('preparing'))
            html = '<div class="wallet-loading" role="status"></div>' + html;
        if (flow.error) html += note(t(flow.error), 'error');
        const target = ensureModal(title, full);
        target.body.innerHTML = html;
        if (flow.busy)
            target.body.querySelectorAll('input,select,button').forEach((node) => {
                node.disabled = true;
            });
        target.overlay.querySelector('.wallet-modal-footer')?.remove();
        if (footer)
            target.body.after(
                Object.assign(document.createElement('footer'), { className: 'wallet-modal-footer', innerHTML: footer })
            );
        target.body.querySelectorAll('input').forEach((input) => input.addEventListener('input', readFields));
        target.body.querySelector('#wallet-market-passphrase')?.addEventListener('input', (event) => {
            if (flow?.kind !== 'market-review') return;
            const slide = target.overlay.querySelector('[data-wallet-slide]');
            slide.disabled = (!F.quick() && !event.target.value) || flow.busy || !canSign();
            slide.parentElement.classList.toggle('is-disabled', slide.disabled);
        });
        if (flow.kind === 'claim-review' || flow.kind === 'market-review') W.bindSlide(target.overlay, submit);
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
                if (!/^\d{1,4}$/.test(flow.slippage) || Number(flow.slippage) > 1000) flow.slippage = '50';
                if (!flow.all && (!W.validAmount(flow.amount) || Number(flow.amount) > Number(flow.position.shares)))
                    flow.amount = String(Math.min(1, Number(flow.position.shares)));
            } else {
                if (!W.validAmount(flow.amount)) flow.amount = '1';
                if (!W.validAmount(flow.price)) flow.price = '1';
            }
        }
        let error = '';
        if (operation === 'exit') {
            if (!/^\d{1,4}$/.test(flow.slippage) || Number(flow.slippage) > 1000)
                error = 'market.error.slippage_out_of_range';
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
    function submit() {
        if (!flow || flow.busy || !canSign()) return;
        const phrase = modal.body.querySelector('#wallet-market-passphrase')?.value || '';
        const claim = flow.kind === 'claim-review';
        if (!F.quick() && !phrase) {
            flow.error = claim ? 'claimable.result.passphrase-required' : 'market.error.general';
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
        modal.body.querySelector('#wallet-market-passphrase').value = '';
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
})();
