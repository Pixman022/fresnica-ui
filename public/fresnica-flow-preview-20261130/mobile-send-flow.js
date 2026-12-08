/* Send: amount -> recipient -> exact review -> independent passphrase -> result. */
(() => {
    'use strict';
    const W = window.FresnicaWallet;
    if (!W || document.body.dataset.walletPage !== 'send') return;
    const { F, t, tx, esc, button, pairs, note, field } = W;
    const root = W.phone();
    const initialAsset = W.query.get('asset') || 'xlm';
    const draft = {
        step: 'details',
        assetId: W.asset(initialAsset)?.id || initialAsset,
        amount: W.query.get('amount') || '',
        destination: W.query.get('destination') || W.query.get('address') || '',
        memoType: W.query.get('memoType') || 'none',
        memo: W.query.get('memo') || W.query.get('memoValue') || '',
        message: W.query.get('message') || '',
        pickedAddress: '',
        error: '',
        busy: false,
        outcome: '',
        context: F.contextKey(),
        expires: new Date(Date.now() + 300000).toISOString(),
    };
    let auth = null;
    let contactSurface = null;
    let prepareEpoch = 0;
    let closeMemoMenu = () => {};
    const { memoDropdown, bindMemoDropdown } = window.FresnicaContacts;
    const genericError = () => tx('Unable to complete Send.', '无法完成发送。', '無法完成傳送。');
    const selected = () => W.asset(draft.assetId);
    const currentValues = () => {
        if (root.querySelector('#wallet-send-amount')) draft.amount = root.querySelector('#wallet-send-amount').value;
        if (root.querySelector('#wallet-send-destination'))
            draft.destination = root.querySelector('#wallet-send-destination').value;
        if (root.querySelector('#wallet-send-memo')) draft.memo = root.querySelector('#wallet-send-memo').value;
    };
    const showError = (message) => {
        draft.error = message;
        render();
    };
    const validateMemo = () => {
        if (draft.memoType === 'none') return W.scenario() === 'memo-required' ? t('send.memo.error.required') : '';
        if (draft.memoType === 'text')
            return new TextEncoder().encode(draft.memo).length > 28 ? t('send.memo.error.textTooLong') : '';
        if (draft.memoType === 'id') {
            if (!/^\d+$/.test(draft.memo) || BigInt(draft.memo) > 18446744073709551615n)
                return t('send.memo.error.idInvalid');
            draft.memo = BigInt(draft.memo).toString();
        }
        if (['hash', 'return'].includes(draft.memoType) && !/^[a-fA-F0-9]{64}$/.test(draft.memo))
            return t(`send.memo.error.${draft.memoType}Invalid`);
        return '';
    };
    const acceptRecipient = (entry) => {
        if (draft.context !== F.contextKey()) return;
        draft.destination = entry.address;
        draft.pickedAddress = entry.address;
        draft.memoType = ['none', 'text', 'id', 'hash', 'return'].includes(entry.memoType) ? entry.memoType : 'none';
        draft.memo = entry.memo || '';
        draft.error = '';
        render();
    };
    const participant = (editable) =>
        W.participant(draft.destination, { editable, memoType: draft.memoType, memo: draft.memo });
    const reviewParty = (label, name, address, action) =>
        `<button type="button" class="wallet-pair wallet-send-review-party" data-wallet-action="${esc(action)}" data-editable="false"><span>${esc(label)}</span><strong>${name ? `<b>${esc(name)}</b>` : ''}<code class="wallet-address" title="${esc(address)}">${esc(W.short(address))}</code></strong>${W.icon('chevron')}</button>`;
    const amountIssuer = (asset) => {
        const identity = W.issuerDisplay(asset);
        return identity
            ? `<code class="wallet-address wallet-claim-issuer wallet-send-issuer" title="${esc(identity)}">${esc(W.short(identity))}</code>`
            : '';
    };
    const amountSummary = (asset, step) =>
        `<div class="wallet-claim-summary wallet-send-summary wallet-send-${step}-summary"><span class="wallet-claim-asset-icon" aria-hidden="true">${W.assetArtwork(asset) || esc(asset.code.slice(0, 2))}</span><div class="wallet-amount">${W.amount(draft.amount)} <small>${esc(asset.code)}</small></div>${amountIssuer(asset)}</div>`;
    function render() {
        closeMemoMenu();
        const asset = selected();
        const caps = W.capabilities();
        let title = t('nav.send');
        let content = '';
        let footer = '';
        let back = 'home';
        if (W.scenario() === 'loading') {
            content = `<div class="wallet-loading" role="status" aria-label="${esc(t('send.loading.balances'))}"></div>${note(t('send.loading.balances'))}`;
        } else if (!caps.classic) {
            content = `<h2 class="wallet-section-title wallet-state-title">${esc(tx('Send unavailable', '无法发送', '無法傳送'))}</h2>${note(tx('Classic payment Send is not applied to contract accounts.', '经典支付发送不适用于合约账户。', '經典支付傳送不適用於合約帳戶。'))}`;
        } else if (!caps.active) {
            content = `<h2 class="wallet-section-title wallet-state-title">${esc(tx('Account not activated', '账户未激活', '帳戶尚未啟用'))}</h2>${note(tx('This Stellar account must exist on Testnet before it can send a payment.', '此 Stellar 账户必须先存在于测试网上，才能发送付款。', '此 Stellar 帳戶必須先存在於測試網上，才能傳送付款。'))}`;
        } else if (W.scenario() === 'error') {
            content = `<h2 class="wallet-section-title wallet-state-title">${esc(tx('Unable to load account balances', '无法加载账户余额', '無法載入帳戶餘額'))}</h2>${note(genericError(), 'error')}`;
        } else if (!asset) {
            content = note(t('send.request.assetUnavailable'), 'error');
        } else if (!caps.canSign && draft.step !== 'result') {
            content = note(t('send.result.watch-only.description'));
        } else if (['no-assets', 'empty-assets'].includes(W.scenario())) {
            content = `<h2 class="wallet-section-title wallet-state-title">${esc(tx('No assets available', '没有可用资产', '沒有可用資產'))}</h2>${note(tx('No displayable balance is available for this account.', '此账户没有可显示的余额。', '此帳戶沒有可顯示的餘額。'))}`;
        } else if (draft.step === 'details') {
            const identity = W.issuerDisplay(asset);
            content =
                W.accountCard({ label: t('send.form.from'), shortAddress: true }) +
                `<div class="wallet-field"><label>${esc(t('send.form.asset'))}</label><button type="button" class="wallet-asset-selector wallet-send-asset" data-wallet-action="choose-asset"${W.assets().length < 2 ? ' disabled' : ''}><span class="wallet-send-asset-identity"><span class="wallet-claim-asset-icon" aria-hidden="true">${W.assetArtwork(asset) || esc(asset.code.slice(0, 2))}</span><span><strong>${esc(asset.code)}</strong>${identity ? `<small title="${esc(identity)}">${esc(W.short(identity))}</small>` : ''}</span></span>${W.icon('down')}</button></div>` +
                `<div class="wallet-field"><label for="wallet-send-amount">${esc(t('send.form.amount'))}</label><div class="wallet-send-amount-box"><div class="wallet-send-amount-entry"><input id="wallet-send-amount" name="wallet-send-amount" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(draft.amount)}"/><strong>${esc(asset.code)}</strong></div><div class="wallet-send-available"><small>${esc(t('assets.availability.available'))}</small><strong>${esc(W.amount(asset.available))} ${esc(asset.code)}</strong>${button(t('send.form.max'), 'send-max', 'quiet', !caps.canSend || !asset.authorized || !W.validAmount(asset.available))}</div></div><small>${esc(t('send.form.amountHint'))}</small></div>`;
            if (!caps.fresh) content += note(t('assets.availability.refreshRequired'), 'warning');
            if (draft.message)
                content += `<h2 class="wallet-section-title">${esc(t('send.request.context'))}</h2>${note(draft.message)}${note(t('send.request.untrusted'))}`;
            if (draft.error) content += note(draft.error, 'error');
            footer = button(
                t('send.step.toRecipient'),
                'to-recipient',
                'primary',
                !caps.canSend || !asset.authorized || Number(asset.available) <= 0
            );
        } else if (draft.step === 'recipient') {
            title = t('send.step.recipient');
            back = 'back-details';
            content =
                amountSummary(asset, 'recipient') +
                `<div class="wallet-field"><label for="wallet-send-destination">${esc(t('send.step.recipient'))}</label><div class="wallet-send-recipient-entry"><input id="wallet-send-destination" name="wallet-send-destination" type="text" value="${esc(draft.destination)}" autocomplete="off" maxlength="56" placeholder="${esc(t('send.form.destinationPlaceholder'))}"/><button type="button" class="wallet-icon-button" data-wallet-action="contacts" aria-label="${esc(t('contacts.choose'))}" title="${esc(t('contacts.choose'))}">${W.icon('contacts')}</button><button type="button" class="wallet-icon-button" data-wallet-action="scan" aria-label="${esc(t('contacts.scan.title'))}" title="${esc(t('contacts.scan.title'))}">${W.icon('scan')}</button></div></div>` +
                memoDropdown({
                    id: 'wallet-send-memo-type',
                    label: t('send.form.memo'),
                    value: draft.memoType,
                    fieldClass: 'wallet-field wallet-send-memo-dropdown',
                }) +
                (draft.memoType === 'none'
                    ? note(
                          tx(
                              'If the recipient requires a Memo, enter it exactly.',
                              '如收款方要求 Memo，请准确填写。',
                              '如收款方要求 Memo，請準確填寫。'
                          )
                      )
                    : field('wallet-send-memo', t(`send.memo.input.${draft.memoType}`), draft.memo, {
                          placeholder: t(`send.memo.placeholder.${draft.memoType}`),
                          hint: t(`send.memo.hint.${draft.memoType}`),
                          inputmode: draft.memoType === 'id' ? 'numeric' : 'text',
                      })) +
                (draft.message
                    ? `<h2 class="wallet-section-title">${esc(t('send.request.context'))}</h2>${note(draft.message)}${note(t('send.request.untrusted'))}`
                    : '') +
                (draft.error ? note(draft.error, 'error') : '');
            footer = button(
                t(draft.busy ? 'send.step.preparing' : 'send.step.toSummary'),
                'to-review',
                'primary',
                draft.busy
            );
        } else if (draft.step === 'review') {
            title = t('send.step.summary');
            back = 'back-recipient';
            const from = tx('From', '付款方', '付款方');
            const to = tx('To', '收款方', '收款方');
            const source = W.account()?.address;
            const recipient = W.identity(draft.destination, draft.memoType, draft.memo);
            const details = pairs([
                [tx('Operation', '操作', '操作'), W.scenario() === 'create-account' ? 'CreateAccount' : 'Payment'],
                [tx('Expires', '到期时间', '到期時間'), new Date(draft.expires).toLocaleString()],
            ]);
            content =
                amountSummary(asset, 'review') +
                `<div class="wallet-card wallet-send-review-parties">${reviewParty(from, W.accountName(), source, 'review-source')}${reviewParty(to, recipient.name, draft.destination, 'review-participant')}</div>` +
                pairs([
                    [
                        tx('Memo', '备注', '備註'),
                        draft.memoType === 'none'
                            ? t('send.memo.type.none')
                            : `${t(`send.memo.type.${draft.memoType}`)} · ${draft.memo}`,
                    ],
                    [tx('Fee', '手续费', '手續費'), '0.00001 XLM'],
                ]) +
                `<details class="wallet-market-review-details wallet-send-review-details"><summary class="wallet-market-group"><span>${esc(tx('Transaction details', '交易详情', '交易詳情'))}</span>${W.icon('down')}</summary>${details}</details>` +
                (draft.error ? note(draft.error, 'error') : '');
            footer = W.slider(t('send.authorization.slideToAuthorize'), draft.busy);
        } else if (draft.step === 'result') {
            title = tx('Payment result', '发送结果', '傳送結果');
            const payment =
                draft.outcome === 'submitted'
                    ? amountSummary(asset, 'result') +
                      W.participantCard(
                          draft.destination,
                          tx('To', '收款方', '收款方'),
                          'result-participant',
                          true,
                          draft.memoType,
                          draft.memo,
                          true
                      )
                    : '';
            content = W.result('send', draft.outcome, payment);
            footer = button(t('send.navigation.done'), 'home', 'primary');
        }
        W.renderPage(title, content, footer, { back });
        root.dataset.walletState = draft.step;
        root.dataset.reviewStage = {
            details: 'W24',
            recipient: 'W25',
            review: 'W28',
            result: 'W30',
        }[draft.step];
        if (draft.busy)
            root.querySelectorAll(
                '.wallet-page-header button,.wallet-page-scroll input,.wallet-page-scroll select,.wallet-page-scroll button'
            ).forEach((node) => {
                node.disabled = true;
            });
        const amountInput = root.querySelector('#wallet-send-amount');
        amountInput?.addEventListener('input', (event) => {
            draft.amount = event.target.value;
        });
        const addressInput = root.querySelector('#wallet-send-destination');
        addressInput?.addEventListener('input', (event) => {
            draft.destination = event.target.value;
            if (draft.pickedAddress && draft.pickedAddress !== draft.destination) {
                draft.pickedAddress = '';
                draft.memoType = 'none';
                draft.memo = '';
                const caret = addressInput.selectionStart;
                render();
                const next = root.querySelector('#wallet-send-destination');
                next.focus();
                next.setSelectionRange(caret, caret);
            }
        });
        root.querySelector('#wallet-send-memo')?.addEventListener('input', (event) => {
            draft.memo = event.target.value;
        });
        closeMemoMenu = bindMemoDropdown(root.querySelector('#wallet-send-memo-type'), (type) => {
            if (draft.memoType !== type) {
                currentValues();
                draft.memoType = type;
                draft.memo = '';
                draft.error = '';
                render();
            }
            root.querySelector('#wallet-send-memo-type')?.focus();
        });
        if (draft.step === 'review') W.bindSlide(root, authorize);
    }
    function authorize() {
        if (draft.busy || auth) return;
        if (Date.now() >= Date.parse(draft.expires) || draft.context !== F.contextKey()) {
            draft.step = 'recipient';
            draft.error = genericError();
            render();
            return;
        }
        draft.error = '';
        auth = F.requestPassphrase({
            reviewSurface: 'W29',
            title: tx('Enter App Passphrase', '输入应用口令', '輸入應用程式口令'),
            compact: true,
            inputLabel: t('send.authorization.appPassphrase'),
            contextKey: draft.context,
            onCancel: (reason) => {
                auth = null;
                if (reason === 'expired') {
                    draft.step = 'recipient';
                    draft.error = tx('Unable to complete Send.', '无法完成发送。', '無法完成傳送。');
                }
                render();
            },
            onConfirm: () => {
                auth = null;
                if (draft.context !== F.contextKey()) return;
                draft.busy = false;
                draft.outcome = W.outcome();
                draft.step = 'result';
                if (['submitted', 'uncertain'].includes(draft.outcome)) {
                    const history = W.get('activity', []);
                    history.unshift({
                        id: `send-${Date.now()}`,
                        family: 'payments',
                        status: draft.outcome,
                        amount: draft.amount,
                        code: selected().code,
                        issuer: selected().issuer,
                        direction: 'outgoing',
                        source: W.account().address,
                        destination: draft.destination,
                        memoType: draft.memoType,
                        memo: draft.memo,
                        time: new Date().toISOString(),
                        hash: W.recordHash,
                    });
                    W.set('activity', history.slice(0, 50));
                }
                render();
            },
        });
    }
    const openAssets = () => {
        currentValues();
        W.openAssetPicker({
            selected: draft.assetId,
            compact: true,
            onPick: (asset) => {
                draft.assetId = asset.id;
                draft.amount = '';
                draft.error = '';
                render();
            },
        });
    };
    const openContacts = () => {
        currentValues();
        contactSurface = window.FresnicaContacts?.openPicker({
            opener: document.activeElement,
            formatAddress: W.short,
            tabs: true,
            reviewSurface: 'W26',
            onPick: acceptRecipient,
        });
    };
    W.bindActions(root, {
        'choose-asset': openAssets,
        'send-max': () => {
            const asset = selected();
            if (!W.capabilities().canSend || !asset?.authorized || !W.validAmount(asset.available)) return;
            draft.amount = String(asset.available);
            draft.error = '';
            render();
        },
        'to-recipient': () => {
            currentValues();
            const invalidAmount = !W.validAmount(draft.amount) || Number(draft.amount) > Number(selected().available);
            if (F.quick() && invalidAmount) {
                draft.amount = String(Math.min(10, Number(selected().available)));
            }
            if (!W.validAmount(draft.amount)) return showError(t('send.step.amountInvalid'));
            if (Number(draft.amount) > Number(selected().available)) return showError(genericError());
            draft.error = '';
            draft.step = 'recipient';
            render();
        },
        'back-details': () => {
            if (draft.busy) return;
            prepareEpoch += 1;
            currentValues();
            draft.step = 'details';
            draft.error = '';
            render();
        },
        'back-recipient': () => {
            if (!draft.busy) {
                draft.step = 'recipient';
                draft.error = '';
                render();
            }
        },
        contacts: openContacts,
        scan: () => {
            currentValues();
            contactSurface = window.FresnicaContacts?.openScanner({
                opener: document.activeElement,
                purpose: 'send',
                onScan: acceptRecipient,
                onClose: () => {},
            });
        },
        'to-review': () => {
            currentValues();
            if (F.quick()) {
                if (!W.validAddress(draft.destination)) draft.destination = W.issuerA;
                if (draft.memoType === 'text' && new TextEncoder().encode(draft.memo).length > 28)
                    draft.memo = 'Sample payment';
                if (draft.memoType === 'id') {
                    if (!/^\d+$/.test(draft.memo) || BigInt(draft.memo) > 18446744073709551615n) draft.memo = '1';
                }
                if (['hash', 'return'].includes(draft.memoType) && !/^[a-fA-F0-9]{64}$/.test(draft.memo))
                    draft.memo = W.recordHash;
            }
            if (!W.validAddress(draft.destination)) return showError(genericError());
            const error = validateMemo();
            if (error) return showError(error);
            if (['prepare-error', 'insufficient-fee'].includes(W.scenario())) return showError(genericError());
            draft.error = '';
            draft.busy = true;
            render();
            const captured = F.contextKey();
            const epoch = ++prepareEpoch;
            setTimeout(() => {
                if (epoch !== prepareEpoch || captured !== F.contextKey()) return;
                draft.busy = false;
                draft.context = captured;
                draft.step = 'review';
                draft.expires = new Date(Date.now() + 300000).toISOString();
                render();
            }, 250);
        },
        'review-source': () => W.participant(W.account().address, { editable: false }),
        'review-participant': () => participant(false),
        'result-participant': () => participant(true),
    });
    let pickerLocaleState;
    const languageEvent = 'fresnica-flow-20261130:language-change';
    window.addEventListener(
        languageEvent,
        () => {
            const host = root.querySelector('[data-review-surface="W26"], [data-review-surface="W06"]');
            if (!host) return;
            pickerLocaleState = {
                type: host.dataset.reviewSurface,
                search: host.querySelector('input')?.value || '',
                accounts: !!host.querySelector('[data-recipient-tab="accounts"][aria-selected="true"]'),
            };
            if (pickerLocaleState.type === 'W26') contactSurface?.close();
        },
        true
    );
    W.watch(render, () => {
        prepareEpoch += 1;
        auth?.close();
        auth = null;
        contactSurface?.close();
        draft.step = 'details';
        draft.destination = '';
        draft.memo = '';
        draft.memoType = 'none';
        draft.busy = false;
        draft.context = F.contextKey();
        draft.error = genericError();
    });
    window.addEventListener(languageEvent, () => {
        if (!pickerLocaleState) return;
        const { type, search, accounts } = pickerLocaleState;
        pickerLocaleState = null;
        if (type === 'W26') openContacts();
        else openAssets();
        const host = root.querySelector('[data-review-surface="' + type + '"]');
        if (accounts) host?.querySelector('[data-recipient-tab="accounts"]')?.click();
        const input = host?.querySelector('input');
        if (input) {
            input.value = search;
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
    });
    render();
    const requestedReview = W.query.get('reviewSurface');
    if (requestedReview === 'W06') root.querySelector('[data-wallet-action="choose-asset"]')?.click();
    if (['W25', 'W26', 'W28'].includes(requestedReview)) {
        root.querySelector('[data-wallet-action="to-recipient"]')?.click();
        if (requestedReview === 'W26') root.querySelector('[data-wallet-action="contacts"]')?.click();
        if (requestedReview === 'W28') root.querySelector('[data-wallet-action="to-review"]')?.click();
    }
})();
