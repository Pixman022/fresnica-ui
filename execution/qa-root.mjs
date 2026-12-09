import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fullInputTestSource } from './flow-validation-test-runtime.mjs';
const root = path.resolve('public/fresnica-flow-preview-20261130');
const results = [];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function app(route, options = {}) {
    const filename = route.split('?')[0];
    const diagnostics = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (error) => {
        if (!error.message.includes('navigation to another Document')) diagnostics.push(error.message);
    });
    const dom = new JSDOM(fs.readFileSync(path.join(root, filename), 'utf8'), {
        url: 'https://preview.invalid/fresnica-flow-preview-20261130/' + route,
        runScripts: 'outside-only',
        pretendToBeVisual: true,
        virtualConsole: vc,
    });
    const w = dom.window;
    if (options.legacyQuickPreference !== undefined)
        w.sessionStorage.setItem('fresnica-flow-20261130:quick-review', options.legacyQuickPreference);
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.TextEncoder = TextEncoder;
    w.TextDecoder = TextDecoder;
    w.ResizeObserver = class {
        observe() {}
        disconnect() {}
    };
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.navigator.clipboard = {
        writeText: async (value) => {
            w.__copied = value;
        },
        readText: async () => options.clipboard || 'invalid request',
    };
    w.navigator.share = async (value) => {
        w.__shared = value;
    };
    w.open = () => ({ opener: null, location: { replace() {} } });
    for (const [key, value] of Object.entries(options.storage || {}))
        w.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    for (const script of [...w.document.scripts]) {
        const source = script.getAttribute('src');
        if (!source) continue;
        const filename = source.replace(/^\.\//, '').split('?')[0];
        assert(fs.existsSync(path.join(root, filename)), 'Missing script ' + filename);
        try {
            const code = fs.readFileSync(path.join(root, filename), 'utf8');
            w.eval(filename === 'mobile-flow-core.js' && !options.quick ? fullInputTestSource(code) : code);
        } catch (error) {
            diagnostics.push(filename + ': ' + error.stack);
        }
    }
    await delay(15);
    return { dom, w, diagnostics, close: () => w.close() };
}
async function test(name, fn) {
    try {
        await fn();
        results.push({ name, passed: true });
    } catch (error) {
        results.push({ name, passed: false, message: error.stack });
    }
}
for (const name of fs.readdirSync(root).filter((name) => /^mobile-.*\.html$/.test(name))) {
    const route = name === 'mobile-settings-detail.html' ? name + '?view=general' : name;
    await test('Host dependency order and initial rendering: ' + name, async () => {
        const a = await app(route);
        try {
            assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
            assert(a.w.document.querySelector('.home11-phone').textContent.trim().length > 25);
            assert.deepEqual([...a.w.FresnicaI18n.missingKeys()], []);
        } finally {
            a.close();
        }
    });
}
await test('Legacy full-input URL and preference cannot block public Quick review', async () => {
    const a = await app('mobile-demo-1-1.html?lang=zh&quick=0', {
        quick: true,
        legacyQuickPreference: '0',
        storage: { 'fresnica-flow-20261130:session': { locked: true, returnTo: 'home' } },
    });
    try {
        const S = a.w.FresnicaPreviewState;
        assert.equal(a.w.FresnicaFlow.quick(), true);
        assert.equal(S.session().locked, false);
        assert(!new URL(a.w.location.href).searchParams.has('quick'));
        assert.match(a.w.document.title, /界面流程1\.1/);
        const sidebar = a.w.document.querySelector('.preview-sidebar');
        assert.equal(sidebar.querySelector('.preview-sidebar-title strong').textContent, '界面流程1.1');
        const links = sidebar.querySelector('.flow-version-links');
        assert.equal(links.previousElementSibling.className, 'preview-sidebar-title');
        assert.equal(links.querySelectorAll('a').length, 2);
        assert.equal(
            new URL(links.querySelector('a').href).pathname,
            '/fresnica-v3-motion-preview/mobile-demo-1-1.html'
        );
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('Classic projection preserves provenance and independent network balances', async () => {
    const a = await app('mobile-request.html');
    try {
        const S = a.w.FresnicaPreviewState;
        const id = S.activeAccount().id;
        S.setNetwork('testnet');
        assert.equal(S.activeAccount().id, id);
        assert.equal(S.activeAccount().networkId, 'testnet');
        S.saveAccounts(S.accounts());
        assert.equal(S.get('accounts')[0].networkId, 'mainnet');
        assert(S.setActiveAccount(id));
        assert.equal(S.network(), 'testnet');
    } finally {
        a.close();
    }
});
await test('First-use and empty-network fixture partitions do not erase ordinary accounts', async () => {
    for (const scenario of ['first-use', 'empty-network']) {
        const a = await app('mobile-request.html?scenario=' + scenario);
        try {
            const S = a.w.FresnicaPreviewState;
            if (scenario === 'first-use') assert.equal(S.accounts().length, 0);
            else {
                S.setNetwork('testnet');
                assert.equal(S.activeAccount(), null);
            }
            assert.equal(a.w.localStorage.getItem(S.prefix + 'accounts'), null);
        } finally {
            a.close();
        }
    }
});
await test('Request public address and memo round trips, exact amount bounds', async () => {
    const a = await app('mobile-request.html');
    try {
        const R = a.w.FresnicaRequest,
            address = a.w.FresnicaPreviewState.activeAccount().address;
        const cases = [
            undefined,
            { type: 'text', value: '午餐' },
            { type: 'id', value: '18446744073709551615' },
            { type: 'hash', value: 'ab'.repeat(32) },
            { type: 'return', value: '00'.repeat(32) },
        ];
        for (const memo of cases)
            for (const networkId of ['mainnet', 'testnet']) {
                const uri = R.build({
                    destination: address,
                    networkId,
                    amount: '922337203685.4775807',
                    memo,
                    message: 'public & safe + example',
                });
                const parsed = R.parse(uri, networkId);
                assert.equal(parsed.status, 'accepted');
                assert.equal(parsed.intent.amount, '922337203685.4775807');
                assert.equal(parsed.intent.memo?.value, memo?.value);
                assert.equal(parsed.intent.message, 'public & safe + example');
            }
        for (const amount of ['0', '-1', '1e4', '1.00000001', '922337203685.4775808'])
            assert.throws(() => R.amountValue(amount));
        assert.equal(R.parse(address).status, 'accepted');
        assert.equal(R.parse(address.slice(0, -1) + 'A').status, 'rejected');
    } finally {
        a.close();
    }
});
await test('Request rejects malformed, sensitive, unsupported and wrong-network inputs', async () => {
    const a = await app('mobile-request.html');
    try {
        const R = a.w.FresnicaRequest,
            address = a.w.FresnicaPreviewState.activeAccount().address;
        const base = 'web+stellar:pay?destination=' + address;
        const inputs = [
            [base + '&destination=' + address, 'rejected', 'duplicate-parameter'],
            [base + '&msg=%ZZ', 'rejected', 'malformed-uri'],
            [base + '#x', 'rejected', 'malformed-uri'],
            [base + '&callback=https%3A%2F%2Fexample.com', 'unsupported', 'callback'],
            [base + '&signature=sample', 'unsupported', 'signed-origin'],
            [base + '&unknown=x', 'unsupported', 'unsupported-parameter'],
            ['web+stellar:tx?xdr=controlled', 'unsupported', 'sep7-tx'],
            [base + '&memo_type=MEMO_ID', 'rejected', 'invalid-memo'],
            [base + '&memo=99999999999999999999&memo_type=MEMO_ID', 'rejected', 'invalid-memo'],
            [base + '&memo=' + encodeURIComponent('x'.repeat(29)) + '&memo_type=MEMO_TEXT', 'rejected', 'invalid-memo'],
            [
                base +
                    '&msg=' +
                    encodeURIComponent('alpha beta gamma delta epsilon zeta eta theta iota kappa lambda omega'),
                'rejected',
                'sensitive-input',
            ],
        ];
        for (const [input, status, reason] of inputs) {
            const parsed = R.parse(input);
            assert.equal(parsed.status, status, input);
            assert.equal(parsed.reason || parsed.feature, reason, input);
        }
        assert.equal(R.parse(base, 'testnet').reason, 'network-mismatch');
        assert.throws(() => R.build({ destination: address, networkId: 'mainnet', message: '😀'.repeat(301) }));
    } finally {
        a.close();
    }
});
await test('Request QR encodes public value and over-capacity output retains usable URI', async () => {
    const a = await app('mobile-request.html');
    try {
        const R = a.w.FresnicaRequest,
            address = a.w.FresnicaPreviewState.activeAccount().address;
        assert(R.qr(address, 'address').includes('<svg'));
        assert(R.qr(address, 'address').includes('role="img"'));
        const memoType = a.w.document.querySelector('#request-memo-type');
        memoType.click();
        assert.equal(memoType.getAttribute('role'), 'combobox');
        a.w.document.querySelector('[data-contact-memo-option="text"]').click();
        const memo = a.w.document.querySelector('#request-memo');
        memo.value = 'Lunch';
        memo.dispatchEvent(new a.w.Event('input', { bubbles: true }));
        const input = a.w.document.querySelector('#request-message');
        input.value = '😀'.repeat(300);
        input.dispatchEvent(new a.w.Event('input', { bubbles: true }));
        assert(!a.w.document.querySelector('.request-uri'));
        a.w.document.querySelector('[data-request-action="confirm"]').click();
        assert(a.w.document.querySelector('.request-uri'));
        assert(a.w.document.querySelector('[data-request-action="copy"]'));
        assert(
            a.w.document
                .querySelector('.request-link-content')
                .textContent.includes(a.w.FresnicaFlow.t('request.qr.tooLong'))
        );
        assert.equal(a.w.document.querySelector('.request-link-content .request-qr'), null);
    } finally {
        a.close();
    }
});
await test('W31 receive identity and full address remain copyable', async () => {
    const a = await app('mobile-receive.html?lang=zh');
    try {
        const d = a.w.document;
        const W = a.w.FresnicaWallet;
        const address = W.account().address;
        assert.equal(d.querySelector('.request-receive-identity strong').textContent, W.accountName());
        assert(!d.querySelector('.request-network'));
        assert.equal(d.querySelector('.request-address code').textContent, address);
        assert(d.querySelector('.request-address [data-request-copy-address] svg'));
        assert(d.querySelector('.request-qr').getAttribute('aria-label').includes(address));
        d.querySelector('[data-request-copy-address]').click();
        await delay(2);
        assert.equal(a.w.__copied, address);
        assert(d.querySelector('[data-request-create]'));
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('W32 request layout preserves asset identity, exact amount, link and import actions', async () => {
    const a = await app('mobile-request.html?lang=zh');
    try {
        const d = a.w.document;
        const W = a.w.FresnicaWallet;
        assert.equal(d.querySelector('.wallet-account-card small').textContent, '收款账户');
        assert.equal(d.querySelector('.wallet-account-card strong').textContent, W.accountName());
        assert.equal(d.querySelector('.wallet-account-card code').textContent, W.short(W.account().address));
        const style = d.createElement('style');
        style.textContent =
            fs.readFileSync(path.join(root, 'mobile-wallet-flow.css'), 'utf8') +
            fs.readFileSync(path.join(root, 'mobile-request-flow.css'), 'utf8');
        d.head.append(style);
        assert.equal(
            a.w.getComputedStyle(d.querySelector('.wallet-account-card > div')).gridTemplateColumns,
            'max-content minmax(0, 1fr)'
        );
        assert.equal(a.w.getComputedStyle(d.querySelector('.wallet-account-card code')).gridColumn, '1 / -1');
        assert(!d.querySelector('#request-message'));
        assert(d.querySelector('.request-header-actions [data-request-action="paste"]'));
        assert(d.querySelector('.request-header-actions [data-request-action="scan"]'));
        assert(!d.querySelector('.request-import'));
        assert(d.querySelector('.request-asset-control .stellar-xlm-logo'));
        assert(!d.querySelector('#request-amount'));
        d.querySelector('#request-asset').click();
        const picker = d.querySelector('.wallet-sheet[aria-labelledby="wallet-sheet-title-assets"]');
        assert(picker.querySelector('[data-wallet-asset-search]'));
        const pick = picker.querySelector('[data-wallet-pick="usdc"]');
        assert(pick);
        assert.equal(pick.querySelectorAll('small').length, 1);
        assert.equal(pick.querySelector('small').textContent, W.short(W.asset('usdc').issuer));
        assert.equal(picker.querySelector('[data-wallet-pick="xlm"] > span:last-child').textContent, '');
        picker.querySelector('.wallet-sheet-header [data-wallet-dismiss]').click();
        assert.equal(d.querySelector('#request-asset').dataset.assetId, 'xlm');
        d.querySelector('#request-asset').click();
        d.querySelector('[data-wallet-pick="usdc"]').click();
        assert(!d.querySelector('#wallet-sheet-title-assets'));
        assert.equal(d.activeElement.id, 'request-asset');
        const asset = W.asset('usdc');
        assert(d.querySelector('.request-asset-control .lucide-circle-dollar-sign'));
        assert.equal(d.querySelector('.wallet-send-asset-identity small').textContent, W.short(asset.issuer));
        d.querySelector('[data-request-action="fixed-amount"]').click();
        assert(!d.querySelector('.request-fixed-amount .wallet-send-issuer'));
        assert.equal(d.querySelector('.wallet-send-asset-identity small').textContent, W.short(asset.issuer));
        const amount = d.querySelector('#request-amount');
        amount.value = '25';
        amount.dispatchEvent(new a.w.Event('input', { bubbles: true }));
        assert(!d.querySelector('.request-uri'));
        assert(d.querySelector('.wallet-page-footer [data-request-action="confirm"]'));
        d.querySelector('[data-request-action="confirm"]').click();
        assert(d.querySelector('#wallet-sheet-title-request-link'));
        const uri = d.querySelector('.request-uri');
        assert.equal(uri.title, uri.textContent);
        assert(uri.textContent.includes('amount=25'));
        assert(d.querySelector('.wallet-sheet .request-qr'));
        d.querySelector('[data-request-action="copy"]').click();
        await delay(2);
        assert.equal(a.w.__copied, uri.textContent);
        d.querySelector('[data-request-action="share"]').click();
        await delay(2);
        assert.equal(a.w.__shared.text, uri.textContent);
        d.querySelector('.wallet-sheet-header [data-wallet-dismiss]').click();
        assert(!d.querySelector('.request-uri'));
        assert.equal(d.querySelector('#request-amount').value, '25');
        assert.equal(d.querySelector('#request-asset').dataset.assetId, 'usdc');
        const updatedAmount = d.querySelector('#request-amount');
        updatedAmount.value = '30';
        updatedAmount.dispatchEvent(new a.w.Event('input', { bubbles: true }));
        d.querySelector('[data-request-action="confirm"]').click();
        assert(d.querySelector('.request-uri').textContent.includes('amount=30'));
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('W32 hides and removes the public message when Memo is None', async () => {
    const a = await app('mobile-request.html');
    try {
        const d = a.w.document;
        const set = (selector, value, type) => {
            const control = d.querySelector(selector);
            control.value = value;
            control.dispatchEvent(new a.w.Event(type, { bubbles: true }));
        };
        const choose = (value) => {
            d.querySelector('#request-memo-type').click();
            d.querySelector('[data-contact-memo-option="' + value + '"]').click();
        };
        assert(!d.querySelector('#request-message'));
        choose('text');
        assert(d.querySelector('#request-message'));
        set('#request-memo', 'Lunch', 'input');
        set('#request-message', 'Public context', 'input');
        d.querySelector('[data-request-action="confirm"]').click();
        assert(d.querySelector('.request-uri').textContent.includes('msg='));
        d.querySelector('.wallet-sheet-header [data-wallet-dismiss]').click();
        choose('none');
        assert(!d.querySelector('#request-message'));
        assert(!d.querySelector('#request-memo'));
        d.querySelector('[data-request-action="confirm"]').click();
        assert(!d.querySelector('.request-uri').textContent.includes('msg='));
        d.querySelector('.wallet-sheet-header [data-wallet-dismiss]').click();
        choose('text');
        assert.equal(d.querySelector('#request-message').value, '');
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('W32 invalid values cannot open the link sheet and context changes retire old links', async () => {
    const a = await app('mobile-request.html');
    try {
        const d = a.w.document;
        const confirm = () => d.querySelector('[data-request-action="confirm"]').click();
        d.querySelector('[data-request-action="fixed-amount"]').click();
        confirm();
        assert(!d.querySelector('#wallet-sheet-title-request-link'));
        assert(d.querySelector('#request-validation [role="alert"]'));
        const amount = d.querySelector('#request-amount');
        amount.value = '25';
        amount.dispatchEvent(new a.w.Event('input', { bubbles: true }));
        confirm();
        assert(d.querySelector('#wallet-sheet-title-request-link'));
        a.w.FresnicaPreviewState.setNetwork('testnet');
        assert(!d.querySelector('#wallet-sheet-title-request-link'));
        assert(!d.querySelector('.request-uri'));
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('Request draft survives scan close; same-context copy and share work', async () => {
    const a = await app('mobile-request.html');
    try {
        const d = a.w.document;
        d.querySelector('[data-request-action="fixed-amount"]').click();
        let input = d.querySelector('#request-amount');
        input.value = '25.1234567';
        input.dispatchEvent(new a.w.Event('input', { bubbles: true }));
        d.querySelector('[data-request-action="scan"]').click();
        d.querySelector('[data-wallet-action="request-back"]').click();
        assert.equal(d.querySelector('#request-amount').value, '25.1234567');
        d.querySelector('[data-request-action="confirm"]').click();
        d.querySelector('[data-request-action="copy"]').click();
        await delay(2);
        assert(a.w.__copied.includes('amount=25.1234567'));
        d.querySelector('[data-request-action="share"]').click();
        await delay(2);
        assert(a.w.__shared.text.includes('amount=25.1234567'));
    } finally {
        a.close();
    }
});
await test('Paste outcomes and current-account eligibility are explicit', async () => {
    for (const [scenario, text] of [
        ['paste-ready', 'Payment request recognized'],
        ['paste-unsupported', 'Unsupported payment request'],
        ['paste-invalid', 'Unable to use this request'],
        ['clipboard-failed', 'Request import unavailable'],
    ]) {
        const a = await app('mobile-request.html?view=paste&scenario=' + scenario);
        try {
            await delay(2);
            assert(a.w.document.querySelector('.home11-phone').textContent.includes(text), scenario);
        } finally {
            a.close();
        }
    }
});
await test('W33 recognized payment displays exact asset, amount, address and optional fields', async () => {
    const source = await app('mobile-request.html');
    let uri, asset, address;
    try {
        const W = source.w.FresnicaWallet;
        asset = W.asset('usdc');
        address = W.account().address;
        uri = source.w.FresnicaRequest.build({
            destination: address,
            networkId: 'mainnet',
            asset,
            amount: '25.1234567',
            memo: { type: 'text', value: 'Lunch' },
            message: 'Public context',
        });
    } finally {
        source.close();
    }
    const a = await app('mobile-request.html?view=paste&lang=zh', { clipboard: uri });
    try {
        const d = a.w.document;
        const W = a.w.FresnicaWallet;
        await delay(2);
        assert(d.querySelector('.request-recognized-symbol svg'));
        assert(d.querySelector('.request-payment-summary .lucide-circle-dollar-sign'));
        assert(d.querySelector('.request-payment-summary .wallet-amount').textContent.includes('25.1234567'));
        const issuer = d.querySelector('.request-payment-summary .wallet-claim-issuer');
        assert.equal(issuer.textContent, W.short(asset.issuer));
        assert.equal(issuer.title, asset.issuer);
        const destination = d.querySelector('.request-destination');
        assert(!destination.open);
        assert.equal(destination.querySelector('summary strong').textContent, W.short(address));
        assert.equal(destination.querySelector('.request-destination-full').textContent, address);
        destination.querySelector('summary').click();
        assert(destination.open);
        assert(d.querySelector('.request-result').textContent.includes('Lunch'));
        assert(d.querySelector('.request-result').textContent.includes('Public context'));
        assert(d.querySelector('.wallet-page-footer [data-request-action="continue"]'));
        assert(d.querySelector('.wallet-page-header [data-request-action="retry"]'));
        assert(!d.querySelector('.wallet-page-scroll [data-request-action="retry"]'));
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('W34 centers scan status titles and retains torch, photos and recognized request layout', async () => {
    const checkCentered = (app) => {
        const d = app.w.document;
        const style = d.createElement('style');
        style.textContent = fs.readFileSync(path.join(root, 'mobile-request-flow.css'), 'utf8');
        d.head.append(style);
        const title = d.querySelector('.request-result h2');
        assert(title);
        assert.equal(app.w.getComputedStyle(title).textAlign, 'center');
    };
    const a = await app('mobile-request.html?view=scan&from=actions&lang=zh');
    try {
        const d = a.w.document;
        await delay(330);
        assert(d.querySelector('.request-scanner > svg'));
        assert(!d.querySelector('.request-scanner i'));
        const torch = d.querySelector('[data-request-action="torch"]');
        assert.equal(torch.getAttribute('aria-pressed'), 'false');
        torch.click();
        assert.equal(d.querySelector('[data-request-action="torch"]').getAttribute('aria-pressed'), 'true');
        assert(d.querySelector('.request-scanner.is-lit'));
        assert(d.querySelector('.request-scan-control[data-request-action="photo"] svg'));
        d.querySelector('[data-fixture-scan="payment"]').click();
        checkCentered(a);
        assert(d.querySelector('.request-recognized-symbol svg'));
        assert(d.querySelector('.request-payment-summary .stellar-xlm-logo'));
        assert.equal(d.querySelector('.request-payment-summary .wallet-claim-issuer').textContent, 'stellar.org');
        assert(d.querySelector('.wallet-page-footer [data-request-action="continue"]'));
        assert(d.querySelector('.wallet-page-header [data-request-action="retry"]'));
        d.querySelector('.wallet-page-header [data-request-action="retry"]').click();
        await delay(330);
        d.querySelector('[data-fixture-scan="address"]').click();
        assert(d.querySelector('.request-payment-summary').textContent.includes('未固定'));
        assert.equal(d.querySelector('.request-payment-summary .wallet-claim-issuer').textContent, 'stellar.org');
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
    const denied = await app('mobile-request.html?view=scan&scenario=camera-denied');
    try {
        await delay(330);
        const d = denied.w.document;
        checkCentered(denied);
        assert(d.querySelector('.request-result').textContent.includes('Camera permission needed'));
        assert(d.querySelector('[data-request-action="retry"]'));
        assert(d.querySelector('[data-request-action="photo"]'));
        assert(!d.querySelector('[data-request-action="continue"]'));
    } finally {
        denied.close();
    }
});
await test('W35 external request uses recognized layout and a separate Continue action', async () => {
    const source = await app('mobile-request.html');
    let uri, asset, address;
    try {
        const W = source.w.FresnicaWallet;
        asset = W.asset('usdc');
        address = W.account().address;
        uri = source.w.FresnicaRequest.build({
            destination: address,
            networkId: 'mainnet',
            asset,
            amount: '25.5',
            memo: { type: 'id', value: '20261130' },
            message: 'Lunch',
        });
    } finally {
        source.close();
    }
    const a = await app('mobile-request.html?view=external&lang=zh&uri=' + encodeURIComponent(uri));
    try {
        const d = a.w.document;
        const W = a.w.FresnicaWallet;
        assert.equal(d.querySelector('.request-recognized h2').textContent, '付款请求已就绪');
        assert(d.querySelector('.request-payment-summary .lucide-circle-dollar-sign'));
        assert(d.querySelector('.request-payment-summary .wallet-amount').textContent.includes('25.5'));
        assert.equal(
            d.querySelector('.request-payment-summary .wallet-claim-issuer').textContent,
            W.short(asset.issuer)
        );
        assert.equal(d.querySelector('.request-destination summary strong').textContent, W.short(address));
        assert(!d.querySelector('.request-destination').open);
        assert.equal(d.querySelector('.request-destination-full').textContent, address);
        assert(d.querySelector('.request-result').textContent.includes('20261130'));
        assert(d.querySelector('.request-result').textContent.includes('Lunch'));
        assert(d.querySelector('.wallet-page-footer [data-request-action="continue"]'));
        assert(!d.querySelector('[data-request-action="retry"]'));
        assert.equal(a.diagnostics.length, 0, a.diagnostics.join('\n'));
    } finally {
        a.close();
    }
});
await test('All external-link blocked states center their title and do not offer Continue', async () => {
    for (const scenario of ['invalid', 'unsupported', 'network-mismatch', 'no-account', 'account-ineligible']) {
        const a = await app('mobile-request.html?view=external&scenario=' + scenario);
        try {
            assert(
                a.w.document
                    .querySelector('.home11-phone')
                    .textContent.includes(a.w.FresnicaFlow.t('request.deepLink.blocked.' + scenario))
            );
            const d = a.w.document;
            const style = d.createElement('style');
            style.textContent = fs.readFileSync(path.join(root, 'mobile-request-flow.css'), 'utf8');
            d.head.append(style);
            assert.equal(a.w.getComputedStyle(d.querySelector('.request-result h2')).textAlign, 'center');
            assert.equal(a.w.document.querySelector('[data-request-action="continue"]'), null);
        } finally {
            a.close();
        }
    }
});
await test('Actions conditional Activity, no extra Send/Receive, catalog empty hidden', async () => {
    for (const locale of ['en', 'zh']) {
        const a = await app('mobile-demo-1-1.html?lang=' + locale + '&scenario=catalog-empty');
        try {
            a.w.FresnicaActions.open();
            const sheet = a.w.document.querySelector('.actions-flow-sheet');
            assert(sheet);
            assert.equal(!!sheet.querySelector('[data-actions-action="activity"]'), locale === 'zh');
            assert.equal(sheet.querySelector('[data-actions-action="send"]'), null);
            assert.equal(sheet.querySelector('[data-actions-action="receive"]'), null);
            assert(!sheet.textContent.includes(a.w.FresnicaFlow.t('actions.suggestions')));
        } finally {
            a.close();
        }
    }
});
await test('Actions closes on context change and Receive preserves watch-only eligibility', async () => {
    const a = await app('mobile-demo-1-1.html');
    try {
        const S = a.w.FresnicaPreviewState;
        a.w.FresnicaActions.open();
        S.setNetwork('testnet');
        assert.equal(a.w.document.querySelector('.actions-flow-sheet'), null);
        const items = S.accounts();
        items[0].canSign = false;
        items[0].type = 'watch-only';
        S.saveAccounts(items);
        a.w.FresnicaRequest.openReceive();
        assert(a.w.document.querySelector('.request-qr'));
        S.setNetwork('mainnet');
        assert.equal(a.w.document.querySelector('.wallet-sheet'), null);
    } finally {
        a.close();
    }
});
await test('Native single-brace and double-brace interpolation render values in all three locales', async () => {
    for (const locale of ['en', 'zh', 'zh-TW']) {
        const a = await app('mobile-demo-1-1.html?category=claimable&lang=' + locale);
        try {
            const I = a.w.FresnicaI18n;
            assert(I.t('claimable.unlockInDays', { days: 2 }).includes('2'));
            assert(!I.t('claimable.unlockInDays', { days: 2 }).includes('{days}'));
            assert(I.t('home.assets.poolPositionsNotListed', { count: 5 }).includes('5'));
            assert(!a.w.document.querySelector('.home11-phone').textContent.includes('{days}'));
            assert.deepEqual(a.diagnostics, []);
        } finally {
            a.close();
        }
    }
});
await test('Traditional Chinese stays consistent across gallery, navigation and storage failure', async () => {
    const a = await app('mobile-settings-detail.html?view=general&lang=en');
    try {
        const w = a.w;
        assert(w.FresnicaI18n.setLocale('zh-TW'));
        assert.equal(w.document.documentElement.lang, 'zh-TW');
        assert.equal(w.FresnicaPreviewState.settings().language, 'zh-TW');
        const original = w.Storage.prototype.setItem;
        w.Storage.prototype.setItem = function (key, value) {
            if (key === 'fresnica-flow-20261130:settings') throw new Error('Controlled quota failure');
            return original.call(this, key, value);
        };
        assert.equal(w.FresnicaI18n.setLocale('en'), false);
        assert.equal(w.FresnicaI18n.chosenLocale(), 'zh-TW');
        assert.equal(w.document.documentElement.lang, 'zh-TW');
        w.Storage.prototype.setItem = original;
        w.localStorage.setItem('fresnica-flow-20261130:language', 'en');
        w.dispatchEvent(new w.StorageEvent('storage', { key: 'fresnica-flow-20261130:language', newValue: 'en' }));
        assert.equal(w.document.documentElement.lang, 'en');
        assert(w.document.querySelector('#settings-detail-title').textContent.includes('General'));
        assert.deepEqual(a.diagnostics, []);
    } finally {
        a.close();
    }
});
await test('New preview does not modify legacy keys', async () => {
    const legacy = {
        'fresnica-preview-accounts-v1': '[{"legacy":true}]',
        'fresnica-gallery-language': 'zh',
        'fresnica-settings-demo-v2': '{"themeMode":"dark"}',
    };
    const a = await app('mobile-request.html', { storage: legacy });
    try {
        for (const [key, value] of Object.entries(legacy)) assert.equal(a.w.localStorage.getItem(key), value);
    } finally {
        a.close();
    }
});
const report = {
    generatedAt: new Date().toISOString(),
    suites: results.length,
    passed: results.filter((item) => item.passed).length,
    failed: results.filter((item) => !item.passed).length,
    results,
};
fs.writeFileSync('execution/verification-root.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, results: results.filter((item) => !item.passed) }, null, 2));
if (report.failed) process.exitCode = 1;
