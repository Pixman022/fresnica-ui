/* Public payment-request flows. Fixture adapters never sign or submit a transaction. */
(() => {
    'use strict';
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        W = window.FresnicaWallet;
    if (!F || !S || !W) return;
    const { t, tx, esc: e } = F;
    const query = new URLSearchParams(location.search);
    const NETWORKS = {
        mainnet: 'Public Global Stellar Network ; September 2015',
        testnet: 'Test SDF Network ; September 2015',
    };
    const FIXTURE_ADDRESS = 'GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C';
    const bytes = (value) => new TextEncoder().encode(value).length;
    const sensitive = (value) => {
        const text = String(value).trim(),
            words = text.split(/\s+/);
        return (
            /(^|[^A-Z2-7])S[A-Z2-7]{55}($|[^A-Z2-7])/.test(text) ||
            ([12, 15, 18, 21, 24].includes(words.length) && words.every((word) => /^[A-Za-z]+$/.test(word)))
        );
    };
    const validAddress = (value) => !!window.FresnicaAccountUI?.validAddress(value, true);
    const amountValue = (value) => {
        const text = String(value).trim();
        if (!/^\d+(?:\.\d{1,7})?$/.test(text)) throw new Error('amount');
        const [whole, fraction = ''] = text.split('.'),
            stroops = BigInt(whole) * 10000000n + BigInt(fraction.padEnd(7, '0'));
        if (stroops <= 0n || stroops > 9223372036854775807n) throw new Error('amount');
        return text;
    };
    const memoValue = (type, value) => {
        if (!type || type === 'none') return undefined;
        const text = String(value),
            trimmed = text.trim();
        if (type === 'text') {
            if (sensitive(text)) throw new Error('sensitive');
            if (!text || bytes(text) > 28) throw new Error('memo');
            return { type, value: text };
        }
        if (type === 'id' && /^\d+$/.test(trimmed) && BigInt(trimmed) <= 18446744073709551615n)
            return { type, value: BigInt(trimmed).toString() };
        if (['hash', 'return'].includes(type) && /^[a-fA-F0-9]{64}$/.test(trimmed))
            return { type, value: trimmed.toLowerCase() };
        throw new Error('memo');
    };
    const hashBase64 = (value) => btoa(String.fromCharCode(...value.match(/../g).map((byte) => parseInt(byte, 16))));
    const base64Hash = (value) => {
        if (!/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error('memo');
        const decoded = atob(value);
        if (decoded.length !== 32 || btoa(decoded) !== value) throw new Error('memo');
        return Array.from(decoded, (c) => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    };
    function build(input) {
        if (!validAddress(input.destination)) throw new Error('account');
        const pairs = [['destination', input.destination]];
        if (input.amount !== undefined) pairs.push(['amount', amountValue(input.amount)]);
        if (input.asset?.kind === 'credit') {
            if (!/^[A-Za-z0-9]{1,12}$/.test(input.asset.code) || !validAddress(input.asset.issuer))
                throw new Error('asset');
            pairs.push(['asset_code', input.asset.code], ['asset_issuer', input.asset.issuer]);
        }
        const memo = input.memo ? memoValue(input.memo.type, input.memo.value) : undefined;
        if (memo)
            pairs.push(
                ['memo', ['hash', 'return'].includes(memo.type) ? hashBase64(memo.value) : memo.value],
                ['memo_type', 'MEMO_' + memo.type.toUpperCase()]
            );
        if (input.message !== undefined && input.message !== '') {
            if (sensitive(input.message)) throw new Error('sensitive');
            if (Array.from(input.message).length > 300) throw new Error('message');
            pairs.push(['msg', input.message]);
        }
        if (input.networkId !== 'mainnet') {
            if (!NETWORKS[input.networkId]) throw new Error('network');
            pairs.push(['network_passphrase', NETWORKS[input.networkId]]);
        }
        return 'web+stellar:pay?' + pairs.map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
    }
    function parse(raw, networkId = S.network()) {
        const input = String(raw || '').trim();
        const rejected = (reason) => ({ status: 'rejected', reason });
        const unsupported = (feature) => ({ status: 'unsupported', feature });
        const accepted = (intent) => ({
            status: 'accepted',
            intent: { ...intent, networkId, networkPassphrase: NETWORKS[networkId] },
        });
        if (!input) return rejected('empty-input');
        if (validAddress(input)) return accepted({ syntax: 'address', destination: input, asset: { kind: 'native' } });
        if (input.startsWith('M')) return unsupported('muxed-destination');
        if (sensitive(input)) return rejected('sensitive-input');
        if (!input.startsWith('web+stellar:')) return rejected('unrecognized-input');
        if (input.includes('#')) return rejected('malformed-uri');
        const match = /^web\+stellar:([^?&]+)(?:\?(.*))?$/.exec(input);
        if (!match) return rejected('malformed-uri');
        if (match[1] === 'tx') return unsupported('sep7-tx');
        if (match[1] !== 'pay') return unsupported('unsupported-operation');
        const entries = new Map(),
            supported = new Set([
                'destination',
                'amount',
                'asset_code',
                'asset_issuer',
                'memo',
                'memo_type',
                'msg',
                'network_passphrase',
            ]);
        try {
            for (const pair of match[2] ? match[2].split('&') : []) {
                if (!pair) return rejected('malformed-uri');
                const split = pair.indexOf('='),
                    key = decodeURIComponent((split < 0 ? pair : pair.slice(0, split)).replace(/\+/g, ' '));
                const value = decodeURIComponent((split < 0 ? '' : pair.slice(split + 1)).replace(/\+/g, ' '));
                if (supported.has(key) && entries.has(key)) return rejected('duplicate-parameter');
                entries.set(key, value);
            }
        } catch {
            return rejected('malformed-uri');
        }
        if (entries.has('callback')) return unsupported('callback');
        if (entries.has('origin_domain') || entries.has('signature')) return unsupported('signed-origin');
        if ([...entries.keys()].some((key) => !supported.has(key))) return unsupported('unsupported-parameter');
        const destination = entries.get('destination');
        if (!destination) return rejected('missing-destination');
        if (destination.startsWith('M')) return unsupported('muxed-destination');
        if (!validAddress(destination)) return rejected('invalid-destination');
        if ((entries.get('network_passphrase') ?? NETWORKS.mainnet) !== NETWORKS[networkId])
            return rejected('network-mismatch');
        let amount,
            asset = { kind: 'native' },
            memo;
        try {
            if (entries.has('amount')) amount = amountValue(entries.get('amount'));
        } catch {
            return rejected('invalid-amount');
        }
        if (entries.has('asset_code') !== entries.has('asset_issuer')) return rejected('invalid-asset');
        if (entries.has('asset_code')) {
            asset = { kind: 'credit', code: entries.get('asset_code'), issuer: entries.get('asset_issuer') };
            if (!/^[A-Za-z0-9]{1,12}$/.test(asset.code) || !validAddress(asset.issuer))
                return rejected('invalid-asset');
        }
        if (entries.has('memo') !== entries.has('memo_type')) return rejected('invalid-memo');
        if (entries.has('memo')) {
            const type = { MEMO_TEXT: 'text', MEMO_ID: 'id', MEMO_HASH: 'hash', MEMO_RETURN: 'return' }[
                entries.get('memo_type')
            ];
            try {
                if (!type) throw new Error('memo');
                const value = ['hash', 'return'].includes(type) ? base64Hash(entries.get('memo')) : entries.get('memo');
                memo = memoValue(type, value);
            } catch (error) {
                return rejected(error.message === 'sensitive' ? 'sensitive-input' : 'invalid-memo');
            }
        }
        const message = entries.get('msg');
        if (message !== undefined && sensitive(message)) return rejected('sensitive-input');
        if (message !== undefined && Array.from(message).length > 300) return rejected('message-too-long');
        return accepted({ syntax: 'sep7-pay', destination, asset, amount, memo, message });
    }
    function qr(value, label) {
        if (bytes(value) > 2953) return `<p class="wallet-note">${e(t('request.qr.tooLong'))}</p>`;
        try {
            const code = window.qrcode(0, 'L');
            code.addData(value, 'Byte');
            code.make();
            const size = code.getModuleCount(),
                paths = [];
            for (let y = 0; y < size; y++)
                for (let x = 0; x < size; x++) if (code.isDark(y, x)) paths.push(`M${x + 4} ${y + 4}h1v1h-1z`);
            return `<svg class="request-qr" role="img" aria-label="${e(label)}" viewBox="0 0 ${size + 8} ${size + 8}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#fff"/><path d="${paths.join('')}" fill="#101312"/></svg>`;
        } catch {
            return `<p class="wallet-note">${e(t('request.qr.tooLong'))}</p>`;
        }
    }
    let receiveSheet = null;
    function openReceive(options = {}) {
        receiveSheet?.close();
        const account = S.activeAccount(),
            captured = F.contextKey();
        if (!account || account.identityKind !== 'classic' || account.hidden || !validAddress(account.address)) {
            F.notify(t('request.error.account'));
            return { close() {} };
        }
        const controller = new AbortController();
        receiveSheet = W.sheet({
            title: t('receive.title'),
            id: 'receive',
            content: `<div class="request-receive-identity"><strong>${e(W.accountName(account))}</strong></div>${qr(account.address, t('receive.qr.accessibility', { address: account.address }))}<div class="request-address"><code class="wallet-address">${e(account.address)}</code><button type="button" class="wallet-icon-button" data-request-copy-address title="${e(t('request.copy'))}" aria-label="${e(t('request.copy'))}">${W.icon('copy')}</button></div><p class="flow-error" role="alert" data-receive-error></p><button type="button" class="wallet-button wallet-button-primary" data-request-create>${e(t('receive.createRequestLink'))}</button>`,
            onClose(reason) {
                controller.abort();
                receiveSheet = null;
                options.onClose?.(reason);
            },
        });
        const current = receiveSheet;
        current.body.querySelector('[data-request-copy-address]').addEventListener('click', async () => {
            const ok = F.scenario() !== 'copy-failed' && (await F.copy(account.address));
            if (captured !== F.contextKey() || !current.body.isConnected) return;
            if (ok) F.notify(tx('Address copied.', '地址已复制。'));
            else current.body.querySelector('[data-receive-error]').textContent = t('request.error.copy');
        });
        current.body.querySelector('[data-request-create]').addEventListener('click', () => {
            if (captured !== F.contextKey()) return;
            current.close('request');
            F.go('mobile-request.html');
        });
        window.addEventListener(
            'fresnica-flow-20261130:state',
            () => {
                if (captured !== F.contextKey() || S.session().locked) current.close('expired');
            },
            { signal: controller.signal }
        );
        document.addEventListener(
            'visibilitychange',
            () => {
                if (document.hidden) current.close('expired');
            },
            { signal: controller.signal }
        );
        return current;
    }
    window.FresnicaRequest = Object.freeze({ openReceive, parse, build, qr, amountValue, memoValue, sensitive });
    const isRequest = location.pathname.endsWith('/mobile-request.html');
    if (location.pathname.endsWith('/mobile-receive.html')) {
        openReceive({
            onClose(reason) {
                if (reason !== 'request') F.home();
            },
        });
        return;
    }
    if (!isRequest) return;
    const root = W.phone();
    const { memoDropdown, bindMemoDropdown } = window.FresnicaContacts;
    let closeMemoMenu = () => {};
    const generalScan = query.get('from') === 'actions';
    const draft = { assetId: 'xlm', fixed: false, amount: '', memoType: 'none', memo: '', message: '' };
    let view = ['paste', 'scan', 'external'].includes(query.get('view')) ? query.get('view') : 'form';
    let context = F.contextKey(),
        result = null,
        permission = 'checking',
        platformError = '',
        continueError = '',
        torch = false,
        photoBusy = false,
        epoch = 0,
        busy = false,
        suspended = false;
    let uri = '',
        validation = '',
        lastCode = '',
        linkSheet = null,
        assetPicker = null;
    const assetWarning = () => ['request-assets-failed', 'asset-read-failed'].includes(F.scenario());
    const assets = () =>
        assetWarning()
            ? W.assets().filter((item) => item.kind === 'native')
            : W.assets().filter((item) => ['native', 'credit'].includes(item.kind) && item.authorized !== false);
    const chosen = () => assets().find((item) => item.id === draft.assetId) || assets()[0];
    const receiveEligible = () =>
        S.activeAccount()?.identityKind === 'classic' &&
        validAddress(S.activeAccount()?.address || '') &&
        !S.activeAccount()?.hidden;
    const sendEligible = () =>
        W.capabilities().canSend &&
        !S.session().locked &&
        !['account-ineligible', 'no-account', 'continue-blocked'].includes(F.scenario());
    const button = (label, action, variant = 'secondary', disabled = false) =>
        `<button type="button" class="wallet-button wallet-button-${variant}" data-request-action="${e(action)}"${disabled ? ' disabled' : ''}>${e(label)}</button>`;
    const note = W.note;
    const fixtureUri = () =>
        build({ destination: FIXTURE_ADDRESS, amount: '25.5', networkId: S.network(), message: 'Lunch' });
    function generate() {
        uri = '';
        validation = '';
        if (!receiveEligible()) {
            validation = t('request.error.account');
            return;
        }
        if (context !== F.contextKey()) {
            validation = t('request.error.network');
            return;
        }
        try {
            uri = build({
                destination: S.activeAccount().address,
                networkId: S.network(),
                asset: chosen(),
                amount: draft.fixed ? draft.amount : undefined,
                memo: draft.memoType === 'none' ? undefined : { type: draft.memoType, value: draft.memo },
                message: draft.memoType === 'none' ? undefined : draft.message,
            });
        } catch (error) {
            validation = t(
                'request.error.' +
                    (['amount', 'memo', 'sensitive', 'message', 'account', 'network', 'asset'].includes(error.message)
                        ? error.message
                        : 'invalid')
            );
        }
    }
    function openRequestLink() {
        refreshValidation();
        if (!uri || S.session().locked) return;
        linkSheet = W.sheet({
            title: t('request.uri'),
            id: 'request-link',
            content: `<div class="request-link-content">${qr(uri, t('request.qr.accessibility', { address: S.activeAccount().address, uri }))}<code class="request-uri" title="${e(uri)}">${e(uri)}</code><div class="request-buttons">${button(t('request.copy'), 'copy', 'primary')}${button(t('request.share'), 'share')}</div><p data-request-status role="status" class="wallet-note"></p></div>`,
            onClose() {
                linkSheet = null;
            },
        });
    }
    function formMarkup() {
        if (!receiveEligible()) return note(t('request.error.account'), 'error');
        generate();
        const asset = chosen();
        const identity = W.issuerDisplay(asset);
        const issuer = identity ? `<small title="${e(identity)}">${e(W.short(identity))}</small>` : '';
        const assetContent = `<span class="wallet-send-asset-identity"><span class="wallet-claim-asset-icon" aria-hidden="true">${W.assetArtwork(asset) || e(asset?.code.slice(0, 2) || '')}</span><span><strong id="request-asset-value">${e(asset?.code || '—')}</strong>${issuer}</span></span>`;
        const assetControl =
            assets().length > 1
                ? `<button type="button" id="request-asset" class="wallet-asset-selector wallet-send-asset" data-request-action="choose-asset" data-asset-id="${e(asset?.id || '')}" aria-haspopup="dialog" aria-labelledby="request-asset-label request-asset-value">${assetContent}${W.icon('down')}</button>`
                : `<span id="request-asset" class="wallet-asset-selector wallet-send-asset" data-asset-id="${e(asset?.id || '')}">${assetContent}</span>`;
        const amountField = draft.fixed
            ? `<div class="wallet-field request-fixed-amount"><div class="wallet-send-amount-box"><div class="wallet-send-amount-entry"><input id="request-amount" name="request-amount" inputmode="decimal" autocomplete="off" aria-label="${e(t('request.amount.input'))}" placeholder="0" value="${e(draft.amount)}"/><strong>${e(asset?.code || '')}</strong></div>${identity ? `<code class="wallet-address wallet-send-issuer" title="${e(identity)}">${e(W.short(identity))}</code>` : ''}</div><small>${e(t('request.amount.hint'))}</small></div>`
            : '';
        const messageField =
            draft.memoType === 'none'
                ? ''
                : `<label class="wallet-field" for="request-message"><span>${e(tx('Message (optional)', '留言（选填）', '留言（選填）'))}</span><textarea id="request-message" rows="3" placeholder="${e(t('request.message.placeholder'))}" aria-describedby="request-message-hint">${e(draft.message)}</textarea><small id="request-message-hint">${e(t('request.message.hint'))}</small></label>`;
        return (
            W.accountCard({ label: tx('Receiving account', '收款账户', '收款帳戶'), shortAddress: true }) +
            `<div class="wallet-field"><label id="request-asset-label" for="request-asset">${e(t('request.asset'))}</label><div class="request-asset-control">${assetControl}</div></div>` +
            (assetWarning() ? note(t('request.asset.warning'), 'warning') : '') +
            `<fieldset class="request-fieldset"><legend>${e(t('request.amount'))}</legend><div class="request-segments"><button type="button" data-request-action="open-amount" aria-pressed="${!draft.fixed}">${e(tx('No fixed amount', '不限金额', '不限金額'))}</button><button type="button" data-request-action="fixed-amount" aria-pressed="${draft.fixed}">${e(t('request.amount.fixed'))}</button></div>${amountField}</fieldset>` +
            memoDropdown({
                id: 'request-memo-type',
                label: t('request.memo'),
                value: draft.memoType,
                fieldClass: 'wallet-field wallet-memo-dropdown',
                optionLabel: (type) => t('request.memo.type.' + type),
            }) +
            (draft.memoType === 'none'
                ? ''
                : W.field('request-memo', t('request.memo.input.' + draft.memoType), draft.memo, {
                      placeholder: t('request.memo.placeholder.' + draft.memoType),
                  })) +
            messageField +
            `<div id="request-validation">${validation ? note(validation, 'error') : ''}</div>`
        );
    }
    function parseFailure(parsed) {
        if (parsed.status === 'unsupported')
            return `<h2>${e(t('request.ingress.unsupported.title'))}</h2>${note(t('request.ingress.unsupported.body'))}`;
        return `<h2>${e(t('request.ingress.rejected.title'))}</h2>${note(t('request.ingress.rejected.' + (parsed.reason === 'sensitive-input' ? 'sensitive' : parsed.reason === 'network-mismatch' ? 'network' : 'invalid')), 'error')}`;
    }
    function deepMarkup() {
        const parsed = result || parse(query.get('uri') || fixtureUri());
        let reason =
            parsed.status === 'unsupported'
                ? 'unsupported'
                : parsed.status === 'rejected'
                  ? parsed.reason === 'network-mismatch'
                      ? 'network-mismatch'
                      : 'invalid'
                  : '';
        if (!reason && (!S.activeAccount() || F.scenario() === 'no-account')) reason = 'no-account';
        if (!reason && !sendEligible()) reason = 'account-ineligible';
        if (['invalid', 'unsupported', 'network-mismatch', 'no-account', 'account-ineligible'].includes(F.scenario()))
            reason = F.scenario();
        if (reason) {
            result = null;
            return `<div class="request-result"><h2>${e(t('request.deepLink.blocked.title'))}</h2>${note(t('request.deepLink.blocked.' + reason), 'error')}</div>`;
        }
        result = parsed;
        return `<div class="request-result">${recognizedMarkup(parsed.intent, t('request.deepLink.ready.title'))}</div>`;
    }
    function recognizedMarkup(intent, heading = t('request.ingress.accepted.title')) {
        const asset = intent.asset.kind === 'native' ? { kind: 'native', code: 'XLM', issuer: '' } : intent.asset;
        const amount = intent.amount || t('request.ingress.accepted.openAmount');
        let issuer = '';
        const identity = W.issuerDisplay(asset);
        if (identity) {
            issuer = `<code class="wallet-address wallet-claim-issuer" title="${e(identity)}">${e(W.short(identity))}</code>`;
        }
        const extras = [];
        if (intent.memo) {
            extras.push([t('request.memo'), `${t('request.memo.type.' + intent.memo.type)} · ${intent.memo.value}`]);
        }
        if (intent.message) extras.push([tx('Message', '留言', '留言'), intent.message]);
        return (
            `<div class="request-recognized"><span class="request-recognized-symbol">${W.icon('check')}</span><h2>${e(heading)}</h2></div><div class="wallet-claim-summary request-payment-summary"><div class="request-payment-amount"><span class="wallet-claim-asset-icon" aria-hidden="true">${W.assetArtwork(asset) || e(asset.code.slice(0, 2))}</span><div class="wallet-amount">${e(amount)} <small>${e(asset.code)}</small></div></div>${issuer}</div>` +
            `<details class="wallet-card request-destination"><summary class="wallet-pair"><span>${e(tx('Receiving address', '收款地址', '收款地址'))}</span><strong class="wallet-address">${e(W.short(intent.destination))}</strong>${W.icon('down')}</summary><code class="wallet-address request-destination-full">${e(intent.destination)}</code></details>` +
            (extras.length ? W.pairs(extras) : '') +
            note(
                tx(
                    'Review and authorize the payment separately.',
                    '发送仍需单独审阅和授权。',
                    '傳送仍需另外審閱和授權。'
                )
            ) +
            (continueError ? note(continueError, 'error') : '')
        );
    }
    const ingressIcon = (label, action, icon, disabled = false) =>
        `<button type="button" class="wallet-icon-button" data-request-action="${e(action)}" aria-label="${e(label)}" title="${e(label)}"${disabled ? ' disabled' : ''}>${W.icon(icon)}</button>`;
    function scannerControls() {
        const torchLabel = t(torch ? 'request.ingress.scan.torchOff' : 'request.ingress.scan.torchOn');
        return `<div class="request-scan-controls"><button type="button" class="request-scan-control" data-request-action="torch" aria-label="${e(torchLabel)}" aria-pressed="${torch}"><span>${W.icon('torch')}</span><small>${e(tx('Torch', '手电筒', '手電筒'))}</small></button><button type="button" class="request-scan-control" data-request-action="photo" aria-label="${e(t('request.ingress.scan.photo'))}"${photoBusy ? ' disabled' : ''}><span>${W.icon('photo')}</span><small>${e(tx('Photos', '相册', '相簿'))}</small></button></div>`;
    }
    function ingressMarkup() {
        if (result) {
            const content = result.status === 'accepted' ? recognizedMarkup(result.intent) : parseFailure(result);
            return `<div class="request-result">${content}</div>`;
        }
        if (platformError)
            return `<div class="request-result"><h2>${e(t('request.ingress.platformError.title'))}</h2>${note(t('request.ingress.platformError.' + platformError), 'error')}${view === 'scan' ? button(t('request.ingress.retry'), 'retry') + button(t('request.ingress.scan.photo'), 'photo', 'quiet', photoBusy) : ''}</div>`;
        if (view === 'paste')
            return `<div class="request-result" role="status">${note(t('request.ingress.paste.loading'))}</div>`;
        const photo = button(t('request.ingress.scan.photo'), 'photo', 'secondary', photoBusy);
        if (permission === 'checking')
            return `<div class="request-result" role="status"><h2>${e(t('request.ingress.permission.checking'))}</h2>${photo}</div>`;
        if (permission === 'granted')
            return `<div class="request-scanner${torch ? ' is-lit' : ''}" role="img" aria-label="${e(t('request.ingress.scan.camera'))}">${W.icon('scanFrame')}</div>${scannerControls()}`;
        return `<div class="request-result"><h2>${e(t('request.ingress.permission.' + permission + '.title'))}</h2>${note(t('request.ingress.permission.' + permission + '.body'))}${['denied', 'blocked', 'error'].includes(permission) ? button(t('request.ingress.retry'), 'retry') : ''}${photo}${permission === 'blocked' ? button(t('request.ingress.permission.settings'), 'settings', 'quiet') : ''}</div>`;
    }
    function render() {
        closeMemoMenu();
        linkSheet?.close();
        let title = t('request.title');
        let right = '';
        if (view === 'form') {
            right = `<div class="request-header-actions"><button type="button" class="wallet-icon-button" data-request-action="paste" aria-label="${e(t('request.ingress.paste'))}" title="${e(t('request.ingress.paste'))}">${W.icon('paste')}</button><button type="button" class="wallet-icon-button" data-request-action="scan" aria-label="${e(t('request.ingress.scan'))}" title="${e(t('request.ingress.scan'))}">${W.icon('scan')}</button></div>`;
        } else if (view === 'external') {
            title = t('request.deepLink.title');
        } else {
            if (result?.status === 'accepted') title = tx('Payment request', '付款请求', '付款請求');
            else if (view === 'scan') title = t('request.ingress.scan');
            else title = t('request.ingress.title.paste');
            if (view === 'paste' && (result || platformError)) {
                right = ingressIcon(tx('Paste again', '重新粘贴', '重新貼上'), 'retry', 'paste', busy);
            } else if (view === 'scan' && result) {
                right = ingressIcon(tx('Scan again', '重新扫描', '重新掃描'), 'retry', 'scan', busy);
            }
        }
        const content = view === 'form' ? formMarkup() : view === 'external' ? deepMarkup() : ingressMarkup();
        let footer = '';
        if (view === 'form' && receiveEligible()) {
            footer = button(tx('Confirm', '确定', '確定'), 'confirm', 'primary');
        } else if (view !== 'form' && result?.status === 'accepted') {
            footer = button(tx('Continue to payment', '继续付款', '繼續付款'), 'continue', 'primary', busy);
        }
        W.renderPage(title, content, footer, { back: 'request-back', right });
        closeMemoMenu = bindMemoDropdown(root.querySelector('#request-memo-type'), (type) => {
            if (type !== draft.memoType) {
                draft.memoType = type;
                draft.memo = '';
                if (type === 'none') draft.message = '';
                render();
            }
            root.querySelector('#request-memo-type')?.focus();
        });
        root.dataset.requestView = view;
        root.querySelector('[data-wallet-action="request-back"]')?.setAttribute(
            'aria-label',
            t(view === 'form' ? 'request.back' : 'request.ingress.close')
        );
        renderFixtureControls();
    }
    function refreshValidation() {
        linkSheet?.close();
        generate();
        const target = root.querySelector('#request-validation');
        if (target) target.innerHTML = validation ? note(validation, 'error') : '';
    }
    async function readClipboard() {
        const token = ++epoch,
            captured = F.contextKey();
        result = null;
        platformError = '';
        continueError = '';
        render();
        try {
            if (F.scenario() === 'clipboard-failed') throw new Error('clipboard');
            let value;
            if (F.scenario() === 'paste-ready') value = fixtureUri();
            else if (F.scenario() === 'paste-unsupported') value = 'web+stellar:tx?xdr=controlled';
            else if (F.scenario() === 'paste-invalid') value = 'invalid payment request';
            else value = await navigator.clipboard.readText();
            if (token !== epoch || view !== 'paste' || captured !== F.contextKey() || suspended) return;
            result = parse(value);
            value = '';
            render();
        } catch {
            if (token === epoch && view === 'paste') {
                platformError = 'clipboard';
                render();
            }
        }
    }
    function beginScan(retry = false) {
        epoch++;
        result = null;
        platformError = '';
        continueError = '';
        lastCode = '';
        permission = 'checking';
        render();
        const token = epoch;
        setTimeout(() => {
            if (token !== epoch || view !== 'scan' || suspended) return;
            const state = F.scenario().replace(/^camera-/, '');
            permission = ['denied', 'blocked', 'unavailable', 'error'].includes(state) && !retry ? state : 'granted';
            if (F.scenario() === 'camera-failed') platformError = 'camera';
            render();
        }, 300);
    }
    function acceptCode(raw) {
        if (
            view !== 'scan' ||
            permission !== 'granted' ||
            suspended ||
            busy ||
            result ||
            context !== F.contextKey() ||
            lastCode === raw
        )
            return;
        lastCode = raw;
        if (generalScan) {
            const website = window.FresnicaC?.publicWebsite(raw, { promoteBareDomain: false, allowHash: false });
            if (website) {
                epoch++;
                F.go('mobile-dapps.html', { scannedUrl: website.href });
                return;
            }
        }
        result = parse(raw);
        render();
    }
    async function pickPhoto() {
        if (photoBusy || suspended) return;
        if (F.scenario() === 'photo-cancelled') return;
        if (['photo-failed', 'photo-empty'].includes(F.scenario())) {
            platformError = F.scenario() === 'photo-empty' ? 'photo-empty' : 'photo';
            result = null;
            render();
            return;
        }
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.addEventListener(
            'change',
            async () => {
                if (!input.files?.length) return;
                const token = ++epoch;
                photoBusy = true;
                render();
                try {
                    if (!window.BarcodeDetector) throw new Error('photo');
                    const bitmap = await createImageBitmap(input.files[0]);
                    const codes = await new window.BarcodeDetector({ formats: ['qr_code'] }).detect(bitmap);
                    bitmap.close();
                    if (token !== epoch || suspended || view !== 'scan') return;
                    if (!codes.length) throw new Error('photo-empty');
                    permission = 'granted';
                    result = null;
                    platformError = '';
                    photoBusy = false;
                    acceptCode(codes[0].rawValue);
                } catch (error) {
                    if (token === epoch && view === 'scan')
                        platformError = error.message === 'photo-empty' ? 'photo-empty' : 'photo';
                } finally {
                    if (token === epoch) {
                        photoBusy = false;
                        render();
                    }
                    input.value = '';
                }
            },
            { once: true }
        );
        input.click();
    }
    function continueToSend() {
        if (busy || result?.status !== 'accepted') return;
        if (context !== F.contextKey() || !sendEligible() || suspended) {
            continueError = t('request.ingress.continueBlocked');
            render();
            return;
        }
        const intent = result.intent;
        const asset =
            intent.asset.kind === 'native'
                ? W.assets().find((item) => item.kind === 'native')
                : W.assets().find(
                      (item) =>
                          item.kind === 'credit' &&
                          item.code === intent.asset.code &&
                          item.issuer === intent.asset.issuer
                  );
        busy = true;
        render();
        F.go('mobile-send.html', {
            asset: asset?.id || 'request-unavailable',
            destination: intent.destination,
            amount: intent.amount,
            memoType: intent.memo?.type,
            memo: intent.memo?.value,
            message: intent.message,
        });
    }
    function closeIngress() {
        epoch++;
        photoBusy = false;
        result = null;
        platformError = '';
        lastCode = '';
        if (generalScan || view === 'external' || view === 'form') F.home();
        else {
            view = 'form';
            render();
        }
    }
    function renderFixtureControls() {
        let controls = document.querySelector('[data-request-fixture-controls]');
        if (view !== 'scan' || permission !== 'granted' || result || platformError) {
            controls?.remove();
            return;
        }
        if (!controls) {
            controls = document.createElement('section');
            controls.dataset.requestFixtureControls = '';
            controls.className = 'request-fixture-controls';
            document.querySelector('.home11-display')?.append(controls);
        }
        controls.innerHTML = `<p>${e(tx('Scanner preview controls · public sample data', '扫码预览控制 · 公开示例数据'))}</p><button type="button" data-fixture-scan="payment">${e(tx('Recognize payment QR', '识别付款二维码'))}</button><button type="button" data-fixture-scan="address">${e(tx('Recognize address QR', '识别地址二维码'))}</button>${generalScan ? `<button type="button" data-fixture-scan="website">${e(tx('Recognize website QR', '识别网站二维码'))}</button>` : ''}`;
    }
    root.addEventListener('input', (event) => {
        const field = { 'request-amount': 'amount', 'request-memo': 'memo', 'request-message': 'message' }[
            event.target.id
        ];
        if (field) {
            draft[field] = event.target.value;
            refreshValidation();
        }
    });
    root.addEventListener('click', async (event) => {
        if (event.target.closest('[data-wallet-action="request-back"]')) {
            closeIngress();
            return;
        }
        const target = event.target.closest('[data-request-action]');
        if (!target || target.disabled) return;
        const action = target.dataset.requestAction;
        if (action === 'open-amount' || action === 'fixed-amount') {
            draft.fixed = action === 'fixed-amount';
            render();
        }
        if (action === 'choose-asset' && view === 'form' && receiveEligible() && !S.session().locked && !assetPicker) {
            const captured = F.contextKey();
            assetPicker = W.openAssetPicker({
                selected: chosen()?.id,
                candidates: assets(),
                purpose: 'receive',
                compact: true,
                showBalances: false,
                label: t('request.asset'),
                onClose: () => {
                    assetPicker = null;
                },
                onPick: (item) => {
                    if (
                        captured !== F.contextKey() ||
                        !receiveEligible() ||
                        S.session().locked ||
                        !assets().some((entry) => entry.id === item?.id)
                    )
                        return;
                    draft.assetId = item.id;
                    render();
                    root.querySelector('#request-asset')?.focus();
                },
            });
        }
        if (action === 'paste') {
            view = 'paste';
            readClipboard();
        }
        if (action === 'scan') {
            view = 'scan';
            beginScan();
        }
        if (action === 'retry') {
            if (view === 'paste') readClipboard();
            else beginScan(true);
        }
        if (action === 'photo') pickPhoto();
        if (action === 'torch') {
            torch = !torch;
            render();
        }
        if (action === 'settings') {
            platformError = 'settings';
            render();
        }
        if (action === 'continue') continueToSend();
        if (action === 'confirm' && view === 'form') openRequestLink();
        if (['copy', 'share'].includes(action) && uri && linkSheet?.body.contains(target)) {
            const captured = context,
                currentUri = uri;
            target.disabled = true;
            let ok = false,
                cancelled = false;
            try {
                if (F.scenario() === action + '-failed') throw new Error(action);
                if (action === 'copy') ok = await F.copy(currentUri);
                else {
                    if (!navigator.share) throw new Error('share');
                    await navigator.share({ title: t('request.title'), text: currentUri });
                    ok = true;
                }
            } catch (error) {
                cancelled = error.name === 'AbortError';
            }
            if (captured !== F.contextKey() || view !== 'form' || currentUri !== uri || !target.isConnected) return;
            target.disabled = false;
            if (cancelled) return;
            const status = root.querySelector('[data-request-status]');
            if (status) {
                status.textContent = t(
                    ok ? 'request.status.' + (action === 'copy' ? 'copied' : 'shared') : 'request.error.' + action
                );
                status.setAttribute('role', ok ? 'status' : 'alert');
            }
        }
    });
    document.addEventListener('click', (event) => {
        const fixture = event.target.closest('[data-fixture-scan]');
        if (!fixture) return;
        acceptCode(
            fixture.dataset.fixtureScan === 'address'
                ? FIXTURE_ADDRESS
                : fixture.dataset.fixtureScan === 'website'
                  ? 'https://orbit.example/swap'
                  : fixtureUri()
        );
    });
    window.addEventListener('fresnica-flow-20261130:state', () => {
        if (S.session().locked) {
            linkSheet?.close('expired');
            assetPicker?.close('expired');
        }
        if (context === F.contextKey()) return;
        assetPicker?.close('expired');
        epoch++;
        context = F.contextKey();
        result = null;
        platformError = '';
        continueError = '';
        lastCode = '';
        busy = false;
        photoBusy = false;
        if (view === 'form') render();
        else {
            continueError = t('request.ingress.continueBlocked');
            view = 'form';
            render();
        }
    });
    document.addEventListener('visibilitychange', () => {
        suspended = document.hidden;
        if (suspended) {
            assetPicker?.close('expired');
            epoch++;
            photoBusy = false;
        } else if (view === 'scan' && !result) beginScan();
    });
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        assetPicker?.close('expired');
        render();
    });
    window.addEventListener('pagehide', () => {
        closeMemoMenu();
        linkSheet?.close('expired');
        assetPicker?.close('expired');
        epoch++;
        draft.memo = '';
        draft.message = '';
        result = null;
    });
    render();
    if (view === 'paste') readClipboard();
    if (view === 'scan') beginScan();
})();
