/* Same-account Swap: separate amount modes, exact review, authorization and recovery. */
(() => {
    'use strict';
    const W = window.FresnicaWallet;
    if (!W || document.body.dataset.walletPage !== 'swap') return;
    const { F, t, esc, button, pairs, note, field } = W;
    const root = W.phone();
    const sources = () => W.assets().filter((item) => item.authorized && Number(item.available) > 0);
    const requested = W.asset(W.query.get('asset')) || sources()[0];
    const draft = {
        step: W.query.get('entry') === 'actions' && sources().length !== 1 ? 'source' : 'form',
        source: requested?.id || 'xlm',
        destination: requested?.id === 'usdc' ? 'xlm' : 'usdc',
        pay: '',
        receive: '',
        mode: 'strict_send',
        slippage: '50',
        path: 'direct',
        quote: null,
        error: '',
        busy: false,
        outcome: '',
        context: F.contextKey(),
        recordId: '',
    };
    let auth = null;
    let settingsSheet = null;
    let checking = false;
    let quoteEpoch = 0;
    const rate = () => {
        const values = { xlm: 0.3, usdc: 1, aqua: 0.001, eurc: 1.08 };
        return (values[draft.source] || 1) / (values[draft.destination] || 1);
    };
    const decimal = (value) => Number(value.toFixed(7)).toString();
    const unresolved = () =>
        W.get('swap-history', []).some((item) => ['uncertain', 'submitting'].includes(item.status));
    const clearQuote = () => {
        settingsSheet?.close();
        quoteEpoch += 1;
        draft.quote = null;
        draft.path = 'direct';
        draft.error = '';
        draft.busy = false;
    };
    const intermediate = () =>
        ['aqua', 'xlm', 'usdc', 'eurc']
            .map((id) => W.asset(id))
            .find((item) => item && item.id !== draft.source && item.id !== draft.destination);
    const pathText = () =>
        [
            W.asset(draft.source)?.code,
            ...(draft.path === 'intermediate' && intermediate() ? [intermediate().code] : []),
            W.asset(draft.destination)?.code,
        ]
            .filter(Boolean)
            .join(' → ');
    const values = () => {
        const pay = root.querySelector('#wallet-swap-pay');
        const receive = root.querySelector('#wallet-swap-receive');
        if (pay) draft.pay = pay.value;
        if (receive) draft.receive = receive.value;
    };
    const assetIcon = (asset) =>
        `<span class="wallet-claim-asset-icon" aria-hidden="true">${W.assetArtwork(asset) || esc(asset.code.slice(0, 2))}</span>`;
    const issuer = (asset) => {
        const identity = W.issuerDisplay(asset);
        if (!identity) return '';
        return `<code class="wallet-address wallet-send-issuer" title="${esc(identity)}">${esc(W.short(identity))}</code>`;
    };
    const historyTitle = () => W.tx('Swap history', '兑换历史', '兌換歷史');
    const historyAsset = (item, side) => ({ code: item[side], issuer: item[side + 'Issuer'] });
    const displayAmount = (value) =>
        String(value).replace(/^\d+/, (whole) => whole.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
    function amountSummary(asset, value, label, sign = '') {
        let identity = issuer(asset);
        if (asset.issuer === undefined)
            identity = `<small class="wallet-swap-unknown-issuer">${esc(W.tx('Asset identity not recorded', '资产身份未记录', '資產身分未記錄'))}</small>`;
        return `<div class="wallet-swap-summary"><small>${esc(label)}</small><div class="wallet-swap-summary-line">${assetIcon(asset)}<div class="wallet-amount">${esc(sign + displayAmount(value))} <small>${esc(asset.code)}</small></div></div>${identity}</div>`;
    }
    function swapLabels(accepted) {
        if (accepted) return [W.tx('Pay', '支付', '支付'), W.tx('Receive', '接收', '接收')];
        return [W.tx('Requested pay', '请求支付', '請求支付'), W.tx('Estimated receive', '预计接收', '預計接收')];
    }
    function resultMarkup(source, destination) {
        const status = draft.outcome;
        const accepted = status === 'submitted';
        const submitted = ['submitted', 'uncertain', 'rejected'].includes(status);
        let symbol = 'close';
        let heading = t(`swap.result.${status}`);
        if (accepted) {
            symbol = 'check';
            heading = W.tx('Swap successful', '兑换成功', '兌換成功');
        } else if (status === 'uncertain') {
            symbol = 'clock';
        }
        const advice = accepted ? '' : note(t(`swap.result.description.${status}`));
        const [payLabel, receiveLabel] = swapLabels(accepted);
        const summary =
            amountSummary(source, draft.quote.pay, payLabel, accepted ? '−' : '') +
            `<div class="wallet-swap-summary-arrow">${W.icon('down')}</div>` +
            amountSummary(destination, draft.quote.receive, receiveLabel, accepted ? '+' : '');
        const rows = [];
        if (submitted) rows.push([t('swap.history.hash'), W.recordHash, { address: true }]);
        if (accepted) {
            rows.push([t('swap.history.ledger'), '58420319']);
            rows.push([t('swap.execution.authorization'), 'app-passphrase']);
        }
        if (status === 'rejected') rows.push([t('swap.result.code'), 'tx_failed']);
        if (status === 'authorization-blocked') rows.push([t('swap.result.reason'), 'insufficient-weight']);
        const output = submitted
            ? `<div class="wallet-stack">${button(t('swap.result.copyHash'), 'copy-hash')}${button(t('activity.detail.explorer.open'), 'explorer')}</div>`
            : '';
        const details = rows.length
            ? `<details class="wallet-market-review-details wallet-swap-result-details"><summary class="wallet-market-group"><span>${esc(t('market.resultDetails'))}</span>${W.icon('down')}</summary>${pairs(rows)}${output}</details>`
            : '';
        return (
            `<div class="wallet-result wallet-result-swap wallet-result-${esc(status)}"><span class="wallet-result-symbol">${W.icon(symbol)}</span><h2>${esc(heading)}</h2>${advice}</div><section class="wallet-swap-result-summary">${summary}</section>` +
            details +
            (status === 'uncertain' ? button(historyTitle(), 'history') : '')
        );
    }
    function historyMarkup(inline = false) {
        const history = W.get('swap-history', []);
        if (!history.length) return inline ? '' : note(W.tx('No swap history', '暂无兑换记录', '暫無兌換記錄'));
        let previousDate = '';
        const statusLabels = {
            confirmed: W.tx('Success', '成功', '成功'),
            rejected: W.tx('Failed', '失败', '失敗'),
            uncertain: W.tx('Pending check', '待核查', '待核查'),
            submitting: W.tx('Processing', '处理中', '處理中'),
        };
        const records = history
            .map((item) => {
                const date = new Date(item.time);
                const hasDate = Number.isFinite(date.getTime());
                const day = hasDate ? date.toLocaleDateString(F.locale()) : '—';
                const timeOptions = { hour: '2-digit', minute: '2-digit' };
                const time = hasDate ? date.toLocaleTimeString(F.locale(), timeOptions) : '—';
                const dateHeading = day === previousDate ? '' : `<h3 class="wallet-section-title">${esc(day)}</h3>`;
                previousDate = day;
                const pending = ['submitting', 'uncertain'].includes(item.status);
                const confirmed = item.status === 'confirmed';
                const [payLabel, receiveLabel] = swapLabels(confirmed);
                const rows = [
                    [W.tx('Status', '状态', '狀態'), t(`swap.history.state.${item.status}`)],
                    [t('swap.history.hash'), item.hash, { address: true }],
                ];
                if (item.status === 'confirmed') rows.push([t('swap.history.ledger'), item.ledger || '58420319']);
                if (item.status === 'rejected') rows.push([t('swap.result.code'), item.code || 'tx_failed']);
                const status = statusLabels[item.status] || t(`swap.history.state.${item.status}`);
                return `${dateHeading}<details class="wallet-card wallet-swap-history-record" data-swap-record="${esc(item.id)}"><summary><span class="wallet-swap-history-meta"><time>${esc(time)}</time><span class="wallet-swap-history-status${pending ? ' is-pending' : ''}">${esc(status)}</span></span>${amountSummary(historyAsset(item, 'source'), item.pay, payLabel, confirmed ? '−' : '')}${amountSummary(historyAsset(item, 'destination'), item.receive, receiveLabel, confirmed ? '+' : '')}<span class="wallet-market-group"><span>${esc(t('market.resultDetails'))}</span>${W.icon('down')}</span></summary>${pairs(rows)}</details>`;
            })
            .join('');
        const checkLabel = t(checking ? 'swap.history.checking' : 'swap.history.check');
        return (
            (inline ? `<h2 class="wallet-section-title">${esc(historyTitle())}</h2>` : '') +
            records +
            (inline && unresolved() ? button(checkLabel, 'check-history', 'secondary', checking) : '')
        );
    }
    function amountCard(asset, paying) {
        const label = paying ? W.tx('Pay', '支付', '支付') : W.tx('Receive', '接收', '接收');
        const id = paying ? 'wallet-swap-pay' : 'wallet-swap-receive';
        const action = paying ? 'choose-source' : 'choose-destination';
        const value = paying ? draft.pay : draft.receive;
        return (
            `<section class="wallet-swap-amount-card"><label for="${id}">${esc(label)}</label><div class="wallet-swap-amount-line"><input id="${id}" name="${id}" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(value)}"/><button type="button" class="wallet-swap-asset-control" data-wallet-action="${action}" aria-label="${esc(label + ' · ' + asset.code)}">${assetIcon(asset)}<strong>${esc(asset.code)}</strong>${W.icon('down')}</button></div>${issuer(asset)}` +
            (paying
                ? `<div class="wallet-swap-available"><span>${esc(t('swap.form.spendable'))} ${esc(W.amount(asset.available))} ${esc(asset.code)}</span><button type="button" class="wallet-home-text-action" data-wallet-action="max">${esc(t('swap.form.max'))}</button></div>`
                : '') +
            '</section>'
        );
    }
    const headerAction = (label, action, icon, disabled = false) =>
        `<button type="button" class="wallet-icon-button" data-wallet-action="${action}" aria-label="${esc(label)}" title="${esc(label)}"${disabled ? ' disabled' : ''}>${W.icon(icon)}</button>`;
    function openSettings() {
        if (!draft.quote || draft.busy || draft.step !== 'form') return;
        const source = W.asset(draft.source);
        const destination = W.asset(draft.destination);
        const middle = intermediate();
        const presets = ['10', '50', '100'];
        const custom = !presets.includes(draft.slippage);
        const route = (value, assets) => {
            const label = assets.map((asset) => asset.code).join(' → ');
            const nodes = assets
                .map(
                    (asset) =>
                        `<span class="wallet-swap-route-asset">${assetIcon(asset)}<strong>${esc(asset.code)}</strong></span>`
                )
                .join(W.icon('chevron'));
            return `<label class="wallet-swap-route"><input type="radio" name="swap-route" value="${value}" aria-label="${esc(label)}"${draft.path === value ? ' checked' : ''}/><span class="wallet-swap-route-assets">${nodes}</span></label>`;
        };
        const options = [
            ['10', '0.1%'],
            ['50', '0.5%'],
            ['100', '1%'],
            ['custom', W.tx('Custom', '自定义', '自訂')],
        ]
            .map(
                ([value, label]) =>
                    `<button type="button" class="wallet-chip" data-swap-slippage="${value}" aria-pressed="${custom ? value === 'custom' : draft.slippage === value}">${esc(label)}</button>`
            )
            .join('');
        const customLabel = W.tx('Custom slippage (%)', '自定义滑点（%）', '自訂滑點（%）');
        const customHint = W.tx('0–10%, up to 2 decimals.', '0–10%，最多两位小数。', '0–10%，最多兩位小數。');
        const customField = field('wallet-swap-slippage', customLabel, String(Number(draft.slippage) / 100), {
            inputmode: 'decimal',
            hint: customHint,
        });
        const sheet = W.sheet({
            title: t('swap.settings.title'),
            id: 'swap-settings',
            reviewSurface: 'W38',
            content: `<section class="wallet-swap-settings"><h3>${esc(W.tx('Slippage tolerance', '滑点容差', '滑點容差'))}</h3><div class="wallet-chips">${options}</div><div data-swap-custom${custom ? '' : ' hidden'}>${customField}</div><h3>${esc(W.tx('Swap route', '兑换路径', '兌換路徑'))}</h3><div id="wallet-swap-path" class="wallet-card">${route('direct', [source, destination])}${middle ? route('intermediate', [source, middle, destination]) : ''}</div><p class="wallet-note wallet-note-error" role="alert" data-swap-settings-error></p>${button(W.tx('Confirm', '确定', '確定'), 'settings-done', 'primary')}</section>`,
            onClose() {
                settingsSheet = null;
            },
        });
        settingsSheet = sheet;
        sheet.body.addEventListener('click', (event) => {
            const option = event.target.closest('[data-swap-slippage]');
            if (!option) return;
            sheet.body.querySelectorAll('[data-swap-slippage]').forEach((node) => {
                node.setAttribute('aria-pressed', String(node === option));
            });
            const isCustom = option.dataset.swapSlippage === 'custom';
            sheet.body.querySelector('[data-swap-custom]').hidden = !isCustom;
            if (isCustom) sheet.body.querySelector('#wallet-swap-slippage').focus();
        });
    }
    function render() {
        settingsSheet?.close();
        const caps = W.capabilities();
        const source = W.asset(draft.source);
        const destination = W.asset(draft.destination);
        let content = '';
        let footer = '';
        let title = t('swap.preview.title');
        let back = 'home';
        let right = '';
        if (draft.step === 'history') {
            title = historyTitle();
            const checkLabel = t(checking ? 'swap.history.checking' : 'swap.history.check');
            right = headerAction(checkLabel, 'check-history', 'refresh', checking || !unresolved());
            content =
                historyMarkup() +
                (checking ? note(t('swap.history.checking')) : '') +
                (draft.error ? note(draft.error, 'error') : '');
        } else if (!caps.canSign || !caps.active || !caps.classic) {
            content = W.accountCard({ hideName: true }) + note(t(caps.reasonKey || 'nav.accountUnavailable'));
        } else if (draft.step === 'source') {
            title = t('actions.swap.choose');
            const historyLabel = esc(t('swap.history.title'));
            right = `<button type="button" class="wallet-icon-button" data-wallet-action="history" aria-label="${historyLabel}" title="${historyLabel}">${W.icon('history')}</button>`;
            if (W.scenario() === 'loading')
                content += `<div class="wallet-loading" role="status" aria-label="${esc(t('swap.preview.loading'))}"></div>`;
            else if (!caps.fresh || W.scenario() === 'unavailable')
                content +=
                    note(t(W.scenario() === 'unavailable' ? 'nav.accountUnavailable' : 'swap.error.assets'), 'error') +
                    button(t('swap.preview.retryAssets'), 'retry');
            else
                content += sources().length
                    ? `<div class="wallet-swap-source-head"><span>${esc(t('send.form.asset'))}</span><span>${esc(t('swap.form.spendable'))}</span></div>` +
                      sources()
                          .map(
                              (item) =>
                                  `<button type="button" class="wallet-list-option wallet-swap-source-row" data-wallet-action="source" data-asset="${esc(item.id)}"><span class="wallet-swap-source-identity"><span class="wallet-claim-asset-icon" aria-hidden="true">${W.assetArtwork(item) || esc(item.code.slice(0, 2))}</span><span><strong>${esc(item.code)}</strong>${W.issuerDisplay(item) ? `<small title="${esc(W.issuerDisplay(item))}">${esc(W.short(W.issuerDisplay(item)))}</small>` : ''}</span></span><span class="wallet-swap-source-balance"><strong>${esc(W.amount(item.available))}</strong>${W.icon('chevron')}</span></button>`
                          )
                          .join('')
                    : note(t('actions.swap.noSources')) + button(t('swap.preview.retryAssets'), 'retry');
        } else if (W.assets().length < 2 || !source || !destination) {
            content = note(t('swap.error.assets')) + button(t('swap.preview.retryAssets'), 'retry');
        } else if (W.scenario() === 'loading') {
            content = `<div class="wallet-loading" role="status" aria-label="${esc(t('swap.preview.loading'))}"></div>${note(t('swap.preview.loading'))}`;
        } else if (['error', 'offline-empty', 'unavailable'].includes(W.scenario())) {
            content = note(t('swap.error.general'), 'error') + button(t('swap.preview.retryAssets'), 'retry');
        } else if (draft.step === 'form') {
            right = `<div class="wallet-swap-header-actions">${headerAction(t('swap.settings.open'), 'settings', 'filter', !draft.quote || draft.busy)}${headerAction(t('swap.history.title'), 'history', 'history')}</div>`;
            content =
                amountCard(source, true) +
                `<div class="wallet-swap-direction"><button type="button" class="wallet-icon-button" data-wallet-action="switch" aria-label="${esc(t('swap.form.switchAssets'))}">${W.icon('swap')}</button></div>` +
                amountCard(destination, false);
            if (!caps.fresh) content += note(t('assets.availability.refreshRequired'), 'warning');
            if (draft.quote) {
                const exchangeRate = W.amount(Number(draft.quote.receive) / Number(draft.quote.pay));
                content +=
                    '<div data-wallet-quote>' +
                    pairs([
                        [W.tx('Rate', '汇率', '匯率'), `1 ${source.code} ≈ ${exchangeRate} ${destination.code}`],
                        [W.tx('Slippage', '滑点', '滑點'), `${Number(draft.slippage) / 100}%`],
                        [t('swap.preview.quotedUntil'), new Date(draft.quote.expires).toLocaleTimeString()],
                    ]) +
                    '</div>';
                footer =
                    button(t('swap.preview.review'), 'review', 'primary', draft.busy || !caps.canSwap) +
                    button(t('swap.preview.requote'), 'quote', 'quiet', draft.busy);
            } else
                footer = button(
                    t(draft.busy ? 'swap.preview.loading' : 'swap.preview.getQuotes'),
                    'quote',
                    'primary',
                    draft.busy || !caps.canSwap
                );
            if (draft.error) content += note(draft.error, 'error');
            if (unresolved()) content += note(t('swap.error.pending'), 'warning');
        } else if (draft.step === 'review') {
            title = t('swap.preview.exactReview');
            back = 'home';
            const q = draft.quote;
            const bound =
                draft.mode === 'strict_send'
                    ? decimal(Number(q.receive) * (1 - Number(draft.slippage) / 10000))
                    : decimal(Number(q.pay) * (1 + Number(draft.slippage) / 10000));
            const summary =
                amountSummary(source, q.pay, W.tx('Pay', '支付', '支付')) +
                `<div class="wallet-swap-summary-arrow">${W.icon('down')}</div>` +
                amountSummary(destination, q.receive, W.tx('Receive', '接收', '接收'));
            const details = pairs([
                [t('swap.preview.mode'), t(`swap.preview.${draft.mode}`)],
                [t('swap.preview.from'), W.account().address, { address: true }],
                [t('swap.preview.to'), W.account().address, { address: true }],
                [t('swap.preview.source'), `${source.code} · ${W.issuerDisplay(source)}`, { address: !!source.issuer }],
                [
                    t('swap.preview.destination'),
                    `${destination.code} · ${W.issuerDisplay(destination)}`,
                    { address: !!destination.issuer },
                ],
                [t('swap.preview.path'), pathText()],
            ]);
            content =
                `<section class="wallet-swap-result-summary wallet-swap-review-summary">${summary}</section>` +
                pairs([
                    [
                        t(draft.mode === 'strict_send' ? 'swap.preview.minReceive' : 'swap.preview.maxSend'),
                        `${bound} ${draft.mode === 'strict_send' ? destination.code : source.code}`,
                    ],
                    [W.tx('Slippage', '滑点', '滑點'), `${Number(draft.slippage) / 100}%`],
                    [W.tx('Fee', '手续费', '手續費'), '0.00001 XLM'],
                    [t('swap.preview.expires'), new Date(q.expires).toLocaleString()],
                ]) +
                `<details class="wallet-market-review-details wallet-swap-review-details"><summary class="wallet-market-group"><span>${esc(t('market.resultDetails'))}</span>${W.icon('down')}</summary>${details}</details>` +
                note(t('swap.execution.safePreview')) +
                note(t('swap.execution.authorizationNotice')) +
                (unresolved() ? note(t('swap.error.pending'), 'error') : '') +
                (draft.error ? note(draft.error, 'error') : '') +
                button(t('swap.preview.requote'), 'requote', 'quiet') +
                historyMarkup(true);
            footer = W.slider(t('swap.execution.slide'), draft.busy || unresolved());
        } else if (draft.step === 'result') {
            title = W.tx('Swap result', '兑换结果', '兌換結果');
            content = resultMarkup(source, destination) + (draft.error ? note(draft.error, 'error') : '');
            footer = button(t('swap.preview.done'), 'home', 'primary');
        }
        W.renderPage(title, content, footer, { back, right });
        root.dataset.walletState = draft.step;
        root.dataset.reviewStage = {
            source: 'W36',
            form: 'W37',
            review: 'W39',
            result: 'W41',
            history: 'W42',
        }[draft.step];
        root.querySelector('#wallet-swap-pay')?.addEventListener('input', (event) => {
            draft.pay = event.target.value;
            draft.mode = 'strict_send';
            clearQuote();
            const other = root.querySelector('#wallet-swap-receive');
            if (other) {
                other.value = '';
                draft.receive = '';
            }
            syncQuoteButton();
        });
        root.querySelector('#wallet-swap-receive')?.addEventListener('input', (event) => {
            draft.receive = event.target.value;
            draft.mode = 'strict_receive';
            clearQuote();
            const other = root.querySelector('#wallet-swap-pay');
            if (other) {
                other.value = '';
                draft.pay = '';
            }
            syncQuoteButton();
        });
        if (draft.step === 'review') W.bindSlide(root, authorize);
    }
    const syncQuoteButton = () => {
        root.querySelector('[data-wallet-quote]')?.remove();
        const settings = root.querySelector('[data-wallet-action="settings"]');
        if (settings) settings.disabled = true;
        const footer = root.querySelector('.wallet-page-footer');
        if (footer)
            footer.innerHTML = button(t('swap.preview.getQuotes'), 'quote', 'primary', !W.capabilities().canSwap);
    };
    const quote = (openReviewSettings = false) => {
        values();
        let value = draft.mode === 'strict_send' ? draft.pay : draft.receive;
        if (F.quick() && draft.source !== draft.destination) {
            const available = Number(W.asset(draft.source).available);
            const max = draft.mode === 'strict_send' ? available : available * rate();
            if (!W.validAmount(value) || Number(value) > max) {
                value = decimal(Math.min(10, max));
                if (draft.mode === 'strict_send') draft.pay = value;
                else draft.receive = value;
            }
        }
        if (!W.validAmount(value) || draft.source === draft.destination) {
            draft.error = t('swap.error.invalid');
            render();
            return;
        }
        if (['no-route', 'no-routes'].includes(W.scenario())) {
            draft.error = t('swap.error.routes');
            render();
            return;
        }
        if (
            (draft.mode === 'strict_send' ? Number(value) : Number(value) / rate()) >
            Number(W.asset(draft.source).available)
        ) {
            draft.error = t('swap.error.balance');
            render();
            return;
        }
        draft.busy = true;
        draft.error = '';
        render();
        const captured = F.contextKey();
        const epoch = ++quoteEpoch;
        setTimeout(() => {
            if (epoch !== quoteEpoch || captured !== F.contextKey()) return;
            if (draft.mode === 'strict_send') draft.receive = decimal(Number(draft.pay) * rate());
            else draft.pay = decimal(Number(draft.receive) / rate());
            draft.quote = {
                pay: draft.pay,
                receive: draft.receive,
                expires: new Date(Date.now() + (W.scenario() === 'quote-expired' ? -1000 : 120000)).toISOString(),
            };
            draft.busy = false;
            draft.context = captured;
            render();
            if (openReviewSettings) openSettings();
        }, 250);
    };
    const checkHistory = () => {
        if (checking || !unresolved()) return;
        checking = true;
        render();
        const captured = F.contextKey();
        setTimeout(() => {
            if (captured !== F.contextKey()) {
                checking = false;
                return;
            }
            if (W.scenario() === 'history-error') draft.error = t('swap.error.historyUnavailable');
            else {
                const recovering = W.get('swap-history', [])
                    .filter((item) => ['submitting', 'uncertain'].includes(item.status))
                    .map((item) => item.id);
                W.set(
                    'swap-history',
                    W.get('swap-history', []).map((item) =>
                        recovering.includes(item.id) ? { ...item, status: 'confirmed', ledger: '58420319' } : item
                    )
                );
                W.set(
                    'activity',
                    W.get('activity', []).map((item) =>
                        recovering.includes(item.id) ? { ...item, status: 'submitted' } : item
                    )
                );
            }
            checking = false;
            render();
        }, 300);
    };
    function authorize() {
        if (auth || unresolved()) return;
        if (!draft.quote || Date.now() >= Date.parse(draft.quote.expires)) {
            draft.step = 'form';
            clearQuote();
            draft.error = t('swap.error.expiredTransaction');
            render();
            return;
        }
        auth = F.requestPassphrase({
            title: W.tx('Enter App Passphrase', '输入应用口令', '輸入應用程式口令'),
            compact: true,
            inputLabel: t('send.authorization.appPassphrase'),
            showPasswordToggle: true,
            contextKey: draft.context,
            onCancel: (reason) => {
                auth = null;
                if (reason === 'expired') {
                    draft.step = 'form';
                    clearQuote();
                    draft.error = t('swap.error.expiredTransaction');
                }
                render();
            },
            onConfirm: () => {
                auth = null;
                if (draft.context !== F.contextKey()) return;
                draft.outcome = W.outcome();
                if (
                    !['submitted', 'uncertain', 'rejected', 'authorization-blocked', 'unsupported-signer'].includes(
                        draft.outcome
                    )
                )
                    draft.outcome = 'authorization-blocked';
                draft.step = 'result';
                draft.recordId = `swap-${Date.now()}`;
                if (['submitted', 'uncertain', 'rejected'].includes(draft.outcome)) {
                    const item = {
                        id: draft.recordId,
                        hash: W.recordHash,
                        pay: draft.quote.pay,
                        receive: draft.quote.receive,
                        source: W.asset(draft.source).code,
                        sourceIssuer: W.asset(draft.source).issuer,
                        destination: W.asset(draft.destination).code,
                        destinationIssuer: W.asset(draft.destination).issuer,
                        status: draft.outcome === 'submitted' ? 'confirmed' : draft.outcome,
                        time: new Date().toISOString(),
                    };
                    W.set('swap-history', [item, ...W.get('swap-history', [])].slice(0, 10));
                    W.set(
                        'activity',
                        [
                            {
                                id: draft.recordId,
                                family: 'swaps',
                                status: draft.outcome,
                                amount: draft.quote.receive,
                                code: W.asset(draft.destination).code,
                                issuer: item.destinationIssuer,
                                sentIssuer: item.sourceIssuer,
                                sent: `${draft.quote.pay} ${W.asset(draft.source).code}`,
                                sentAmount: draft.quote.pay,
                                sentCode: W.asset(draft.source).code,
                                received: `${draft.quote.receive} ${W.asset(draft.destination).code}`,
                                direction: 'incoming',
                                source: W.account().address,
                                destination: W.account().address,
                                time: item.time,
                                hash: W.recordHash,
                            },
                            ...W.get('activity', []),
                        ].slice(0, 50)
                    );
                }
                render();
            },
        });
    }
    W.bindActions(root, {
        source: (node) => {
            draft.source = node.dataset.asset;
            draft.destination = draft.source === 'usdc' ? 'xlm' : 'usdc';
            draft.step = 'form';
            render();
        },
        history: () => {
            draft.step = 'history';
            render();
        },
        'choose-source': () => {
            values();
            W.openAssetPicker({
                selected: draft.source,
                label: t('swap.preview.source'),
                purpose: 'send',
                onPick: (item) => {
                    draft.source = item.id;
                    if (draft.source === draft.destination)
                        draft.destination = W.assets().find((candidate) => candidate.id !== item.id).id;
                    draft.pay = '';
                    draft.receive = '';
                    clearQuote();
                    render();
                },
            });
        },
        'choose-destination': () => {
            values();
            W.openAssetPicker({
                selected: draft.destination,
                label: t('swap.preview.destination'),
                purpose: 'receive',
                onPick: (item) => {
                    draft.destination = item.id;
                    if (draft.destination === draft.source)
                        draft.source = W.assets().find((candidate) => candidate.id !== item.id).id;
                    draft.pay = '';
                    draft.receive = '';
                    clearQuote();
                    render();
                },
            });
        },
        switch: () => {
            [draft.source, draft.destination] = [draft.destination, draft.source];
            draft.pay = '';
            draft.receive = '';
            draft.mode = 'strict_send';
            clearQuote();
            render();
        },
        max: () => {
            draft.pay = W.asset(draft.source).available;
            draft.receive = '';
            draft.mode = 'strict_send';
            clearQuote();
            render();
        },
        quote: () => quote(),
        settings: openSettings,
        'settings-done': () => {
            if (!settingsSheet || !draft.quote) return;
            const body = settingsSheet.body;
            let value = body.querySelector('[data-swap-slippage][aria-pressed="true"]').dataset.swapSlippage;
            if (value === 'custom') {
                const raw = body.querySelector('#wallet-swap-slippage').value.trim();
                if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) > 10) {
                    body.querySelector('[data-swap-settings-error]').textContent = W.tx(
                        'Enter 0–10%, up to 2 decimals.',
                        '请输入 0–10% 的滑点，最多两位小数。',
                        '請輸入 0–10% 的滑點，最多兩位小數。'
                    );
                    return;
                }
                value = String(Math.round(Number(raw) * 100));
            }
            draft.slippage = value;
            draft.path = body.querySelector('input[name="swap-route"]:checked').value;
            settingsSheet.close();
            render();
        },
        review: () => {
            if (!draft.quote || Date.now() >= Date.parse(draft.quote.expires)) {
                draft.error = t('swap.error.expired');
                render();
                return;
            }
            if (F.quick() && (!/^\d+$/.test(draft.slippage) || Number(draft.slippage) > 1000)) {
                draft.slippage = '50';
            }
            if (!/^\d+$/.test(draft.slippage) || Number(draft.slippage) > 1000) {
                draft.error = t('swap.error.slippage');
                render();
                return;
            }
            if (unresolved()) {
                draft.error = t('swap.error.pending');
                render();
                return;
            }
            draft.step = 'review';
            draft.error = '';
            render();
        },
        requote: () => {
            draft.step = 'form';
            clearQuote();
            render();
        },
        'check-history': checkHistory,
        'copy-hash': async () => {
            const ok = await F.copy(W.recordHash);
            if (ok) F.notify(t('swap.result.copiedHash'));
            else {
                draft.error = t('swap.result.outputError');
                render();
            }
        },
        explorer: async () => {
            const ok =
                W.scenario() !== 'explorer-error' &&
                (await F.openExternal(
                    `https://stellar.expert/explorer/${W.context().networkId === 'testnet' ? 'testnet' : 'public'}/tx/${W.recordHash}`
                ));
            if (!ok) {
                draft.error = t('swap.result.outputError');
                render();
            }
        },
        retry: () => F.go('mobile-swap.html', { scenario: 'ready', entry: W.query.get('entry') || '' }),
    });
    if (W.query.get('view') === 'history') draft.step = 'history';
    if (W.scenario() === 'pending' && !W.get('swap-history', []).length)
        W.set('swap-history', [
            {
                id: 'pending-swap',
                hash: W.recordHash,
                pay: '100',
                receive: '15',
                source: 'XLM',
                sourceIssuer: '',
                destination: 'USDC',
                destinationIssuer: W.issuerA,
                status: 'uncertain',
                time: new Date().toISOString(),
            },
        ]);
    let settingsLocaleState;
    const languageEvent = 'fresnica-flow-20261130:language-change';
    window.addEventListener(
        languageEvent,
        () => {
            const body = settingsSheet?.body;
            if (!body) return;
            settingsLocaleState = {
                slippage: body.querySelector('[data-swap-slippage][aria-pressed="true"]')?.dataset.swapSlippage,
                custom: body.querySelector('#wallet-swap-slippage')?.value,
                route: body.querySelector('input[name="swap-route"]:checked')?.value,
            };
        },
        true
    );
    W.watch(
        () => {
            if (!settingsSheet) render();
        },
        () => {
            auth?.close();
            auth = null;
            draft.step = 'form';
            clearQuote();
            draft.context = F.contextKey();
            draft.error = t('swap.error.session');
        }
    );
    window.addEventListener(languageEvent, () => {
        if (!settingsLocaleState) return;
        const { slippage, custom, route } = settingsLocaleState;
        settingsLocaleState = null;
        openSettings();
        const body = settingsSheet?.body;
        if (!body) return;
        if (slippage) body.querySelector('[data-swap-slippage="' + slippage + '"]')?.click();
        if (custom !== undefined) body.querySelector('#wallet-swap-slippage').value = custom;
        if (route) {
            const input = body.querySelector('input[name="swap-route"][value="' + route + '"]');
            if (input) input.checked = true;
        }
    });
    render();
    if (W.query.get('reviewSurface') === 'W38' && W.capabilities().canSwap) {
        const input = root.querySelector('#wallet-swap-pay');
        if (input) {
            input.value = '10';
            quote(true);
        }
    }
})();
