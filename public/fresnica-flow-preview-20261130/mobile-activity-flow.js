/* Activity and operation-specific details. Search is confined to loaded fixtures. */
(() => {
    'use strict';
    const W = window.FresnicaWallet;
    if (!W || !['activity', 'transaction-details'].includes(document.body.dataset.walletPage)) return;
    const { F, S, t, esc, button, pairs, note } = W;
    const root = W.phone();
    const page = document.body.dataset.walletPage;
    W.migrateSwapActivity();
    if (['pending', 'reconcile-error'].includes(W.scenario()) && W.query.get('tx') === 'pending-swap')
        W.ensurePendingSwapExample();
    let checking = false;
    let checkError = false;
    const defaultFilters = () => ({
        type: 'all',
        direction: '',
        asset: '',
        minQuantity: '',
        maxQuantity: '',
        hideDust: true,
        showHidden: false,
        showFailed: false,
        hiddenAssets: [],
    });
    const saved = W.get('activity-view', {});
    const { comparison: savedComparison, quantity: savedQuantity, ...savedFilters } = saved.filters || {};
    let filters = { ...defaultFilters(), ...savedFilters };
    if (W.validAmount(savedQuantity)) {
        if (savedComparison === 'at-least' && !filters.minQuantity) filters.minQuantity = savedQuantity;
        if (savedComparison === 'at-most' && !filters.maxQuantity) filters.maxQuantity = savedQuantity;
    }
    let search = saved.search || '';
    let loaded = saved.loaded || 8;
    let filterSheet = null;
    let draft = null;
    let hiddenOpen = false;
    const dayAt = (days, hour, minute) => {
        const d = new Date();
        d.setDate(d.getDate() - days);
        d.setHours(hour, minute, 0, 0);
        if (d.getTime() > Date.now()) return new Date(Date.now() - 60000).toISOString();
        return d.toISOString();
    };
    const fixtures = () => {
        if (W.account()?.active === false) return [];
        const address = W.account()?.address || W.issuerA;
        return [
            {
                id: 'received-usdc',
                family: 'payments',
                type: 'payment',
                title: 'activity.entry.received',
                status: 'submitted',
                direction: 'incoming',
                amount: '250',
                code: 'USDC',
                source: W.issuerB,
                destination: address,
                time: dayAt(0, 10, 24),
            },
            {
                id: 'sent-xlm',
                family: 'payments',
                type: 'payment',
                title: 'activity.entry.sent',
                status: 'submitted',
                direction: 'outgoing',
                amount: '45',
                code: 'XLM',
                source: address,
                destination: W.issuerB,
                time: dayAt(0, 9, 12),
            },
            {
                id: 'swapped-xlm',
                family: 'swaps',
                type: 'path_payment_strict_send',
                title: 'activity.entry.swap',
                status: 'submitted',
                direction: 'incoming',
                amount: '22.5',
                code: 'USDC',
                source: address,
                destination: address,
                sent: '150 XLM',
                received: '22.5 USDC',
                time: dayAt(1, 17, 9),
            },
            {
                id: 'trust-usdc',
                family: 'trustlines',
                type: 'change_trust',
                title: 'activity.entry.trustlineChanged',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: 'USDC',
                source: address,
                destination: W.issuerA,
                limit: '10000',
                time: dayAt(1, 14, 10),
            },
            {
                id: 'offer-usdc',
                family: 'offers',
                type: 'manage_sell_offer',
                title: 'activity.entry.sellOfferChanged',
                status: 'submitted',
                direction: 'neutral',
                amount: '40',
                code: 'USDC',
                source: address,
                destination: address,
                offerId: '31742051',
                price: '6.6666667',
                buying: 'XLM',
                time: dayAt(1, 13, 8),
            },
            {
                id: 'pool-exit',
                family: 'pools',
                type: 'liquidity_pool_withdraw',
                title: 'activity.entry.poolWithdrawal',
                status: 'submitted',
                direction: 'incoming',
                amount: '25.4',
                code: 'USDC',
                source: address,
                destination: address,
                shares: '10',
                reserves: '180 XLM / 25.4 USDC',
                time: dayAt(1, 12, 6),
            },
            {
                id: 'account-create',
                family: 'accounts',
                type: 'create_account',
                title: 'activity.entry.fundedAccount',
                status: 'submitted',
                direction: 'outgoing',
                amount: '1.5',
                code: 'XLM',
                source: address,
                destination: W.issuerB,
                time: dayAt(2, 11, 5),
            },
            {
                id: 'contract-call',
                family: 'other',
                detailKind: 'contract',
                host: 'invoke',
                events: [
                    {
                        type: 'transfer',
                        amount: '25',
                        code: 'USDC',
                        direction: 'incoming',
                        from: W.issuerB,
                        to: address,
                    },
                ],
                type: 'invoke_host_function',
                title: 'activity.entry.contractInvoke',
                status: 'submitted',
                direction: 'incoming',
                amount: '25',
                code: 'USDC',
                source: W.issuerB,
                destination: address,
                contract: W.contractId,
                function: 'transfer',
                time: dayAt(2, 10, 1),
            },
            {
                id: 'failed-payment',
                family: 'payments',
                type: 'payment',
                title: 'activity.entry.failed',
                status: 'rejected',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: W.issuerB,
                time: dayAt(2, 9, 30),
            },
            {
                id: 'dust-xlm',
                family: 'payments',
                type: 'payment',
                title: 'activity.entry.received',
                status: 'submitted',
                direction: 'incoming',
                amount: '0.01',
                code: 'XLM',
                source: W.issuerB,
                destination: address,
                time: dayAt(3, 12, 0),
                dust: true,
            },
            {
                id: 'technical-record',
                family: 'other',
                detailKind: 'unsupported',
                reason: 'operation-shape',
                type: 'manage_data',
                title: 'activity.entry.operation',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                time: dayAt(3, 10, 0),
                technical: true,
            },
            {
                id: 'received-xlm',
                family: 'payments',
                type: 'payment',
                title: 'activity.entry.received',
                status: 'submitted',
                direction: 'incoming',
                amount: '900',
                code: 'XLM',
                source: W.issuerB,
                destination: address,
                time: dayAt(4, 16, 0),
            },
            {
                id: 'claim-created',
                family: 'other',
                detailKind: 'claimable-create',
                type: 'create_claimable_balance',
                title: 'activity.entry.claimableCreated',
                status: 'submitted',
                direction: 'outgoing',
                amount: '25',
                code: 'USDC',
                source: address,
                destination: W.issuerB,
                balanceId: '00000000' + 'b1'.repeat(32),
                condition: 'unconditional',
                time: dayAt(5, 15, 30),
            },
            {
                id: 'claim-received',
                family: 'other',
                detailKind: 'claimable-reference',
                type: 'claim_claimable_balance',
                title: 'activity.entry.claimableClaimed',
                status: 'submitted',
                direction: 'incoming',
                amount: '25',
                code: 'USDC',
                source: address,
                destination: address,
                balanceId: '00000000' + 'b1'.repeat(32),
                effects: true,
                time: dayAt(5, 14, 30),
            },
            {
                id: 'claim-unknown',
                family: 'other',
                detailKind: 'claimable-reference',
                type: 'claim_claimable_balance',
                title: 'activity.entry.claimableClaimed',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                balanceId: '00000000' + 'b5'.repeat(32),
                effects: false,
                time: dayAt(5, 13, 30),
            },
            {
                id: 'claim-clawback',
                family: 'other',
                detailKind: 'claimable-reference',
                type: 'clawback_claimable_balance',
                title: 'activity.entry.claimableClawedBack',
                status: 'submitted',
                direction: 'neutral',
                amount: '10',
                code: 'USDC',
                source: W.issuerA,
                destination: address,
                balanceId: '00000000' + 'b6'.repeat(32),
                effects: true,
                time: dayAt(5, 12, 30),
            },
            {
                id: 'clawback',
                family: 'other',
                detailKind: 'clawback',
                type: 'clawback',
                title: 'activity.entry.clawback',
                status: 'submitted',
                direction: 'outgoing',
                amount: '12',
                code: 'USDC',
                source: W.issuerA,
                destination: address,
                time: dayAt(5, 11, 30),
            },
            {
                id: 'trust-authorized',
                family: 'other',
                detailKind: 'trust-authorization',
                type: 'allow_trust',
                title: 'activity.trustControl.authorization.authorized',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: 'USDC',
                source: W.issuerA,
                destination: address,
                authorization: 'authorized',
                time: dayAt(6, 18, 20),
            },
            {
                id: 'trust-flags',
                family: 'other',
                detailKind: 'trust-flags',
                type: 'set_trust_line_flags',
                title: 'activity.trustControl.flags',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: 'USDC',
                source: W.issuerA,
                destination: address,
                setFlags: [1, 4],
                clearFlags: [2],
                time: dayAt(6, 17, 20),
            },
            {
                id: 'sponsorship-begin',
                family: 'other',
                detailKind: 'sponsorship',
                type: 'begin_sponsoring_future_reserves',
                title: 'activity.sponsorship.begin_sponsoring_future_reserves',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: W.issuerB,
                destination: address,
                time: dayAt(6, 16, 20),
            },
            {
                id: 'sponsorship-end',
                family: 'other',
                detailKind: 'sponsorship',
                type: 'end_sponsoring_future_reserves',
                title: 'activity.sponsorship.end_sponsoring_future_reserves',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: W.issuerB,
                destination: address,
                time: dayAt(6, 15, 20),
            },
            {
                id: 'account-options',
                family: 'other',
                detailKind: 'account-control',
                type: 'set_options',
                title: 'activity.control.set_options',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                parameters: {
                    home_domain: 'example.org',
                    master_key_weight: '1',
                    low_threshold: '1',
                    med_threshold: '2',
                    high_threshold: '2',
                    set_flags: '1',
                    clear_flags: '0',
                },
                time: dayAt(6, 14, 20),
            },
            {
                id: 'account-merge',
                family: 'other',
                detailKind: 'account-control',
                type: 'account_merge',
                title: 'activity.control.account_merge',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: W.issuerB,
                parameters: { account: address, into: W.issuerB },
                time: dayAt(6, 13, 20),
            },
            {
                id: 'sponsorship-revoked',
                family: 'other',
                detailKind: 'account-control',
                type: 'revoke_sponsorship',
                title: 'activity.control.revoke_sponsorship',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: W.issuerB,
                destination: address,
                parameters: { trustline_account_id: address, trustline_asset: `USDC:${W.issuerA}` },
                time: dayAt(6, 12, 20),
            },
            {
                id: 'historical-inflation',
                family: 'other',
                detailKind: 'account-control',
                type: 'inflation',
                title: 'activity.control.inflation',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                parameters: {},
                time: dayAt(6, 11, 20),
            },
            {
                id: 'data-change',
                family: 'other',
                detailKind: 'maintenance',
                type: 'manage_data',
                title: 'activity.maintenance.manage_data',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                dataName: 'profile',
                time: dayAt(7, 17, 20),
            },
            {
                id: 'extend-ttl',
                family: 'other',
                detailKind: 'maintenance',
                type: 'extend_footprint_ttl',
                title: 'activity.maintenance.extend_footprint_ttl',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                extendTo: '17280',
                time: dayAt(7, 16, 20),
            },
            {
                id: 'restore-entries',
                family: 'other',
                detailKind: 'maintenance',
                type: 'restore_footprint',
                title: 'activity.maintenance.restore_footprint',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                time: dayAt(7, 15, 20),
            },
            {
                id: 'sequence-bump',
                family: 'other',
                detailKind: 'maintenance',
                type: 'bump_sequence',
                title: 'activity.maintenance.bump_sequence',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                bumpTo: '249102570114921000',
                time: dayAt(7, 14, 20),
            },
            {
                id: 'contract-create',
                family: 'other',
                detailKind: 'contract',
                type: 'invoke_host_function',
                title: 'activity.entry.contractCreate',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                host: 'create',
                deployer: address,
                creationOrigin: 'asset',
                time: dayAt(8, 18, 20),
            },
            {
                id: 'contract-constructor',
                family: 'other',
                detailKind: 'contract',
                type: 'invoke_host_function',
                title: 'activity.entry.contractConstructor',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                host: 'create-v2',
                contract: W.contractId,
                events: [],
                time: dayAt(8, 17, 20),
            },
            {
                id: 'contract-upload',
                family: 'other',
                detailKind: 'contract',
                type: 'invoke_host_function',
                title: 'activity.entry.contractUpload',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                host: 'upload',
                time: dayAt(8, 16, 20),
            },
            {
                id: 'contract-events-unavailable',
                family: 'other',
                detailKind: 'contract',
                type: 'invoke_host_function',
                title: 'activity.entry.contractInvoke',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                host: 'invoke',
                contract: W.contractId,
                function: 'balance',
                time: dayAt(8, 15, 20),
            },
            {
                id: 'unsupported-shape',
                family: 'other',
                detailKind: 'unsupported',
                type: 'invoke_host_function',
                title: 'activity.entry.operation',
                status: 'submitted',
                direction: 'neutral',
                amount: '',
                code: '',
                source: address,
                destination: address,
                reason: 'operation-shape',
                time: dayAt(8, 14, 20),
            },
        ].map((record, index) => ({
            hash: W.recordHash,
            operationId: String(249102570114920449n + BigInt(index)),
            issuer: W.baseAssets.find((item) => item.code === record.code)?.issuer,
            sentIssuer: W.baseAssets.find((item) => item.code === record.sent?.split(' ')[1])?.issuer,
            ...record,
        }));
    };
    const records = () =>
        [...W.get('activity', []), ...fixtures()].sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
    const recordTitle = (record) =>
        t(
            record.title ||
                (record.family === 'swaps'
                    ? 'activity.entry.swap'
                    : record.direction === 'incoming'
                      ? 'activity.entry.received'
                      : 'activity.entry.sent'),
            { operationType: record.type || 'payment' }
        );
    const saveView = () => W.set('activity-view', { filters, search, loaded });
    const quantityLegs = (record) => {
        if (record.status !== 'submitted') return [];
        if (record.family === 'swaps') {
            const sent = (record.sent || `${record.sentAmount || '100'} ${record.sentCode || 'XLM'}`).split(' ');
            return [
                { amount: sent[0], code: sent[1], direction: 'outgoing' },
                { amount: record.amount, code: record.code, direction: 'incoming' },
            ];
        }
        if (record.family === 'pools')
            return String(record.reserves || '')
                .split(' / ')
                .map((part) => {
                    const [amount, code] = part.split(' ');
                    return {
                        amount,
                        code,
                        direction: record.type === 'liquidity_pool_deposit' ? 'outgoing' : 'incoming',
                    };
                });
        if (record.detailKind === 'contract')
            return (record.events || []).filter((event) => event.direction !== 'neutral');
        if (
            ['payments', 'accounts'].includes(record.family) ||
            ['clawback', 'claimable-create'].includes(record.detailKind) ||
            (record.detailKind === 'claimable-reference' && record.effects)
        )
            return [{ amount: record.amount, code: record.code, direction: record.direction }];
        return [];
    };
    const hasAsset = (record, code) =>
        [
            record.code,
            record.buying,
            ...(record.family === 'swaps' ? [record.sentCode || (record.sent || '100 XLM').split(' ')[1]] : []),
            ...quantityLegs(record).map((item) => item.code),
        ].includes(code);
    const amountUnits = (value) => {
        const [whole, fraction = ''] = String(value).split('.');
        return BigInt(whole) * 10000000n + BigInt(fraction.padEnd(7, '0'));
    };
    const displayed = () => {
        let list = records().slice(0, loaded);
        if (W.scenario() === 'empty') list = [];
        const min = W.validAmount(filters.minQuantity) ? amountUnits(filters.minQuantity) : null;
        const max = W.validAmount(filters.maxQuantity) ? amountUnits(filters.maxQuantity) : null;
        return list.filter((record) => {
            if (filters.hideDust && record.dust) return false;
            if (record.status === 'rejected' && !filters.showFailed && filters.type !== 'failed') return false;
            if (!filters.showHidden && (record.technical || filters.hiddenAssets.includes(record.code))) return false;
            if (filters.type === 'failed' && record.status !== 'rejected') return false;
            if (!['all', 'failed'].includes(filters.type)) {
                const families =
                    filters.type === 'payments'
                        ? ['payments', 'swaps']
                        : filters.type === 'other'
                          ? ['other', 'offers', 'pools']
                          : [filters.type];
                if (!families.includes(record.family)) return false;
            }
            if (filters.direction || min !== null || max !== null) {
                if (
                    !quantityLegs(record).some(
                        (leg) =>
                            (!filters.direction || leg.direction === filters.direction) &&
                            (!filters.asset || leg.code === filters.asset) &&
                            W.validAmount(leg.amount) &&
                            (min === null || amountUnits(leg.amount) >= min) &&
                            (max === null || amountUnits(leg.amount) <= max)
                    )
                )
                    return false;
            } else if (filters.asset && !hasAsset(record, filters.asset)) return false;
            const query = search.trim().toLocaleLowerCase();
            return (
                !query ||
                [
                    recordTitle(record),
                    record.code,
                    record.amount,
                    record.type,
                    record.family,
                    record.source,
                    record.destination,
                    record.hash,
                    record.memo || '',
                    record.id,
                    ...Object.values(record.parameters || {}),
                    ...S.contacts()
                        .filter((item) => [record.source, record.destination].includes(item.address))
                        .map((item) => item.name),
                ]
                    .join(' ')
                    .toLocaleLowerCase()
                    .includes(query)
            );
        });
    };
    const dateLabel = (iso) => {
        const date = new Date(iso);
        const today = new Date();
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (date.toDateString() === today.toDateString()) return t('activity.date.today');
        if (date.toDateString() === yesterday.toDateString()) return t('activity.date.yesterday');
        return date.toLocaleDateString(F.locale() === 'en' ? 'en-US' : 'zh-CN', { month: 'short', day: 'numeric' });
    };
    const activeChips = () => {
        const list = [];
        if (filters.hideDust) list.push(['hideDust', t('activity.filters.dustActive')]);
        if (filters.type !== 'all') list.push(['type', t(`activity.filter.${filters.type}`)]);
        if (filters.showHidden) list.push(['showHidden', t('activity.visibility.showMarked')]);
        if (filters.showFailed) list.push(['showFailed', t('activity.filters.showFailed')]);
        if (filters.direction) list.push(['direction', t(`activity.filters.${filters.direction}`)]);
        if (filters.asset) list.push(['asset', filters.asset]);
        if (filters.minQuantity) list.push(['minQuantity', `≥ ${filters.minQuantity}`]);
        if (filters.maxQuantity) list.push(['maxQuantity', `≤ ${filters.maxQuantity}`]);
        if (filters.hiddenAssets.length)
            list.push(['hiddenAssets', t('activity.filters.hiddenCount', { count: filters.hiddenAssets.length })]);
        return list
            .map(
                ([key, label]) =>
                    `<button type="button" class="wallet-chip" data-wallet-action="clear-chip" data-filter="${key}" aria-label="${esc(key === 'hiddenAssets' ? t('activity.filters.editHidden') : t('activity.filters.remove', { filter: label }))}">${esc(label)}${W.icon(key === 'hiddenAssets' ? 'chevron' : 'close')}</button>`
            )
            .join('');
    };
    function activityRow(record) {
        const swap = record.family === 'swaps';
        const [sentAmount, sentCode] = String(record.sent || '').split(' ');
        const sent = record.sentAmount || sentAmount;
        const sentAsset = record.sentCode || sentCode;
        const asset = swap ? '' : record.code || record.type;
        const timeOptions = { hour: '2-digit', minute: '2-digit' };
        const time = new Date(record.time).toLocaleTimeString(F.locale(), timeOptions);
        let status = 'uncertain';
        if (record.status === 'submitted') status = 'submitted';
        else if (record.status === 'rejected') status = 'rejected';
        const labels = {
            submitted: W.tx('Success', '成功', '成功'),
            rejected: W.tx('Failed', '失败', '失敗'),
            uncertain: W.tx('Processing', '处理中', '處理中'),
        };
        const amount = (value, sign, code = '') => {
            if (value === '' || value === undefined || value === null) return '—';
            const positive = sign === '+' && status === 'submitted';
            const suffix = code ? ` <small class="wallet-activity-unit">${esc(code)}</small>` : '';
            return `<span class="wallet-activity-amount${positive ? ' is-positive' : ''}">${sign}${esc(W.amount(value))}${suffix}</span>`;
        };
        const sign = record.direction === 'incoming' ? '+' : record.direction === 'outgoing' ? '−' : '';
        const amounts = swap
            ? `<span class="wallet-activity-swap-amounts">${amount(sent, '−', sentAsset)}<span class="wallet-activity-swap-divider" aria-hidden="true">/</span>${amount(record.amount, '+', record.code)}</span>`
            : amount(record.amount, sign);
        let icon = 'wallet';
        if (swap) icon = 'swap';
        else if (record.direction === 'incoming') icon = 'receive';
        else if (record.direction === 'outgoing') icon = 'send';
        return `<button type="button" class="wallet-activity-row${swap ? ' is-swap' : ''}" data-wallet-action="operation" data-tx="${esc(record.id)}"><span class="wallet-activity-icon">${W.icon(icon)}</span><span class="wallet-activity-copy"><strong>${esc(recordTitle(record))}</strong><small>${asset ? `${esc(asset)} · ` : ''}${esc(time)}</small></span><span class="wallet-activity-value">${amounts}<small class="wallet-activity-status" data-status="${status}">${esc(labels[status])}</small></span></button>`;
    }
    const renderRows = () => {
        const box = root.querySelector('[data-wallet-activity-records]');
        if (!box) return;
        const list = displayed();
        root.querySelector('[data-wallet-active-filters]').innerHTML = activeChips();
        const clear = root.querySelector('[data-wallet-action="clear-search"]');
        if (clear) clear.hidden = !search;
        if (!list.length) {
            const empty = W.scenario() === 'empty';
            box.innerHTML = `<div class="wallet-empty"><h2>${esc(t(empty ? 'activity.state.emptyTitle' : 'activity.state.noMatchTitle'))}</h2>${note(t(empty ? 'activity.state.emptyMessage' : 'activity.state.noMatchMessage'))}</div>${!empty && loaded < records().length ? `<div class="wallet-stack">${button(t('activity.loadOlder'), 'load-older', 'quiet')}</div>` : ''}`;
            return;
        }
        const groups = new Map();
        for (const record of list) {
            const key = dateLabel(record.time);
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(record);
        }
        box.innerHTML =
            [...groups]
                .map(
                    ([date, items]) =>
                        `<h2 class="wallet-activity-date">${esc(date)}</h2><div class="wallet-activity-list">${items.map(activityRow).join('')}</div>`
                )
                .join('') +
            (loaded < records().length
                ? `<div class="wallet-stack">${button(t('activity.loadOlder'), 'load-older', 'quiet')}</div>`
                : '') +
            (W.scenario() === 'load-more-error'
                ? `<p class="wallet-note wallet-note-error wallet-activity-load-more-error" role="alert">${esc(t('activity.loadMoreError'))}</p>`
                : '');
    };
    function renderActivity() {
        if (page !== 'activity') return;
        const caps = W.capabilities();
        const state = W.scenario();
        let content = '';
        if (!W.account())
            content += `<div class="wallet-empty"><h2>${esc(t('nav.emptyNetworkTitle'))}</h2>${note(t('nav.emptyNetworkMessage'))}${button(t('settings.accounts'), 'accounts')}</div>`;
        else if (!caps.classic)
            content += `<div class="wallet-empty"><h2>${esc(t('activity.state.unsupportedTitle'))}</h2>${note(t('activity.state.unsupportedMessage'))}</div>`;
        else if (!caps.active)
            content += `<div class="wallet-empty"><h2>${esc(t('activity.state.inactiveTitle'))}</h2>${note(t('activity.state.inactiveMessage'))}</div>`;
        else if (state === 'loading')
            content += `<div class="wallet-loading" role="status" aria-label="${esc(t('activity.state.loadingTitle'))}"></div>${note(t('activity.state.loadingMessage'))}`;
        else if (['error', 'offline-empty'].includes(state))
            content += `<div class="wallet-empty"><h2>${esc(t(`activity.state.${state === 'error' ? 'error' : 'offlineEmpty'}Title`))}</h2>${note(t(`activity.state.${state === 'error' ? 'error' : 'offlineEmpty'}Message`))}${button(t('activity.retry'), 'refresh')}</div>`;
        else {
            if (!caps.fresh)
                content +=
                    note(
                        t(state === 'stale' ? 'activity.cache.staleMessage' : 'activity.cache.refreshFailed'),
                        'warning'
                    ) + button(t('activity.refresh'), 'refresh', 'quiet');
            content += `<div class="wallet-search wallet-activity-search">${W.icon('search')}<input id="wallet-activity-search" value="${esc(search)}" placeholder="${esc(t('activity.searchPlaceholder'))}" aria-label="${esc(t('activity.searchLabel'))}" aria-description="${esc(t('activity.searchHint'))}"/><button type="button" class="wallet-icon-button" data-wallet-action="clear-search" aria-label="${esc(t('assets.picker.clear'))}">${W.icon('close')}</button></div><div class="wallet-chips" data-wallet-active-filters></div><div data-wallet-activity-records></div>`;
        }
        const scrollTop = root.querySelector('.wallet-page-scroll')?.scrollTop || 0;
        W.renderPage(t('activity.title'), content, '', {
            right: `<button type="button" class="wallet-icon-button" data-wallet-action="filters" aria-label="${esc(t('activity.filters.title'))}">${W.icon('filter')}</button>`,
        });
        const back = root.querySelector('.wallet-page-header>[data-wallet-action="home"]');
        if (back) {
            const spacer = document.createElement('span');
            spacer.className = 'wallet-header-spacer';
            back.replaceWith(spacer);
        }
        root.querySelector('.wallet-page-scroll').scrollTop = scrollTop;
        root.querySelector('#wallet-activity-search')?.addEventListener('input', (event) => {
            search = event.target.value;
            if (search.trim()) filters = { ...defaultFilters(), hideDust: filters.hideDust };
            renderRows();
        });
        renderRows();
    }
    const filterTypes = ['all', 'payments', 'trustlines', 'swaps', 'offers', 'pools', 'accounts', 'other', 'failed'];
    const filterSelect = (name, label, value) =>
        `<div class="wallet-field"><label>${esc(label)}</label><button type="button" class="wallet-asset-selector" data-filter-select="${name}" aria-haspopup="dialog"><span>${esc(value)}</span>${W.icon('down')}</button></div>`;
    const amountPlaceholder = (key, focused = false) => {
        if (focused) return t('activity.filters.enterQuantity');
        return t(key === 'minQuantity' ? 'activity.filters.at-leastLabel' : 'activity.filters.at-mostLabel');
    };
    const renderAmountFilter = () =>
        `<div class="wallet-field"><label for="wallet-activity-filter-minQuantity">${esc(t('activity.filters.amount'))}</label><div class="wallet-activity-amount-range">${['minQuantity', 'maxQuantity'].map((key) => `<div class="wallet-activity-amount-control"><span class="wallet-activity-amount-symbol" aria-hidden="true">${key === 'minQuantity' ? '≥' : '≤'}</span><input id="wallet-activity-filter-${key}" data-filter-quantity="${key}" type="text" inputmode="decimal" autocomplete="off" value="${esc(draft[key])}" aria-label="${esc(t(key === 'minQuantity' ? 'activity.filters.at-least' : 'activity.filters.at-most'))}" placeholder="${esc(amountPlaceholder(key))}"/></div>`).join('')}</div></div>`;
    const renderFilters = () => {
        filterSheet.overlay.querySelector('h2').textContent = t('activity.filters.title');
        filterSheet.overlay.querySelector('[data-activity-filter-back]').hidden = true;
        const assets = [
            ...new Set(
                records()
                    .slice(0, loaded)
                    .map((item) => item.code)
                    .filter(Boolean)
            ),
        ];
        filterSheet.body.innerHTML =
            filterSelect('type', t('activity.filters.type'), t(`activity.filter.${draft.type}`)) +
            `<h3 class="wallet-section-title">${esc(t('activity.filters.direction'))}</h3><div class="wallet-chips">${['incoming', 'outgoing'].map((value) => `<button type="button" class="wallet-chip" data-filter-direction="${value}" aria-pressed="${draft.direction === value}">${esc(t(`activity.filters.${value}`))}</button>`).join('')}</div>` +
            filterSelect('asset', t('activity.filters.asset'), draft.asset || t('activity.filters.allAssets')) +
            renderAmountFilter() +
            [
                ['hideDust', 'activity.filters.hideDust'],
                ['showHidden', 'activity.visibility.showMarked'],
                ['showFailed', 'activity.filters.showFailed'],
            ]
                .map(
                    ([key, label]) =>
                        `<label class="wallet-toggle"><span>${esc(t(label))}</span><input type="checkbox" role="switch" class="wallet-activity-switch" data-filter-toggle="${key}"${draft[key] ? ' checked' : ''}/></label>` +
                        (key === 'hideDust' ? note(t('activity.filters.dustHint')) : '')
                )
                .join('') +
            button(
                t(hiddenOpen ? 'activity.visibility.closeAssetControls' : 'activity.visibility.manageAssets'),
                'manage-hidden',
                'quiet'
            ) +
            (hiddenOpen
                ? note(t('activity.visibility.manualOnly')) +
                  (assets
                      .filter((code) => code !== 'XLM')
                      .map(
                          (code) =>
                              `<label class="wallet-toggle"><span>${esc(code)}</span><input type="checkbox" role="switch" class="wallet-activity-switch" data-filter-hidden="${esc(code)}"${draft.hiddenAssets.includes(code) ? ' checked' : ''}/></label>`
                      )
                      .join('') || note(t('activity.filters.noAssets')))
                : '') +
            `<div class="wallet-stack">${button(t('activity.filters.apply'), 'apply-filters', 'primary')}</div>`;
    };
    const assetFilterChoices = () => {
        const issuers = new Map();
        for (const record of records().slice(0, loaded)) {
            if (!record.code) continue;
            const { issuer } = recordAsset(record);
            const address = record.code !== 'XLM' && issuer && W.validAddress(issuer) ? issuer : '';
            // The filter still matches by code. Only show an issuer when its identity is unambiguous.
            if (!issuers.has(record.code)) issuers.set(record.code, address);
            else if (issuers.get(record.code) !== address) issuers.set(record.code, '');
        }
        return [['', t('activity.filters.allAssets')], ...[...issuers].map(([code, issuer]) => [code, code, issuer])];
    };
    const chooseFilter = (name) => {
        const label = t(`activity.filters.${name}`);
        filterSheet.overlay.querySelector('h2').textContent = label;
        filterSheet.overlay.querySelector('[data-activity-filter-back]').hidden = false;
        const options =
            name === 'type' ? filterTypes.map((key) => [key, t(`activity.filter.${key}`)]) : assetFilterChoices();
        filterSheet.body.innerHTML =
            (name === 'asset'
                ? `<div class="wallet-search">${W.icon('search')}<input data-filter-search aria-label="${esc(t('assets.picker.search'))}" placeholder="${esc(t('assets.picker.search'))}"/></div>`
                : '') + '<div data-filter-choices></div>';
        const render = () => {
            const query = filterSheet.body.querySelector('[data-filter-search]')?.value.toLowerCase() || '';
            const choices = options.filter(([, text]) => text.toLowerCase().includes(query));
            filterSheet.body.querySelector('[data-filter-choices]').innerHTML =
                choices
                    .map(([value, text, issuer]) => {
                        const content = issuer
                            ? `<span class="wallet-activity-filter-asset"><strong>${esc(text)}</strong><small title="${esc(issuer)}">${esc(shortDetailAddress(issuer))}</small></span>`
                            : `<strong>${esc(text)}</strong>`;
                        const label = issuer
                            ? ` aria-label="${esc(t('request.assetChoiceIssued', { code: text, issuer }))}"`
                            : '';
                        return `<button type="button" class="wallet-list-option" data-filter-choice="${esc(value)}" data-filter-name="${name}"${label}>${content}${draft[name] === value ? W.icon('check') : ''}</button>`;
                    })
                    .join('') || note(t('assets.picker.empty'));
        };
        filterSheet.body.querySelector('[data-filter-search]')?.addEventListener('input', render);
        render();
    };
    const openFilters = () => {
        draft = { ...filters, hiddenAssets: [...filters.hiddenAssets] };
        hiddenOpen = false;
        filterSheet = W.sheet({
            title: t('activity.filters.title'),
            id: 'filters',
            reviewSurface: 'W44',
            large: true,
            content: '',
            onClose: () => {
                draft = null;
                filterSheet = null;
            },
        });
        const modal = filterSheet;
        const header = modal.overlay.querySelector('.wallet-sheet-header');
        header.classList.add('wallet-activity-filter-header');
        header.insertAdjacentHTML(
            'afterbegin',
            `<button type="button" class="wallet-icon-button" data-activity-filter-back hidden aria-label="${esc(t('common.back'))}">${W.icon('back')}</button>`
        );
        header.querySelector('[data-activity-filter-back]').addEventListener('click', renderFilters);
        modal.body.addEventListener('click', (event) => {
            const select = event.target.closest('[data-filter-select]');
            if (select) return chooseFilter(select.dataset.filterSelect);
            const choice = event.target.closest('[data-filter-choice]');
            if (choice) {
                draft[choice.dataset.filterName] = choice.dataset.filterChoice;
                return renderFilters();
            }
            const direction = event.target.closest('[data-filter-direction]');
            if (direction) {
                const next = direction.dataset.filterDirection;
                draft.direction = draft.direction === next ? '' : next;
                return renderFilters();
            }
        });
        modal.body.addEventListener('focusin', (event) => {
            if (event.target.matches('[data-filter-quantity]'))
                event.target.placeholder = amountPlaceholder(event.target.dataset.filterQuantity, true);
        });
        modal.body.addEventListener('focusout', (event) => {
            if (event.target.matches('[data-filter-quantity]'))
                event.target.placeholder = amountPlaceholder(event.target.dataset.filterQuantity);
        });
        modal.body.addEventListener('input', (event) => {
            if (!event.target.matches('[data-filter-quantity]')) return;
            draft[event.target.dataset.filterQuantity] = event.target.value.trim();
            modal.body.querySelectorAll('[data-filter-quantity]').forEach((input) => {
                input.setCustomValidity('');
                input.removeAttribute('aria-invalid');
            });
        });
        modal.body.addEventListener('change', (event) => {
            const target = event.target;
            if (target.dataset.filterToggle) draft[target.dataset.filterToggle] = target.checked;
            if (target.dataset.filterHidden)
                draft.hiddenAssets = target.checked
                    ? [...draft.hiddenAssets, target.dataset.filterHidden]
                    : draft.hiddenAssets.filter((value) => value !== target.dataset.filterHidden);
        });
        W.bindActions(modal.body, {
            'manage-hidden': () => {
                hiddenOpen = !hiddenOpen;
                renderFilters();
            },
            'apply-filters': () => {
                const invalid = ['minQuantity', 'maxQuantity'].find((key) => draft[key] && !W.validAmount(draft[key]));
                const reversed =
                    !invalid &&
                    draft.minQuantity &&
                    draft.maxQuantity &&
                    amountUnits(draft.minQuantity) > amountUnits(draft.maxQuantity);
                if (invalid || reversed) {
                    const quantity = modal.body.querySelector(`[data-filter-quantity="${invalid || 'maxQuantity'}"]`);
                    const message = invalid ? 'send.step.amountInvalid' : 'activity.filters.amountRangeInvalid';
                    quantity.setCustomValidity(t(message));
                    quantity.setAttribute('aria-invalid', 'true');
                    quantity.reportValidity();
                    return;
                }
                filters = { ...draft, hiddenAssets: [...draft.hiddenAssets] };
                search = '';
                modal.close('applied');
                saveView();
                renderActivity();
            },
        });
        renderFilters();
    };
    const shortDetailAddress = (issuer) => (issuer.length > 20 ? `${issuer.slice(0, 6)}…${issuer.slice(-6)}` : issuer);
    const detailAddressPattern = /\b(?:[GC][A-Z2-7]{55}|M[A-Z2-7]{68})\b/g;
    const detailAddressText = (value, display = shortDetailAddress(value)) =>
        `<span class="wallet-detail-address" title="${esc(value)}">${esc(display)}</span>`;
    const detailAddressPair = (label, address) =>
        address ? [label, detailAddressText(address), { address: true, html: true }] : [label, address];
    const detailParameterPair = (label, value) => {
        const text = String(value ?? '—');
        const display = text.replace(detailAddressPattern, shortDetailAddress);
        return display === text
            ? [label, value, { address: text.length > 40 }]
            : [label, detailAddressText(text, display), { address: true, html: true }];
    };
    const issuerText = (issuer) =>
        `<span class="wallet-detail-issuer" title="${esc(issuer)}">${esc(shortDetailAddress(issuer))}</span>`;
    const issuerPair = (key, issuer) => [
        t(key),
        issuer
            ? issuerText(issuer)
            : issuer === ''
              ? W.issuerDisplay({ code: 'XLM', issuer: '' })
              : W.tx('Not recorded', '未记录', '未記錄'),
        { html: !!issuer },
    ];
    const recordAsset = (record, sent = false) => {
        const code = sent ? record.sentCode || record.sent?.split(' ')[1] : record.code;
        const identity = sent ? record.sentIssuer : record.issuer;
        return { code, issuer: identity };
    };
    const detailAmountInRows = (record) => {
        if (record.family === 'offers') return true;
        if (record.family === 'pools')
            return String(record.reserves || '')
                .split(' / ')
                .includes(`${record.amount} ${record.code}`);
        if (record.detailKind !== 'contract' || !['invoke', 'create-v2'].includes(record.host || 'invoke'))
            return false;
        const asset = recordAsset(record);
        return record.events?.some(
            (event) =>
                event.code === record.code &&
                event.direction === record.direction &&
                String(event.amount) === String(record.amount) &&
                W.asset(event.code)?.issuer === asset.issuer
        );
    };
    const issuerInParticipants = (record, issuer) => {
        if (!issuer) return false;
        return participantLabels(record).some(
            (label, index) =>
                ['activity.detail.issuer', 'activity.detail.participant.issuer'].includes(label) &&
                (index === 0 ? record.source : record.destination) === issuer
        );
    };
    const mergedSourceInParticipants = (record) =>
        record.type === 'account_merge' && record.source && record.parameters?.account === record.source;
    const heroAmount = (record) => {
        if (record.amount === '') return '';
        const asset = recordAsset(record);
        const icon = W.assetArtwork(asset) || esc((record.code || '').slice(0, 2));
        const direction = record.direction;
        const tone = direction === 'incoming' ? ' is-positive' : direction === 'outgoing' ? ' is-negative' : '';
        const sign = direction === 'incoming' ? '+' : direction === 'outgoing' ? '−' : '';
        const issuer = W.issuerDisplay(asset);
        const identity = issuer && !issuerInParticipants(record, asset.issuer) ? issuerText(issuer) : '';
        return `<span class="wallet-detail-asset-icon wallet-claim-asset-icon" aria-hidden="true">${icon}</span><div class="wallet-amount${tone}">${sign}${W.amount(record.amount)} <small>${esc(record.code)}</small></div>${identity}`;
    };
    const compactTransferPairs = (record) => {
        const labels = participantLabels(record);
        if (labels[0] !== 'activity.detail.participant.sender') return [];
        return [
            [labels[0], record.source, 'participant-source'],
            [labels[1], record.destination, 'participant-destination'],
        ]
            .filter(([, address]) => address)
            .map(([key, address, action]) => [
                t(key),
                `<button type="button" class="wallet-detail-party" data-wallet-action="${action}" title="${esc(address)}" aria-label="${esc(t(key) + ': ' + address)}"><span>${esc(shortDetailAddress(address))}</span>${W.icon('chevron')}</button>`,
                { html: true },
            ]);
    };
    const swapDetailGroups = (record) => {
        const notRecorded = W.tx('Not recorded', '未记录', '未記錄');
        const sent =
            record.sent ||
            (record.sentAmount != null && record.sentCode ? `${record.sentAmount} ${record.sentCode}` : '');
        const received =
            record.received ||
            (record.amount !== '' && record.amount != null && record.code ? `${record.amount} ${record.code}` : '');
        const legs = [
            ['sent', t('activity.detail.actualSent'), sent, recordAsset(record, true)],
            ['received', W.tx('Received', '收款', '收款'), received, recordAsset(record)],
        ];
        const groups = legs
            .map(([side, title, amount, asset]) => {
                const icon = W.assetArtwork(asset);
                const signed = amount
                    ? `${side === 'sent' ? '−' : '+'}${amount.replace(/^[+−-]\s*/, '')}`
                    : notRecorded;
                const issuer = asset.issuer
                    ? issuerText(asset.issuer)
                    : esc(asset.issuer === '' ? W.issuerDisplay({ code: 'XLM', issuer: '' }) : notRecorded);
                return `<section class="wallet-detail-swap-leg" aria-label="${esc(title)}"><strong class="wallet-detail-swap-amount${icon ? ' has-icon' : ''}">${icon ? `<span class="wallet-detail-swap-leg-icon" aria-hidden="true">${icon}</span>` : ''}<span class="wallet-detail-swap-value">${esc(signed)}</span></strong><div class="wallet-detail-swap-issuer">${issuer}</div></section>`;
            })
            .join(`<div class="wallet-detail-swap-divider" aria-hidden="true">${W.icon('swap')}</div>`);
        return `<div class="wallet-detail-swap-summary">${groups}</div>`;
    };
    const specializedPairs = (record, showHeroAmount, title) => {
        const participants = record.family === 'swaps' ? [] : compactTransferPairs(record);
        if (record.status === 'rejected') return participants.length ? pairs(participants) : '';
        const asset = recordAsset(record);
        const items = [];
        let explanation = '';
        if (record.family === 'accounts' && !record.detailKind && !showHeroAmount && record.amount !== '')
            items.push([t('activity.detail.startingBalance'), `${record.amount} ${record.code}`]);
        if (record.family === 'trustlines') items.push([t('activity.detail.limit'), record.limit || '10000']);
        if (record.family === 'offers') {
            items.push(
                [t('activity.detail.offerId'), record.offerId],
                [t('activity.detail.orderQuantity'), `${record.amount} ${record.code}`],
                issuerPair('activity.detail.sellingIssuer', asset?.issuer),
                [t('activity.detail.buyingAsset'), record.buying],
                issuerPair('activity.detail.buyingIssuer', W.asset(record.buying)?.issuer),
                [t('activity.detail.orderPrice'), record.price]
            );
            explanation += note(t('activity.detail.offerExplanation'));
        }
        if (record.family === 'pools')
            items.push(
                [
                    t('activity.detail.poolId'),
                    '54a8be7701dd68e95cb7c7f007c0f4d96c7ad942611eb2c9c9be8ea3a9f24524',
                    { address: true },
                ],
                [
                    t(
                        record.type === 'liquidity_pool_deposit'
                            ? 'activity.detail.sharesReceived'
                            : 'activity.detail.sharesRedeemed'
                    ),
                    record.shares,
                ],
                [
                    t(
                        record.type === 'liquidity_pool_deposit'
                            ? 'activity.detail.reserveDeposited'
                            : 'activity.detail.reserveReceived'
                    ),
                    record.reserves,
                ]
            );
        if (record.detailKind === 'claimable-create') {
            items.push([t('activity.detail.condition'), t('activity.predicate.unconditional')]);
            explanation += note(t('activity.detail.claimableExplanation'));
        }
        if (record.detailKind === 'clawback') explanation += note(t('activity.detail.clawbackWarning'));
        if (record.detailKind === 'claimable-reference') {
            items.push([t('activity.detail.balanceId'), record.balanceId, { address: true }]);
            if (record.effects && record.amount !== '') {
                if (!showHeroAmount)
                    items.push([
                        t(
                            record.type === 'claim_claimable_balance'
                                ? 'activity.detail.claimedQuantity'
                                : 'activity.detail.removedQuantity'
                        ),
                        `${record.amount} ${record.code}`,
                    ]);
                explanation += note(t('activity.detail.effectsEvidence'));
            } else explanation += note(t('activity.detail.amountUnavailableExplanation'));
            if (record.type === 'clawback_claimable_balance') explanation += note(t('activity.detail.clawbackWarning'));
        }
        if (record.detailKind === 'trust-authorization') {
            const authorization = t(`activity.trustControl.authorization.${record.authorization}`);
            if (authorization !== title) items.push([t('activity.trustControl.authorization'), authorization]);
            explanation += note(t('activity.trustControl.explanation'));
        }
        if (record.detailKind === 'trust-flags') {
            items.push(
                [
                    t('activity.trustControl.setFlags'),
                    record.setFlags.map((flag) => t(`activity.trustControl.flag.${flag}`)).join(' / ') ||
                        t('activity.trustControl.none'),
                ],
                [
                    t('activity.trustControl.clearFlags'),
                    record.clearFlags.map((flag) => t(`activity.trustControl.flag.${flag}`)).join(' / ') ||
                        t('activity.trustControl.none'),
                ]
            );
            explanation += note(t('activity.trustControl.explanation'));
        }
        if (record.detailKind === 'sponsorship') explanation += note(t('activity.sponsorship.explanation'));
        if (record.detailKind === 'account-control') {
            items.push(
                ...Object.entries(record.parameters || {})
                    .filter(([key]) => key !== 'account' || !mergedSourceInParticipants(record))
                    .map(([key, value]) => detailParameterPair(t(`activity.control.field.${key}`), value))
            );
            explanation += note(t(`activity.control.explanation.${record.type}`));
        }
        if (record.detailKind === 'maintenance') {
            for (const key of ['dataName', 'extendTo', 'bumpTo'])
                if (record[key] !== undefined) items.push([t(`activity.maintenance.${key}`), record[key]]);
            explanation += note(t(`activity.maintenance.explanation.${record.type}`));
        }
        if (record.code && record.detailKind !== 'contract' && !['swaps', 'offers'].includes(record.family)) {
            if (!showHeroAmount && !detailAmountInRows(record)) items.push([t('activity.detail.asset'), record.code]);
            if (!(showHeroAmount && W.issuerDisplay(asset)) && !issuerInParticipants(record, asset?.issuer))
                items.push(issuerPair('activity.detail.issuer', asset?.issuer));
        }
        if (record.detailKind === 'contract' || record.contract) {
            const host = record.host || 'invoke';
            const hostLabel = t(
                `activity.entry.contract${host === 'invoke' ? 'Invoke' : host === 'create' ? 'Create' : host === 'create-v2' ? 'Constructor' : 'Upload'}`
            );
            if (hostLabel !== title) items.push([t('activity.contract.host'), hostLabel]);
            if (record.deployer) items.push(detailAddressPair(t('activity.contract.deployer'), record.deployer));
            if (record.contract) items.push(detailAddressPair(t('activity.contract.identity'), record.contract));
            if (record.function) items.push([t('activity.contract.function'), record.function]);
            explanation += note(t('activity.contract.limitation'));
            if (record.creationOrigin) explanation += note(t('activity.contract.createdIdUnavailable'));
            if (!['invoke', 'create-v2'].includes(host)) explanation += note(t('activity.contract.noSummary'));
            else if (record.events === undefined) explanation += note(t('activity.contract.unavailable'));
            else if (!record.events.length) explanation += note(t('activity.contract.empty'));
            else
                for (const event of record.events) {
                    items.push(
                        [t('activity.contract.eventType'), t(`activity.contract.event.${event.type}`)],
                        [
                            t('activity.contract.quantity'),
                            `${event.direction === 'incoming' ? '+' : event.direction === 'outgoing' ? '−' : ''}${event.amount} ${event.code}`,
                        ]
                    );
                    const token = W.asset(event.code);
                    if (W.issuerDisplay(token)) items.push(issuerPair('activity.detail.issuer', token.issuer));
                    if (event.from) items.push(detailAddressPair(t('activity.contract.from'), event.from));
                    if (event.to) items.push(detailAddressPair(t('activity.contract.to'), event.to));
                    if (event.routingId) items.push([t('activity.contract.routingId'), event.routingId]);
                }
        } else if (record.family === 'other' && (!record.detailKind || record.detailKind === 'unsupported'))
            explanation += note(
                t(
                    record.reason === 'operation-shape'
                        ? 'activity.detail.warning.unsupportedShape'
                        : 'activity.detail.warning.unsupportedType'
                )
            );
        return (items.length ? pairs(items) : '') + (participants.length ? pairs(participants) : '') + explanation;
    };
    const participantLabels = (record) =>
        record.family === 'accounts'
            ? ['activity.detail.participant.funder', 'activity.detail.participant.created-account']
            : record.family === 'trustlines'
              ? ['activity.detail.participant.trustor', 'activity.detail.participant.issuer']
              : record.detailKind?.startsWith('trust-')
                ? ['activity.detail.issuer', 'activity.trustControl.trustor']
                : record.detailKind === 'sponsorship'
                  ? ['activity.sponsorship.sponsor', 'activity.sponsorship.beneficiary']
                  : record.detailKind === 'clawback'
                    ? ['activity.detail.issuer', 'activity.detail.holder']
                    : record.detailKind === 'claimable-create'
                      ? ['activity.detail.creator', 'activity.detail.claimant']
                      : ['payments', 'swaps'].includes(record.family)
                        ? ['activity.detail.participant.sender', 'activity.detail.participant.recipient']
                        : [
                              mergedSourceInParticipants(record)
                                  ? 'activity.control.field.account'
                                  : 'activity.detail.sourceAccount',
                              '',
                          ];
    function renderDetails() {
        if (page !== 'transaction-details') return;
        const record = records().find((item) => item.id === W.query.get('tx'));
        const state = W.scenario();
        const caps = W.capabilities();
        let content;
        if (state === 'loading')
            content = `<div class="wallet-loading"></div>${note(t('activity.detail.loadingMessage'))}`;
        else if (!caps.classic)
            content = `<h2 class="wallet-state-title">${esc(t('activity.detail.unsupportedAccountTitle'))}</h2>${note(t('activity.detail.unsupportedAccountMessage'))}`;
        else if (state === 'not-associated')
            content = `<h2 class="wallet-state-title">${esc(t('activity.detail.notAssociatedTitle'))}</h2>${note(t('activity.detail.notAssociatedMessage'))}`;
        else if (state === 'error')
            content = `<h2 class="wallet-state-title">${esc(t('activity.detail.errorTitle'))}</h2>${note(t('activity.detail.errorMessage'))}${button(t('activity.retry'), 'refresh-detail')}`;
        else if (!record || state === 'not-found')
            content = `<h2 class="wallet-state-title">${esc(t('activity.detail.notFoundTitle'))}</h2>${note(t('activity.detail.notFoundMessage'))}`;
        else {
            const status = ['submitted', 'rejected'].includes(record.status) ? record.status : 'uncertain';
            const title =
                record.detailKind === 'unsupported' && record.title === 'activity.entry.operation'
                    ? W.tx('Unsupported operation', '不支持的操作', '不支援的操作')
                    : recordTitle(record);
            const showHeroAmount = record.amount != null && record.amount !== '' && !detailAmountInRows(record);
            const summary =
                record.family === 'swaps' && record.status !== 'rejected'
                    ? swapDetailGroups(record)
                    : showHeroAmount
                      ? heroAmount(record)
                      : '';
            const statusBadge =
                status === 'rejected' && record.title === 'activity.entry.failed'
                    ? ''
                    : `<div class="wallet-detail-status" data-status="${status}">${esc(t(`activity.detail.status.${status}`))}</div>`;
            content = `<div class="wallet-detail-hero"><h2>${esc(title)}</h2>${summary}${statusBadge}</div>`;
            if (record.status === 'rejected') content += note(t('activity.detail.failed'), 'warning');
            if (record.status === 'uncertain' || W.pendingSwap(record))
                content += note(t('swap.result.description.uncertain'), 'warning');
            if (
                W.pendingSwap(record) &&
                W.get('activity', []).some((item) => item.id === record.id && W.pendingSwap(item))
            ) {
                if (checkError)
                    content += note(
                        W.tx(
                            'Unable to check this transaction. Try again.',
                            '暂时无法核查这笔交易，请重试。',
                            '暫時無法核查這筆交易，請重試。'
                        ),
                        'error'
                    );
                content += button(
                    checking
                        ? W.tx('Checking transaction…', '正在核查交易…', '正在核查交易…')
                        : W.tx('Check transaction status', '核对未决交易', '核對未決交易'),
                    'check-swap',
                    'quiet',
                    checking
                );
            }
            if (!caps.fresh)
                content +=
                    note(t('activity.detail.cache.degraded'), 'warning') +
                    button(t('activity.detail.refresh'), 'refresh-detail', 'quiet');
            const operationType = record.type || (record.family === 'swaps' ? 'path_payment_strict_send' : 'payment');
            const friendlyType =
                operationType === 'payment'
                    ? t('activity.detail.payment')
                    : ['path_payment_strict_send', 'path_payment_strict_receive'].includes(operationType)
                      ? t('activity.detail.pathPayment')
                      : '';
            content +=
                specializedPairs(record, showHeroAmount, title) +
                pairs([
                    ...(friendlyType && friendlyType !== title
                        ? [[t('activity.detail.operationType'), friendlyType]]
                        : []),
                    ...(record.family === 'swaps' && record.status === 'submitted' && record.ledger
                        ? [[t('swap.history.ledger'), record.ledger]]
                        : []),
                    [t('activity.detail.occurredAt'), new Date(record.time).toLocaleString(F.locale())],
                ]);
            const technical = pairs([
                [t('activity.detail.operationId'), record.operationId || '249102570114920500'],
                [t(friendlyType ? 'activity.detail.operationCode' : 'activity.detail.operationType'), operationType],
                [t('activity.detail.transactionHash'), record.hash, { address: true }],
            ]);
            const labels = participantLabels(record);
            if (labels[0] !== 'activity.detail.participant.sender')
                content +=
                    W.participantCard(
                        record.source,
                        t(labels[0]),
                        'participant-source',
                        true,
                        'none',
                        '',
                        shortDetailAddress
                    ) +
                    (labels[1]
                        ? W.participantCard(
                              record.destination,
                              t(labels[1]),
                              'participant-destination',
                              true,
                              record.memoType || 'none',
                              record.memo || '',
                              shortDetailAddress
                          )
                        : '');
            content += `<details class="wallet-market-review-details wallet-activity-technical"><summary class="wallet-market-group"><span>${esc(t('activity.detail.technicalDetails'))}</span>${W.icon('down')}</summary>${technical}</details>`;
        }
        W.renderPage(t('activity.detail.title'), content, '', { back: 'activity-back' });
    }
    W.bindActions(root, {
        'check-swap': () => {
            const id = W.query.get('tx');
            if (
                page !== 'transaction-details' ||
                checking ||
                !W.get('activity', []).some((item) => item.id === id && W.pendingSwap(item))
            )
                return;
            const captured = F.contextKey();
            checking = true;
            checkError = false;
            renderDetails();
            setTimeout(() => {
                if (captured !== F.contextKey()) return;
                checking = false;
                if (['reconcile-error', 'history-error'].includes(W.scenario())) checkError = true;
                else
                    W.set(
                        'activity',
                        W.get('activity', []).map((item) =>
                            item.id === id && W.pendingSwap(item)
                                ? { ...item, status: 'submitted', ledger: '58420319' }
                                : item
                        )
                    );
                renderDetails();
            }, 300);
        },
        accounts: () => F.go('mobile-settings-detail.html', { view: 'accounts' }),
        filters: openFilters,
        'clear-search': () => {
            search = '';
            renderActivity();
            root.querySelector('#wallet-activity-search')?.focus();
        },
        'clear-chip': (node) => {
            const key = node.dataset.filter;
            if (key === 'hiddenAssets') {
                openFilters();
                hiddenOpen = true;
                renderFilters();
            } else {
                filters[key] = defaultFilters()[key];
                if (key === 'hideDust') filters.hideDust = false;
                renderRows();
            }
        },
        operation: (node) => {
            saveView();
            F.go('mobile-transaction-details.html', { tx: node.dataset.tx });
        },
        'load-older': () => {
            if (W.scenario() !== 'load-more-error') loaded += 8;
            renderRows();
        },
        refresh: () => F.go('mobile-activity.html', { scenario: 'ready' }),
        'activity-back': () => F.go('mobile-activity.html'),
        'refresh-detail': () => F.go('mobile-transaction-details.html', { tx: W.query.get('tx'), scenario: 'ready' }),
        'participant-source': () => {
            const record = records().find((item) => item.id === W.query.get('tx'));
            if (record) W.participant(record.source, { editable: true, reviewSurface: 'W50' });
        },
        'participant-destination': () => {
            const record = records().find((item) => item.id === W.query.get('tx'));
            if (record)
                W.participant(record.destination, {
                    editable: true,
                    memo: record.memo,
                    memoType: record.memoType,
                    reviewSurface: 'W50',
                });
        },
    });
    let pullStart = null;
    root.addEventListener('pointerdown', (event) => {
        const scroll = event.target.closest('.wallet-page-scroll');
        pullStart =
            page === 'activity' && scroll && scroll.scrollTop <= 0 ? { x: event.clientX, y: event.clientY } : null;
    });
    root.addEventListener('pointerup', (event) => {
        if (pullStart && event.clientY - pullStart.y > 80 && Math.abs(event.clientX - pullStart.x) < 60)
            F.go('mobile-activity.html', { scenario: 'ready' });
        pullStart = null;
    });
    window.addEventListener('pagehide', () => {
        if (page === 'activity') saveView();
    });
    W.watch(
        () => (page === 'activity' ? renderActivity() : renderDetails()),
        () => {
            checking = false;
            checkError = false;
            filters = defaultFilters();
            search = '';
            loaded = 8;
            filterSheet?.close();
        }
    );
    if (page === 'activity') renderActivity();
    else {
        renderDetails();
        if (W.query.get('reviewSurface') === 'W50')
            root.querySelector('[data-wallet-action="participant-source"]')?.click();
    }
})();
