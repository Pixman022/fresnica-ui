import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import { fullInputTestSource } from './flow-validation-test-runtime.mjs';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const base = path.join(__dirname, '../public/fresnica-flow-preview-20261130');
const results = [];
const sleep = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
async function fixture(file, query = '', seeds = {}, { hostScripts = false } = {}) {
    const errors = [],
        navigations = [],
        externals = [];
    const vc = new VirtualConsole();
    vc.on('jsdomError', (error) => {
        if (!String(error).includes('navigation')) errors.push(String(error));
    });
    const dom = new JSDOM(fs.readFileSync(path.join(base, file), 'utf8'), {
        url: `https://example.test/fresnica-flow-preview-20261130/${file}${query}`,
        runScripts: 'outside-only',
        pretendToBeVisual: true,
        virtualConsole: vc,
    });
    const { window: w } = dom;

    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.ResizeObserver = class {
        observe() {}
        disconnect() {}
    };
    w.TextEncoder = TextEncoder;
    w.HTMLElement.prototype.scrollIntoView = function () {};
    Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async () => {} } });
    for (const [key, value] of Object.entries(seeds))
        w.localStorage.setItem(`fresnica-flow-20261130:${key}`, JSON.stringify(value));
    const load = (name) => {
        try {
            const source = fs.readFileSync(path.join(base, name), 'utf8');
            w.eval(name === 'mobile-flow-core.js' ? fullInputTestSource(source) : source);
        } catch (error) {
            errors.push(`${name}: ${error.stack}`);
        }
    };
    const modules = file.includes('mobile-send')
        ? ['mobile-send-flow.js']
        : file.includes('mobile-swap')
          ? ['mobile-swap-flow.js']
          : /activity|transaction-details/.test(file)
            ? ['mobile-activity-flow.js']
            : file.includes('mobile-markets')
              ? ['mobile-markets-flow.js']
              : ['mobile-home-features.js', 'mobile-markets-flow.js'];
    const scripts = hostScripts
        ? [...w.document.querySelectorAll('script[src]')].map(
              (node) => node.getAttribute('src').replace(/^\.\//, '').split(/[?#]/)[0]
          )
        : [
              'mobile-flow-i18n.js',
              'mobile-preview-state.js',
              'mobile-flow-core.js',
              'mobile-accounts-flow.js',
              'mobile-contacts-flow.js',
              'mobile-wallet-flow.js',
              ...modules,
          ];
    for (const name of scripts) {
        load(name);
        if (name === 'mobile-flow-core.js') {
            w.FresnicaFlow = {
                ...w.FresnicaFlow,
                go: (file, params) => navigations.push({ file, params }),
                home: () => navigations.push({ file: 'mobile-demo-1-1.html', params: {} }),
                openExternal: async (url) => {
                    externals.push(url);
                    return !query.includes('external-open-failed');
                },
            };
        }
    }
    await sleep();
    const q = (selector) => w.document.querySelector(selector);
    const click = (selector) => {
        const node = q(selector);
        assert(node, `Missing ${selector}`);
        assert(!node.disabled, `Disabled ${selector}`);
        node.click();
        return node;
    };
    const action = (name) => click(`[data-wallet-action="${name}"]`);
    const input = (selector, value, type = 'input') => {
        const node = q(selector);
        assert(node, `Missing ${selector}`);
        node.value = value;
        node.dispatchEvent(new w.Event(type, { bubbles: true }));
        return node;
    };
    const slide = () => input('[data-wallet-slide]', '100');
    const text = () => q('.home11-phone').textContent;
    const clean = () => {
        assert.deepEqual(errors, [], 'Runtime errors');
        dom.window.close();
    };
    return { w, q, click, action, input, slide, text, errors, navigations, externals, clean };
}
async function test(name, run) {
    try {
        await run();
        results.push({ name, status: 'passed' });
    } catch (error) {
        results.push({ name, status: 'failed', error: error.stack });
    }
}
(async () => {
    await test('Initial wallet hosts: en, zh, zh-TW, no runtime/key leakage', async () => {
        for (const lang of ['en', 'zh', 'zh-TW'])
            for (const [file, query] of [
                ['mobile-demo-1-1.html', ''],
                ['mobile-manage-assets.html', ''],
                ['mobile-send.html', ''],
                ['mobile-swap.html', ''],
                ['mobile-markets.html', ''],
                ['mobile-activity.html', ''],
                ['mobile-transaction-details.html', '&tx=received-usdc'],
            ]) {
                const f = await fixture(file, `?lang=${lang}${query}`);
                assert(
                    !/\b(?:home\.asset|activity\.(?:detail|filter)|send\.form|market\.|claimable\.)/.test(f.text()),
                    `${file} ${lang}: raw native key`
                );
                f.clean();
            }
    });
    await test('W01 and AS10 review tabs follow the visible Home and account picker', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?lang=en&theme=dark', {}, { hostScripts: true });
        const title = () => f.q('.review-example-title').textContent;
        assert.match(title(), /^W01/);
        assert(!f.q('.accounts-picker-overlay'));
        f.click('.home11-wallet-switch');
        assert.match(title(), /^AS10/);
        assert(f.q('.accounts-picker-overlay'));
        const links = [...f.w.document.querySelectorAll('.review-example-tools a')];
        assert.equal(links.length, 2);
        const failure = new URL(links[1].href);
        assert.equal(failure.searchParams.get('picker'), 'account');
        assert.equal(failure.searchParams.get('selection'), 'error');
        f.click('.accounts-picker-sheet button[data-picker-close]');
        assert.match(title(), /^W01/);
        assert(!f.q('.accounts-picker-overlay'));
        f.clean();

        const empty = await fixture(
            'mobile-demo-1-1.html',
            '?picker=account&selection=error&audit=AS10&scenario=new-wallet&lang=en&theme=dark',
            {},
            { hostScripts: true }
        );
        assert.match(empty.q('.review-example-title').textContent, /^AS10/);
        assert(empty.q('.accounts-picker-sheet [role="alert"]'));
        assert.equal(empty.q('.review-example-tools [aria-current="page"]').textContent, 'Switch failed');
        empty.click('.accounts-picker-sheet button[data-picker-close]');
        assert.match(empty.q('.review-example-title').textContent, /^W01/);
        assert.equal(empty.q('.review-example-tools [aria-current="page"]').textContent, 'New wallet (unfunded)');
        const remaining = new URL(empty.w.location.href).searchParams;
        assert.equal(remaining.get('scenario'), 'new-wallet');
        assert.equal(remaining.get('lang'), 'en');
        assert.equal(remaining.get('theme'), 'dark');
        assert(!remaining.has('picker') && !remaining.has('selection') && !remaining.has('audit'));
        empty.clean();
    });
    await test('Send paying account label does not repeat the account name', async () => {
        for (const [lang, label] of [
            ['en', 'Paying account'],
            ['zh', '付款账户'],
            ['zh-TW', '付款帳戶'],
        ]) {
            const f = await fixture('mobile-send.html', `?lang=${lang}`);
            const card = f.q('.wallet-account-card');
            assert.equal(card.querySelector('small').textContent, label);
            assert.equal(card.querySelector('strong').textContent, f.w.FresnicaWallet.accountName());
            const address = f.w.FresnicaWallet.account().address;
            assert.equal(card.querySelector('code').textContent, f.w.FresnicaWallet.short(address));
            assert.equal(card.querySelector('code').title, address);
            const style = f.w.document.createElement('style');
            style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
            f.w.document.head.appendChild(style);
            assert.equal(
                f.w.getComputedStyle(card.querySelector(':scope > div')).gridTemplateColumns,
                'max-content minmax(0, 1fr)'
            );
            assert.equal(f.w.getComputedStyle(card.querySelector('code')).gridColumn, '1 / -1');
            f.clean();
        }
    });
    await test('Amount maximum and StrKey CRC validation', async () => {
        const f = await fixture('mobile-send.html');
        const W = f.w.FresnicaWallet;
        assert(W.validAmount('922337203685.4775807'));
        assert(!W.validAmount('922337203685.4775808'));
        assert(!W.validAmount('1.00000001'));
        assert(!W.validAmount('-1'));
        assert(!W.validAmount('0'));
        assert(W.validAddress(W.issuerA));
        assert(W.validAddress(W.issuerB));
        assert(
            !f.w.FresnicaPreviewState.accounts().some((account) => [W.issuerA, W.issuerB].includes(account.address))
        );
        assert(!W.validAddress(W.issuerB.slice(0, -1) + 'A'));
        f.clean();
    });
    await test('Send amount panel uses existing token icon, exact available amount and abbreviated account address', async () => {
        const f = await fixture('mobile-send.html', '?lang=zh');
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        const assertAssetAlignment = () => {
            const identity = f.q('.wallet-send-asset > span.wallet-send-asset-identity');
            const layout = f.w.getComputedStyle(identity);
            assert.equal(layout.display, 'flex');
            assert.equal(layout.flexWrap, 'nowrap');
            assert.equal(layout.alignItems, 'center');
            assert.equal(f.w.getComputedStyle(identity.firstElementChild).flexShrink, '0');
            assert.equal(f.w.getComputedStyle(identity.querySelector('strong')).whiteSpace, 'nowrap');
            assert.equal(f.w.getComputedStyle(identity.lastElementChild).display, 'grid');
        };
        assert(f.q('.wallet-send-asset .stellar-xlm-logo'));
        assertAssetAlignment();
        const box = f.q('.wallet-send-amount-box');
        assert(box.querySelector('#wallet-send-amount'));
        assert(box.querySelector('.wallet-send-available'));
        assert(!box.querySelector('.wallet-send-issuer'));
        assert.equal(f.q('.wallet-send-asset-identity small').textContent, 'stellar.org');
        assert.equal(f.w.FresnicaWallet.asset('xlm').issuer, '');
        assert.equal(f.q('[data-wallet-action="send-max"]').textContent, '全部');
        const available = f.w.FresnicaWallet.asset('xlm').available;
        f.action('send-max');
        assert.equal(f.q('#wallet-send-amount').value, available);
        f.action('choose-asset');
        const w06 = f.q('[data-review-surface="W06"]');
        assert(w06.querySelector('.wallet-sheet-header [data-wallet-dismiss]'));
        assert(!w06.querySelector('[data-wallet-action="cancel-picker"]'));
        f.click('[data-review-surface="W06"] .wallet-sheet-header [data-wallet-dismiss]');
        assert(!f.q('[data-wallet-asset-search]'));
        f.action('choose-asset');
        const W = f.w.FresnicaWallet;
        const usdc = W.asset('usdc');
        const pickerRow = f.q('[data-wallet-pick="usdc"]');
        const [pickerIssuer, pickerAvailable] = pickerRow.querySelectorAll('small');
        assert.equal(pickerIssuer.textContent, W.short(usdc.issuer));
        assert.equal(pickerIssuer.title, usdc.issuer);
        const inlineIdentity = pickerRow.querySelector('.wallet-picker-issuer-inline');
        assert.equal(inlineIdentity.querySelector('strong').textContent, usdc.code);
        assert.equal(inlineIdentity.querySelector('small'), pickerIssuer);
        assert.equal(f.w.getComputedStyle(pickerIssuer).whiteSpace, 'nowrap');
        assert(!f.q('[data-wallet-pick="xlm"] .wallet-picker-issuer-inline'));
        assert.equal(pickerAvailable.textContent, `${W.t('home.asset.available')}: ${W.amount(usdc.available)}`);
        assert.equal(pickerRow.lastElementChild.textContent, '');
        f.input('[data-wallet-asset-search]', usdc.issuer);
        assert(f.q('[data-wallet-pick="usdc"]'));
        assert(!f.q('[data-wallet-pick="xlm"]'));
        f.click('[data-wallet-pick="usdc"]');
        assert(f.q('.wallet-send-asset .lucide-circle-dollar-sign'));
        assertAssetAlignment();
        assert.equal(f.w.getComputedStyle(f.q('.wallet-send-asset-identity small')).whiteSpace, 'nowrap');
        const issuer = f.w.FresnicaWallet.asset('usdc').issuer;
        const assetIssuer = f.q('.wallet-send-asset-identity small');
        assert.equal(assetIssuer.textContent, W.short(issuer));
        assert.equal(assetIssuer.title, issuer);
        assert(!f.q('.wallet-send-amount-box .wallet-send-issuer'));
        assert.equal(f.q('#wallet-send-amount').value, '');
        f.action('send-max');
        assert.equal(f.q('#wallet-send-amount').value, f.w.FresnicaWallet.asset('usdc').available);
        f.action('to-recipient');
        assert(f.q('#wallet-send-destination'));
        f.clean();
    });
    await test('Send uses shared Memo menu without changing recipient or memo validation', async () => {
        const f = await fixture('mobile-send.html', '?amount=10&reviewSurface=W25');
        const address = f.w.FresnicaWallet.issuerB;
        f.input('#wallet-send-destination', address);
        const trigger = () => f.q('#wallet-send-memo-type');
        const press = (key) =>
            trigger().dispatchEvent(new f.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        assert.equal(trigger().getAttribute('role'), 'combobox');
        f.click('#wallet-send-memo-type');
        const list = f.q('#' + trigger().getAttribute('aria-controls'));
        assert(!list.hidden);
        assert.equal(list.querySelectorAll('[role="option"]').length, 5);
        press('Escape');
        assert(list.hidden);
        f.click('#wallet-send-memo-type');
        press('ArrowDown');
        press('Enter');
        assert.equal(trigger().value, 'text');
        assert.equal(f.q('#wallet-send-destination').value, address);
        assert.equal(f.w.document.activeElement, trigger());
        f.input('#wallet-send-memo', 'x'.repeat(29));
        f.action('to-review');
        await sleep();
        assert(f.q('#wallet-send-memo'));
        assert.equal(f.q('#wallet-send-memo').value, 'x'.repeat(29));
        f.click('#wallet-send-memo-type');
        f.click('[data-contact-memo-option="text"]');
        assert.equal(f.q('#wallet-send-memo').value, 'x'.repeat(29));
        f.click('#wallet-send-memo-type');
        f.click('[data-contact-memo-option="id"]');
        assert.equal(f.q('#wallet-send-memo').value, '');
        assert.equal(f.q('#wallet-send-memo').inputMode, 'numeric');
        f.clean();
    });
    await test('Send amount validation, contact Memo reset, independent auth cancel and submitted result', async () => {
        const f = await fixture('mobile-send.html');
        f.input('#wallet-send-amount', '1.00000001');
        f.action('to-recipient');
        assert(f.q('#wallet-send-amount'));
        f.input('#wallet-send-amount', '10');
        f.action('to-recipient');
        assert(f.q('#wallet-send-destination'));
        assert(f.q('.wallet-send-recipient-summary .stellar-xlm-logo'));
        assert.equal(f.q('.wallet-send-recipient-summary .wallet-send-issuer').textContent, 'stellar.org');
        const entry = f.q('.wallet-send-recipient-entry');
        assert(entry.querySelector('#wallet-send-destination'));
        assert(entry.querySelector('[data-wallet-action="contacts"]'));
        assert(entry.querySelector('[data-wallet-action="scan"]'));
        assert(!f.q('[data-wallet-action="home"]'));
        assert.equal(f.q('#wallet-send-memo-type').value, 'none');
        assert(!f.q('#wallet-send-memo'));
        const address = f.w.FresnicaWallet.issuerB;
        f.w.FresnicaPreviewState.saveContacts([
            { id: 'exchange', name: 'Exchange', address, memoType: 'id', memo: '001234', networkId: 'testnet' },
        ]);
        f.action('contacts');
        const searchField = f.q('.contacts-shared-sheet .contacts-search');
        assert(searchField.querySelector('svg'));
        assert(searchField.querySelector('[data-recipient-search]'));
        assert(!f.q('.contacts-shared-sheet [data-contact-command="cancel"]'));
        const close = f.q('.contacts-shared-heading button[data-contact-dismiss]');
        assert(close.querySelector('svg'));
        f.click('.contacts-shared-heading button[data-contact-dismiss]');
        assert(!f.q('[data-recipient-results]'));
        assert.equal(f.q('#wallet-send-amount'), null);
        assert(f.q('#wallet-send-destination'));
        f.action('contacts');
        const contact = f.q('[data-recipient="contact:exchange"]');
        const heading = contact.querySelector('.contacts-recipient-name');
        assert.equal(heading.querySelector('b').textContent, 'Exchange');
        assert.equal(heading.querySelector('small').textContent, 'ID: 001234');
        assert.equal(heading.nextElementSibling.textContent, f.w.FresnicaWallet.short(address));
        assert.equal(heading.nextElementSibling.title, address);
        assert.equal(contact.textContent.split('001234').length, 2);
        assert.equal(f.q('[data-recipient-tab="contacts"]').getAttribute('aria-selected'), 'true');
        assert(!f.q('[data-recipient^="account:"]'));
        f.input('[data-recipient-search]', address);
        assert(f.q('[data-recipient="contact:exchange"]'));
        f.click('[data-recipient-tab="accounts"]');
        assert.equal(f.q('[data-recipient-tab="accounts"]').getAttribute('aria-selected'), 'true');
        assert.equal(f.q('[data-recipient-search]').value, address);
        assert(!f.q('[data-recipient="contact:exchange"]'));
        assert(!f.q('[data-recipient^="account:"]'));
        f.input('[data-recipient-search]', '');
        const wallet = f.q('[data-recipient^="account:"]');
        assert(wallet);
        const walletAddress = wallet.querySelector('small').title;
        assert.equal(wallet.querySelector('small').textContent, f.w.FresnicaWallet.short(walletAddress));
        f.click('[data-recipient^="account:"]');
        assert.equal(f.q('#wallet-send-destination').value, walletAddress);
        assert.equal(f.q('#wallet-send-memo-type').value, 'none');
        assert(!f.q('[data-recipient-results]'));
        f.action('contacts');
        assert.equal(f.q('[data-recipient-tab="contacts"]').getAttribute('aria-selected'), 'true');
        f.click('[data-recipient="contact:exchange"]');
        assert(!f.q('[data-recipient-results]'));
        assert.equal(f.q('#wallet-send-destination').value, address);
        assert.equal(f.q('#wallet-send-memo').value, '001234');
        f.input('#wallet-send-destination', f.w.FresnicaWallet.issuerA);
        assert.equal(f.q('#wallet-send-memo-type').value, 'none');
        assert(!f.q('#wallet-send-memo'));
        f.action('to-review');
        await sleep(280);
        assert(f.q('[data-wallet-slide]'));
        f.slide();
        assert(f.q('[data-auth-form]'));
        f.click('[data-auth-close]');
        assert(!f.q('[data-auth-form]'));
        assert(f.q('[data-wallet-slide]'));
        f.slide();
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
        await sleep(60);
        assert(f.q('.wallet-result-submitted'));
        assert(f.q('[data-wallet-action="result-participant"]'));
        f.action('result-participant');
        f.action('edit');
        assert(f.q('[data-contact-field="address"]'));
        assert(
            ![...Object.keys(f.w.localStorage)]
                .map((key) => f.w.localStorage.getItem(key))
                .join(' ')
                .includes('local fixture phrase')
        );
        f.clean();
    });
    await test('W27 scanner uses a close-only sheet, toggles the torch and retains the send draft', async () => {
        const f = await fixture('mobile-send.html', '?lang=zh&amount=10&scenario=camera-granted');
        f.action('to-recipient');
        f.action('scan');
        await sleep(300);
        assert.equal(f.q('.contacts-shared-heading h2').textContent, '扫描二维码');
        assert(f.q('.contacts-send-scanner .contacts-scanner-frame svg'));
        assert(!f.q('.contacts-shared-sheet [data-contact-command="cancel"]'));
        const torch = f.q('.contacts-send-torch');
        assert.equal(torch.getAttribute('aria-pressed'), 'false');
        f.click('.contacts-send-torch');
        assert.equal(f.q('.contacts-send-torch').getAttribute('aria-pressed'), 'true');
        f.click('.contacts-shared-heading button[data-contact-dismiss]');
        assert(!f.q('.contacts-send-scanner'));
        assert.equal(f.q('.wallet-send-recipient-summary .wallet-amount').textContent, '10 XLM');
        f.clean();
        const scan = await fixture('mobile-send.html', '?lang=zh&amount=10');
        scan.action('to-recipient');
        scan.action('scan');
        await sleep(1450);
        assert(!scan.q('.contacts-send-scanner'));
        assert(scan.q('#wallet-send-destination').value.startsWith('G'));
        assert.equal(scan.q('#wallet-send-memo-type').value, 'id');
        assert.equal(scan.q('#wallet-send-memo').value, '20261130');
        assert.equal(scan.q('.wallet-send-recipient-summary .wallet-amount').textContent, '10 XLM');
        scan.clean();
        for (const scenario of ['camera-denied', 'scan-invalid']) {
            const failed = await fixture('mobile-send.html', `?amount=10&scenario=${scenario}`);
            failed.action('to-recipient');
            failed.action('scan');
            await sleep(scenario === 'camera-denied' ? 300 : 1450);
            assert(failed.q('.contacts-scan-status'));
            assert(failed.q('[data-contact-command="retry"]'));
            failed.clean();
        }
    });
    await test('W28/W29 payment summary avoids duplicating party and issuer addresses', async () => {
        const f = await fixture('mobile-send.html', '?lang=zh&asset=usdc&amount=10');
        const W = f.w.FresnicaWallet;
        const asset = W.asset('usdc');
        const recipient = W.S.contacts()[0];
        f.action('to-recipient');
        f.input('#wallet-send-destination', recipient.address);
        f.action('to-review');
        await sleep(280);
        assert(f.q('.wallet-send-review-summary .lucide-circle-dollar-sign'));
        const issuer = f.q('.wallet-send-review-summary .wallet-claim-issuer');
        assert.equal(issuer.textContent, W.short(asset.issuer));
        assert.equal(issuer.title, asset.issuer);
        const from = f.q('[data-wallet-action="review-source"]');
        const to = f.q('[data-wallet-action="review-participant"]');
        assert.equal(from.querySelector('b').textContent, W.accountName());
        assert.equal(to.querySelector('b').textContent, recipient.name);
        assert.equal(from.querySelector('code').textContent, W.short(W.account().address));
        assert.equal(to.querySelector('code').textContent, W.short(recipient.address));
        assert(f.text().includes('0.00001 XLM'));
        const details = f.q('.wallet-send-review-details');
        assert(!details.open);
        assert.equal(from.querySelector('code').title, W.account().address);
        assert.equal(to.querySelector('code').title, recipient.address);
        assert(!details.querySelector('.wallet-address'));
        assert(!details.textContent.includes(W.account().address));
        assert(!details.textContent.includes(recipient.address));
        assert(!details.textContent.includes(asset.issuer));
        assert(details.textContent.includes('到期时间'));
        assert(details.textContent.includes('Payment'));
        f.click('.wallet-send-review-details summary');
        assert(details.open);
        f.action('review-participant');
        assert(f.q('.wallet-sheet [data-wallet-action="copy"]'));
        assert(f.q('.wallet-sheet [data-wallet-action="share"]'));
        assert(!f.q('.wallet-sheet [data-wallet-action="edit"]'));
        f.click('.wallet-sheet [data-wallet-dismiss]');
        assert(f.q('[data-wallet-slide]'));
        f.clean();
    });
    await test('W25-W30 preserve the issuer in summaries and simplify Send authorization', async () => {
        const f = await fixture('mobile-send.html', '?lang=zh&asset=usdc&amount=10');
        const W = f.w.FresnicaWallet;
        const asset = W.asset('usdc');
        const recipient = W.S.contacts()[0];
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        const checkSummary = (selector) => {
            const summary = f.q(selector);
            assert(summary.classList.contains('wallet-send-summary'));
            assert.equal(f.w.getComputedStyle(summary).gridTemplateColumns, '36px minmax(0, max-content)');
            assert.equal(f.w.getComputedStyle(summary.firstElementChild).width, '36px');
            assert.equal(f.w.getComputedStyle(summary.querySelector('.wallet-amount')).whiteSpace, 'nowrap');
            assert.equal(f.w.getComputedStyle(summary.querySelector('.wallet-send-issuer')).gridColumn, '1 / -1');
        };
        const checkIssuer = (selector) => {
            const row = f.q(selector);
            assert(row, selector);
            assert.equal(row.textContent, W.short(asset.issuer));
            assert.equal(row.title, asset.issuer);
        };
        assert(!f.q('.wallet-send-amount-box .wallet-send-issuer'));
        f.action('to-recipient');
        checkSummary('.wallet-send-recipient-summary');
        checkIssuer('.wallet-send-recipient-summary > .wallet-amount + .wallet-send-issuer');
        f.action('contacts');
        checkIssuer('.wallet-send-recipient-summary > .wallet-send-issuer');
        f.click('.contacts-shared-heading button[data-contact-dismiss]');
        f.action('scan');
        checkIssuer('.wallet-send-recipient-summary > .wallet-send-issuer');
        f.click('.contacts-shared-heading button[data-contact-dismiss]');
        f.input('#wallet-send-destination', recipient.address);
        f.action('to-review');
        await sleep(280);
        checkSummary('.wallet-send-review-summary');
        checkIssuer('.wallet-send-review-summary > .wallet-amount + .wallet-send-issuer');
        f.slide();
        assert.equal(f.q('#flow-auth-title').textContent, '输入应用口令');
        assert.equal(f.w.document.querySelectorAll('[data-auth-close]').length, 1);
        assert(!f.q('[data-auth-form] label'));
        assert(!f.q('.flow-sheet .flow-copy'));
        assert.equal(f.q('#flow-auth-passphrase').getAttribute('aria-label'), '应用口令');
        checkIssuer('.wallet-send-review-summary > .wallet-send-issuer');
        f.click('[data-auth-close]');
        assert(!f.q('[data-auth-form]'));
        f.slide();
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
        await sleep(60);
        assert(f.q('.wallet-result-send.wallet-result-submitted'));
        assert(f.q('.wallet-send-result-summary .lucide-circle-dollar-sign'));
        checkSummary('.wallet-send-result-summary');
        checkIssuer('.wallet-send-result-summary > .wallet-amount + .wallet-send-issuer');
        const receiver = f.q('[data-wallet-action="result-participant"] code');
        assert.equal(receiver.textContent, W.short(recipient.address));
        assert.equal(receiver.title, recipient.address);
        const details = f.q('.wallet-market-review-details');
        assert(!details.open);
        assert(details.textContent.includes(W.recordHash));
        f.click('.wallet-market-review-details summary');
        assert(details.open);
        f.clean();
        for (const scenario of ['wrong-passphrase', 'uncertain', 'rejected']) {
            const result = await fixture('mobile-send.html', `?amount=10&scenario=${scenario}`);
            result.action('to-recipient');
            result.input('#wallet-send-destination', result.w.FresnicaWallet.issuerA);
            result.action('to-review');
            await sleep(280);
            result.slide();
            result.input('#flow-auth-passphrase', 'local fixture phrase');
            result
                .q('[data-auth-form]')
                .dispatchEvent(new result.w.Event('submit', { bubbles: true, cancelable: true }));
            await sleep(60);
            if (scenario === 'wrong-passphrase') {
                assert(result.q('#flow-auth-error').textContent);
                assert(result.q('#flow-auth-passphrase').getAttribute('aria-invalid'));
                assert(result.q('[data-auth-form]'));
            } else {
                assert(result.q(`.wallet-result-send.wallet-result-${scenario}`));
                assert(result.q('.wallet-result-send .wallet-note').textContent);
                assert(!result.q('[data-wallet-action="result-participant"]'));
                assert(!result.q('.wallet-market-review-details').open);
            }
            result.clean();
        }
    });
    await test('Send read-only gate and account context invalidation', async () => {
        const readonly = await fixture('mobile-send.html', '?scenario=readonly');
        assert(!readonly.q('#wallet-send-amount'));
        const accounts = readonly.w.FresnicaPreviewState.accounts().map((a) =>
            a.id === 'demo-2' ? { ...a, type: 'watch-only', canSign: false, recoveryKind: null } : a
        );
        readonly.clean();
        for (const view of ['accounts', 'account-details', 'recovery', 'account-recovery']) {
            const management = await fixture(
                'mobile-settings-detail.html',
                `?view=${view}&account=demo-2`,
                { accounts, 'active-account': 'demo-1', session: { revision: 7 } },
                { hostScripts: true }
            );
            try {
                assert(management.w.FresnicaAccountsFlowActive || management.w.FresnicaSecurityFlowActive);
                assert.equal(management.w.FresnicaPreviewState.activeAccount().id, 'demo-1', view);
                assert.equal(management.w.FresnicaPreviewState.session().revision, 7, view);
                assert.equal(management.w.FresnicaWallet.capabilities().canSign, true, view);
            } finally {
                management.clean();
            }
        }
        for (const file of ['mobile-send.html', 'mobile-manage-assets.html', 'mobile-demo-1-1.html']) {
            const destination = await fixture(
                file,
                '?account=demo-2',
                { 'active-account': 'demo-1' },
                { hostScripts: true }
            );
            try {
                assert.equal(destination.w.FresnicaPreviewState.activeAccount().id, 'demo-2', file);
                assert.equal(destination.w.FresnicaWallet.account().id, 'demo-2', file);
                assert.equal(destination.w.FresnicaWallet.capabilities().canSign, true, file);
            } finally {
                destination.clean();
            }
        }
        const f = await fixture('mobile-send.html');
        f.input('#wallet-send-amount', '1');
        f.action('to-recipient');
        f.input('#wallet-send-destination', f.w.FresnicaWallet.issuerB);
        f.action('to-review');
        await sleep(280);
        f.slide();
        f.w.FresnicaPreviewState.setNetwork('testnet');
        assert(!f.q('[data-auth-form]'));
        assert(f.q('#wallet-send-amount'));
        f.clean();
    });
    await test('The shared authorization slider has no track outline but retains the thumb and keyboard focus ring', async () => {
        const css = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        const tracks = [...css.matchAll(/\.home11-phone \.wallet-slide \{([^}]+)\}/g)];
        assert.equal(tracks.length, 2);
        for (const [, track] of tracks) assert(!/(?:^|\n)\s*(?:box-shadow|outline|border):/.test(track));
        assert(!css.includes('--wallet-slide-track-outline'));
        assert.match(css, /border: 1px solid var\(--wallet-slide-thumb-outline\)/);
        assert.match(css, /\.wallet-slide input:focus-visible \{\s+outline: 2px solid/);
    });
    await test('Trustline add review requires inline phrase and persists only local asset', async () => {
        const f = await fixture(
            'mobile-manage-assets.html',
            '?action=add&asset=EURC&issuer=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C'
        );
        await sleep(280);
        assert(f.q('#wallet-trustline-passphrase'));
        f.slide();
        assert(!f.q('.wallet-result'));
        f.input('#wallet-trustline-passphrase', 'local fixture phrase');
        f.slide();
        await sleep(250);
        assert(f.q('.wallet-result-submitted'));
        assert(f.w.FresnicaWallet.asset('eurc'));
        f.action('home');
        assert.equal(f.navigations.at(-1).file, 'mobile-demo-1-1.html');
        f.clean();
    });
    await test('Manage assets, order and contact review markers follow real stages, not the incoming audit ID', async () => {
        const manage = await fixture('mobile-manage-assets.html', '?audit=W10');
        assert.equal(manage.q('[data-review-stage]').dataset.reviewStage, 'W10');
        manage.action('cancel-limit');
        assert.equal(manage.q('[data-review-stage]').dataset.reviewStage, 'W09');
        manage.clean();

        const trustline = await fixture(
            'mobile-manage-assets.html',
            '?audit=W12&action=add&asset=EURC&issuer=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C'
        );
        await sleep(280);
        assert.equal(trustline.q('[data-review-stage]').dataset.reviewStage, 'W11');
        assert(!trustline.q('.wallet-result'));
        trustline.input('#wallet-trustline-passphrase', 'local fixture phrase');
        trustline.slide();
        await sleep(250);
        assert.equal(trustline.q('[data-review-stage]').dataset.reviewStage, 'W12');
        trustline.clean();

        const order = await fixture('mobile-markets.html', '?audit=W18');
        assert(order.q('[data-review-surface="W18"] #wallet-order-amount'));
        assert(!order.q('[data-review-surface="W21"]'));
        order.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        assert.equal(order.q('[data-review-stage]').dataset.reviewStage, 'W17');
        order.clean();

        const contact = await fixture(
            'mobile-settings-detail.html',
            '?view=contact-details&contact=contact-exchange&audit=W48',
            {},
            { hostScripts: true }
        );
        assert(contact.q('[data-review-stage="W47"] #contact-name'));
        assert(contact.q('[data-review-surface="W48"] [data-contact-command="keep"]'));
        contact.click('[data-contact-command="keep"]');
        assert(!contact.q('[data-review-surface="W48"]'));
        assert(contact.w.FresnicaPreviewState.contacts().some((person) => person.id === 'contact-exchange'));
        contact.clean();
    });
    await test('Trustline limit floor and nonzero removal gates', async () => {
        const f = await fixture('mobile-manage-assets.html');
        f.click('[data-wallet-action="limit"][data-asset="usdc"]');
        f.input('#wallet-limit', '1');
        f.action('review-limit');
        assert(f.q('#wallet-limit'));
        assert(!f.q('#wallet-trustline-passphrase'));
        f.action('cancel-limit');
        f.click('[data-wallet-action="remove"][data-asset="usdc"]');
        assert(!f.q('#wallet-trustline-passphrase'));
        f.clean();
    });
    await test('W01 keeps the read-only label beside the name and lengthens only the Home address', async () => {
        const name = 'SuperWallet Long Name for Review';
        const address = 'GA52TUG4YSKW5BIEGSTHK7O2IHE25HUVZQDAUPRWBI55KMTWUT7BC6ZD';
        const accounts = [
            {
                id: 'long-home-name',
                name,
                address,
                networkId: 'mainnet',
                active: true,
                canSign: true,
            },
        ];
        for (const [lang, badge] of [
            ['en', 'Read-only'],
            ['zh', '只读'],
            ['zh-TW', '唯讀'],
        ]) {
            const f = await fixture('mobile-demo-1-1.html', `?scenario=readonly&lang=${lang}`, { accounts });
            const row = f.q('.home11-wallet-name-row');
            assert.equal(row.querySelector('.home11-wallet-name').textContent, name);
            assert.equal(row.querySelector('.home11-wallet-name').title, name);
            assert.equal(row.querySelector('.wallet-account-kind').textContent, badge);
            const shown = f.q('.home11-wallet-address');
            assert.equal(shown.textContent, 'GA52TUG4YS…TWUT7BC6ZD');
            assert.equal(shown.title, address);
            assert.equal(f.w.FresnicaWallet.short(address), 'GA52TUG…T7BC6ZD');
            f.clean();
        }
    });
    await test('Home original asset presentation, native reserve, contract validation and issuer warning', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?lang=en');
        assert.equal(f.q('.home11-category-trigger').textContent, 'Assets');
        assert.equal(f.q('.phone-asset-add').textContent, 'Add');
        assert(f.q('.wallet-native-pinned .stellar-xlm-logo'));
        assert.equal(f.q('.wallet-native-amount').textContent, '546,213.0231432');
        assert.equal(f.q('.wallet-native-identity small').textContent, 'stellar.org');
        assert(f.q('.wallet-reserve-row').textContent.includes('Reserved'));
        assert(!f.q('.wallet-reserve-row small'));
        assert(f.q('[data-asset="usdc"] .lucide-circle-dollar-sign'));
        assert(f.q('[data-asset="aqua"] .lucide-waves-horizontal'));
        assert.equal(f.q('[data-asset="usdc"] > strong').textContent, '250.00');
        assert.equal(f.q('[data-asset="aqua"] > strong').textContent, '860.00');
        assert(!f.q('.phone-list [data-wallet-action="orders"]'));
        assert(!f.q('.wallet-home-category').textContent.includes('Liquidity-pool positions'));
        f.action('category');
        assert(f.q('[data-category="contracts"]'));
        assert(f.q('[data-category="claimable"]'));
        assert(f.q('[data-category="pools"]'));
        f.action('orders');
        assert.equal(f.navigations.at(-1).file, 'mobile-markets.html');
        assert.equal(f.navigations.at(-1).params.view, 'orders');
        f.click('[data-wallet-action="asset"][data-asset="usdc"]');
        f.action('copy-issuer');
        assert(f.q('[data-issuer-warning]').textContent.length > 20);
        f.w.FresnicaWallet.closeSheet();
        f.w.FresnicaHome.setCategory('contracts');
        assert(f.q('[data-wallet-action="track-contract"]').disabled);
        f.input('#wallet-contract-id', f.w.FresnicaWallet.contractId);
        f.action('track-contract');
        assert.equal(f.w.FresnicaPreviewState.trackedAssets().length, 1);
        f.input('#wallet-contract-id', f.w.FresnicaWallet.contractId);
        f.action('track-contract');
        assert.equal(f.w.FresnicaPreviewState.trackedAssets().length, 1);
        f.clean();
    });
    await test('Tracked contract shows shortened ID, refresh and full-address removal menu', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=contracts&lang=zh');
        const id = f.w.FresnicaWallet.contractId;
        const track = f.q('.wallet-contract-track');
        assert(track.querySelector('#wallet-contract-id'));
        assert(track.querySelector('[data-wallet-action="track-contract"]'));
        f.input('#wallet-contract-id', id);
        f.action('track-contract');
        assert(f.q('.wallet-contract-record').textContent.includes(f.w.FresnicaWallet.short(id)));
        assert(!f.q('.wallet-contract-record').textContent.includes(id));
        assert(!f.q('.wallet-contract-record [data-wallet-action="remove-contract"]'));
        assert(f.q('[data-wallet-action="refresh-contract"] svg'));
        f.action('refresh-contract');
        await sleep(310);
        assert(f.q('.wallet-contract-record').textContent.includes('fUSD'));
        assert(f.q('.wallet-contract-balance').textContent.includes('125'));
        f.action('contract-more');
        assert(f.q('.wallet-sheet-body').textContent.includes(id));
        f.action('remove-contract');
        assert.equal(f.w.FresnicaPreviewState.trackedAssets().length, 0);
        assert(!f.q('.wallet-contract-record'));
        assert(!f.q('.wallet-overlay'));
        f.clean();
    });
    await test('Swap quote invalidation, explicit review, independent auth, result and Explorer', async () => {
        const f = await fixture('mobile-swap.html');
        assert(!f.q('.wallet-account-card'));
        f.input('#wallet-swap-pay', '100');
        f.action('quote');
        await sleep(280);
        assert(f.q('[data-wallet-action="review"]'));
        f.input('#wallet-swap-pay', '101');
        assert(!f.q('[data-wallet-quote]'));
        f.action('quote');
        await sleep(280);
        f.action('review');
        const review = f.q('.wallet-swap-review-summary');
        const W = f.w.FresnicaWallet;
        const amounts = review.querySelectorAll('.wallet-amount');
        assert.equal(amounts[0].textContent, '101 XLM');
        assert.equal(amounts[1].textContent, '30.3 USDC');
        assert.equal(review.querySelectorAll('.wallet-claim-asset-icon').length, 2);
        assert.equal(review.querySelector('.wallet-send-issuer').textContent, 'stellar.org');
        const reviewDetails = f.q('.wallet-swap-review-details');
        assert(!reviewDetails.open);
        assert.equal(reviewDetails.textContent.split(W.account().address).length, 2);
        assert(!reviewDetails.textContent.includes(W.asset('usdc').issuer));
        assert.equal(review.querySelectorAll('.wallet-send-issuer').length, 2);
        assert(reviewDetails.textContent.includes('XLM → USDC'));
        assert(f.text().includes('30.1485 USDC'));
        assert(f.text().includes('0.5%'));
        assert(f.text().includes('0.00001 XLM'));
        assert(!f.text().includes(W.t('swap.execution.safePreview')));
        assert(!f.q('[data-wallet-action="pending-activity"]'));
        assert(f.text().includes(W.t('swap.execution.authorizationNotice')));
        assert(f.q('[data-wallet-action="requote"]'));
        f.slide();
        assert.equal(f.w.document.querySelectorAll('[data-auth-close]').length, 1);
        assert(!f.q('[data-auth-form] label'));
        assert(!f.q('.flow-sheet .flow-copy'));
        assert.equal(f.q('#flow-auth-title').textContent, 'Enter App Passphrase');
        assert.equal(f.q('#flow-auth-passphrase').type, 'password');
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.click('.flow-auth-toggle');
        assert.equal(f.q('#flow-auth-passphrase').type, 'text');
        f.click('.flow-auth-toggle');
        assert.equal(f.q('#flow-auth-passphrase').type, 'password');
        f.click('[data-auth-close]');
        assert(!f.q('[data-auth-form]'));
        assert(f.q('.wallet-swap-review-summary'));
        assert.equal(W.get('activity', []).length, 0);
        f.slide();
        assert.equal(f.q('#flow-auth-passphrase').value, '');
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
        await sleep(50);
        assert(f.q('.wallet-result-swap.wallet-result-submitted'));
        assert(!f.q('.wallet-account-card'));
        assert(!f.text().includes(W.account().address));
        const resultAmounts = f.w.document.querySelectorAll('.wallet-swap-result-summary .wallet-amount');
        assert.equal(resultAmounts[0].textContent, '−101 XLM');
        assert.equal(resultAmounts[1].textContent, '+30.3 USDC');
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        for (const amount of resultAmounts) {
            assert.equal(f.w.getComputedStyle(amount.querySelector('small')).fontSize, '12px');
        }
        assert(f.q('.wallet-swap-result-summary .stellar-xlm-logo'));
        const identities = [...f.w.document.querySelectorAll('.wallet-swap-result-summary .wallet-send-issuer')];
        assert.equal(identities.length, 2);
        assert.equal(identities[0].title, 'stellar.org');
        assert.equal(identities[1].title, W.asset('usdc').issuer);
        assert(!f.q('.wallet-swap-history-record'));
        const details = f.q('.wallet-swap-result-details');
        assert(!details.open);
        assert(details.querySelector('[data-wallet-action="copy-hash"]'));
        assert(details.querySelector('[data-wallet-action="explorer"]'));
        details.open = true;
        f.action('explorer');
        await sleep();
        assert(f.externals[0].includes('/tx/'));
        assert.equal(f.navigations.length, 0);
        const record = W.get('activity', [])[0];
        assert.equal(record.sentIssuer, '');
        assert.equal(record.issuer, W.asset('usdc').issuer);
        f.clean();
    });
    await test('W41 unsigned amounts for unconfirmed and failed swaps', async () => {
        for (const scenario of ['uncertain', 'rejected']) {
            const f = await fixture('mobile-swap.html', `?asset=usdc&scenario=${scenario}`);
            f.input('#wallet-swap-pay', '25');
            f.action('quote');
            await sleep(280);
            f.action('review');
            f.slide();
            f.input('#flow-auth-passphrase', 'local fixture phrase');
            f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
            await sleep(50);
            assert(f.q(`.wallet-result-swap.wallet-result-${scenario}`));
            assert(!f.q('.wallet-account-card'));
            const summary = f.q('.wallet-swap-result-summary');
            const amounts = summary.querySelectorAll('.wallet-amount');
            assert.equal(amounts[0].textContent, '25 USDC');
            assert.equal(amounts[1].textContent, '83.3333333 XLM');
            assert(summary.textContent.includes('Requested pay'));
            assert(summary.textContent.includes('Estimated receive'));
            assert(f.q('.wallet-swap-result-details'));
            f.clean();
        }
    });
    await test('W40 incorrect passphrase clears and masks the input without authorizing', async () => {
        const f = await fixture('mobile-swap.html', '?asset=usdc&scenario=wrong-passphrase&lang=zh');
        const W = f.w.FresnicaWallet;
        f.input('#wallet-swap-pay', '25');
        f.action('quote');
        await sleep(280);
        f.action('review');
        f.slide();
        assert.equal(f.q('#flow-auth-title').textContent, '输入应用口令');
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.click('.flow-auth-toggle');
        f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
        await sleep(50);
        assert(f.q('#flow-auth-error').textContent);
        assert.equal(f.q('#flow-auth-passphrase').value, '');
        assert.equal(f.q('#flow-auth-passphrase').type, 'password');
        assert.equal(f.q('.flow-auth-toggle').getAttribute('aria-pressed'), 'false');
        assert.equal(W.get('activity', []).length, 0);
        f.click('[data-auth-close]');
        assert(f.q('.wallet-swap-review-summary'));
        f.clean();
    });
    await test('W39 exact receive review preserves maximum pay and asset identity without inline history', async () => {
        const f = await fixture('mobile-swap.html', '?asset=usdc&lang=zh');
        const W = f.w.FresnicaWallet;
        W.set('activity', [
            W.swapActivity({
                id: 'confirmed-review-history',
                pay: '10',
                receive: '3',
                source: 'XLM',
                sourceIssuer: '',
                destination: 'USDC',
                destinationIssuer: W.issuerA,
                status: 'confirmed',
                time: new Date().toISOString(),
            }),
        ]);
        f.input('#wallet-swap-receive', '100');
        f.action('quote');
        await sleep(280);
        f.action('review');
        const summary = f.q('.wallet-swap-review-summary');
        const amounts = summary.querySelectorAll('.wallet-amount');
        assert.equal(amounts[0].textContent, '30 USDC');
        assert.equal(amounts[1].textContent, '100 XLM');
        assert(f.text().includes(W.t('swap.preview.maxSend')));
        assert(f.text().includes('30.15 USDC'));
        assert(!f.q('.wallet-swap-review-details').textContent.includes(W.asset('usdc').issuer));
        assert.equal(summary.querySelector('.wallet-send-issuer').title, W.asset('usdc').issuer);
        assert(!f.q('.wallet-swap-history-record'));
        assert(!f.q('[data-wallet-action="pending-activity"]'));
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        for (const line of summary.querySelectorAll('.wallet-swap-summary-line')) {
            assert.equal(f.w.getComputedStyle(line).display, 'flex');
            assert.equal(f.w.getComputedStyle(line).flexWrap, 'nowrap');
            assert.equal(f.w.getComputedStyle(line.querySelector('.wallet-amount')).whiteSpace, 'nowrap');
        }
        f.clean();
    });
    await test('W39 blocker and legacy history links open Activity rather than Swap history', async () => {
        const f = await fixture('mobile-swap.html', '?scenario=pending&lang=zh');
        const W = f.w.FresnicaWallet;
        f.input('#wallet-swap-pay', '25');
        f.action('quote');
        await sleep(280);
        f.action('review');
        assert(!f.q('.wallet-swap-review-summary'));
        assert.equal(f.text().split(W.t('swap.error.pending')).length, 2);
        assert(!f.q('[data-wallet-action="history"]'));
        f.action('pending-activity');
        assert.equal(f.navigations[0].file, 'mobile-transaction-details.html');
        assert.equal(f.navigations[0].params.tx, 'pending-swap');
        f.clean();
        for (const scenario of ['ready', 'pending']) {
            const old = await fixture('mobile-swap.html', '?view=history&scenario=' + scenario);
            assert.equal(
                old.navigations[0].file,
                scenario === 'pending' ? 'mobile-transaction-details.html' : 'mobile-activity.html'
            );
            assert.equal(old.w.FresnicaWallet.get('activity', []).length, 0);
            old.clean();
        }
    });
    await test('W45 checks only the original swap record and migrates older data without duplicates', async () => {
        const legacy = {
            id: 'legacy-pending',
            hash: 'original-hash',
            pay: '100',
            receive: '15',
            source: 'XLM',
            sourceIssuer: '',
            destination: 'USDC',
            destinationIssuer: 'original-issuer',
            status: 'uncertain',
            time: new Date().toISOString(),
        };
        const other = { ...legacy, id: 'second-pending', hash: 'second-hash' };
        const key = 'wallet:mainnet:demo-1:';
        const seed = {
            [key + 'swap-history']: [legacy, other],
            [key + 'activity']: [{ id: legacy.id, family: 'swaps', status: 'uncertain' }],
        };
        const f = await fixture('mobile-transaction-details.html', '?tx=legacy-pending&lang=zh', seed);
        const W = f.w.FresnicaWallet;
        assert.equal(W.get('activity', []).length, 2);
        assert.equal(W.get('swap-history', []).length, 0);
        assert.equal(f.q('[data-status="uncertain"]').dataset.status, 'uncertain');
        assert(f.text().includes('original-hash'));
        f.action('check-swap');
        assert(f.q('[data-wallet-action="check-swap"]').disabled);
        await sleep(330);
        const updated = W.get('activity', []);
        assert.equal(updated.length, 2);
        assert.equal(updated.find((row) => row.id === legacy.id).status, 'submitted');
        assert.equal(updated.find((row) => row.id === legacy.id).hash, 'original-hash');
        assert.equal(updated.find((row) => row.id === legacy.id).issuer, 'original-issuer');
        assert.equal(updated.find((row) => row.id === other.id).status, 'uncertain');
        assert(!f.q('[data-wallet-action="check-swap"]'));
        assert(f.q('[data-status="submitted"]'));
        f.clean();
        const failed = await fixture(
            'mobile-transaction-details.html',
            '?tx=pending-swap&scenario=reconcile-error&review=swap-check-example&lang=zh',
            seed
        );
        failed.action('check-swap');
        await sleep(330);
        assert(failed.text().includes('暂时无法核查这笔交易'));
        assert.equal(failed.w.FresnicaWallet.get('activity', [])[0].status, 'uncertain');
        assert.deepEqual(
            JSON.parse(failed.w.localStorage.getItem('fresnica-flow-20261130:' + key + 'activity')),
            seed[key + 'activity']
        );
        failed.clean();
    });
    await test('Shared wallet search fields place the search icon inside the input', async () => {
        for (const [file, open, selector, clear] of [
            ['mobile-demo-1-1.html', (f) => f.action('add-asset'), '[data-directory-search]', false],
            ['mobile-send.html', (f) => f.action('choose-asset'), '[data-wallet-asset-search]', true],
            [
                'mobile-activity.html',
                (f) => {
                    f.action('filters');
                    f.click('[data-filter-select="asset"]');
                },
                '[data-filter-search]',
                false,
            ],
        ]) {
            const f = await fixture(file);
            open(f);
            const input = f.q(selector);
            assert(input, selector);
            const search = input.closest('.wallet-search');
            assert(search, selector);
            const icon = search.querySelector(':scope > svg.wallet-icon');
            assert(icon, selector);
            const style = f.w.document.createElement('style');
            style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
            f.w.document.head.append(style);
            assert.equal(f.w.getComputedStyle(search).position, 'relative', selector);
            assert.equal(f.w.getComputedStyle(icon).position, 'absolute', selector);
            assert.equal(f.w.getComputedStyle(icon).pointerEvents, 'none', selector);
            if (clear)
                assert.equal(
                    f.w.getComputedStyle(search.querySelector(':scope > .wallet-icon-button')).position,
                    'absolute',
                    selector
                );
            f.clean();
        }
    });
    await test('Activity search field contains its icons without an account switcher', async () => {
        const f = await fixture('mobile-activity.html');
        assert(!f.q('.wallet-activity-account'));
        assert(!f.q('.wallet-page-scroll [data-wallet-action="account"]'));
        const search = f.q('.wallet-activity-search');
        const input = f.q('#wallet-activity-search');
        const clear = f.q('[data-wallet-action="clear-search"]');
        assert.equal(input.parentElement, search);
        const hint = f.w.FresnicaWallet.t('activity.searchHint');
        assert.equal(input.getAttribute('aria-description'), hint);
        assert(!f.q('.wallet-page-scroll').textContent.includes(hint));
        assert.equal(clear.parentElement, search);
        assert(search.querySelector(':scope > svg.wallet-icon'));
        assert(clear.hidden);
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        assert.equal(f.w.getComputedStyle(search).position, 'relative');
        assert.equal(f.w.getComputedStyle(search.querySelector('svg')).position, 'absolute');
        assert.equal(f.w.getComputedStyle(clear).position, 'absolute');
        f.input('#wallet-activity-search', 'USDC');
        assert(!clear.hidden);
        f.action('clear-search');
        assert.equal(f.q('#wallet-activity-search').value, '');
        assert(f.q('[data-wallet-action="clear-search"]').hidden);
        f.clean();
    });
    await test('W43 activity lists signed amounts and neutral success status without issuer addresses', async () => {
        const f = await fixture('mobile-activity.html', '?lang=zh');
        const W = f.w.FresnicaWallet;
        const received = f.q('[data-tx="received-usdc"]');
        const sent = f.q('[data-tx="sent-xlm"]');
        const swapped = f.q('[data-tx="swapped-xlm"]');
        assert.equal(received.querySelector('.wallet-activity-amount').textContent, '+250');
        assert(received.querySelector('.wallet-activity-amount').classList.contains('is-positive'));
        assert.equal(sent.querySelector('.wallet-activity-amount').textContent, '−45');
        assert(!sent.querySelector('.wallet-activity-amount').classList.contains('is-positive'));
        assert(!swapped.querySelector('.wallet-activity-copy small').textContent.includes('XLM'));
        assert(!swapped.querySelector('.wallet-activity-copy small').textContent.includes('USDC'));
        const amounts = [...swapped.querySelectorAll('.wallet-activity-amount')];
        assert.deepEqual(
            amounts.map((node) => node.textContent),
            ['−150 XLM', '+22.5 USDC']
        );
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        const swapAmounts = swapped.querySelector('.wallet-activity-swap-amounts');
        assert.equal(swapAmounts.querySelectorAll('.wallet-activity-amount').length, 2);
        assert.equal(swapAmounts.querySelector('.wallet-activity-swap-divider').textContent, '/');
        assert.equal(f.w.getComputedStyle(swapAmounts).display, 'flex');
        assert.equal(f.w.getComputedStyle(swapAmounts).whiteSpace, 'nowrap');
        assert.equal(f.w.getComputedStyle(swapAmounts.querySelector('.wallet-activity-unit')).fontSize, '10px');
        for (const row of [received, sent, swapped]) {
            const value = row.querySelector('.wallet-activity-value');
            assert.equal(value.children.length, 2);
            assert(value.lastElementChild.classList.contains('wallet-activity-status'));
            assert.equal(row.querySelector('.wallet-activity-status').textContent, '成功');
            assert.equal(row.querySelector('.wallet-activity-status').dataset.status, 'submitted');
            assert(!row.textContent.includes(W.issuerA));
            assert(!row.textContent.includes(W.short(W.issuerA)));
        }
        f.clean();
    });
    await test('W44 filter choices return using the header and preserve uncommitted selection', async () => {
        const f = await fixture('mobile-activity.html', '?lang=zh');
        f.action('filters');
        assert(f.q('[data-activity-filter-back]').hidden);
        const dust = f.q('[data-filter-toggle="hideDust"]').closest('label');
        const hidden = f.q('[data-filter-toggle="showHidden"]').closest('label');
        assert.equal(dust.nextElementSibling.textContent, f.w.FresnicaWallet.t('activity.filters.dustHint'));
        assert.equal(dust.nextElementSibling.nextElementSibling, hidden);
        f.input('[data-filter-quantity="minQuantity"]', '45');
        f.click('[data-filter-select="type"]');
        assert(!f.q('[data-activity-filter-back]').hidden);
        assert(!f.q('[data-wallet-action="return-filters"]'));
        assert.equal(f.w.document.querySelectorAll('[data-filter-choice]').length, 9);
        f.click('[data-activity-filter-back]');
        assert(f.q('[data-activity-filter-back]').hidden);
        assert.equal(f.q('[data-filter-quantity="minQuantity"]').value, '45');
        f.click('[data-filter-select="asset"]');
        assert(f.q('[data-filter-search]'));
        f.click('[data-activity-filter-back]');
        assert.equal(f.q('[data-filter-quantity="minQuantity"]').value, '45');
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        f.action('filters');
        assert.equal(f.q('[data-filter-quantity="minQuantity"]').value, '');
        f.clean();
    });
    await test('W44 asset choices show only the recorded unambiguous issuer and preserve code filtering', async () => {
        const issuerA = 'GBHWA4MCSOSLLRWX5D4QUGZMHVHF64EBSKR3JROW474ASGRLHRGV4VA6';
        const issuerB = 'GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS';
        const records = [
            ['USDC', issuerB],
            ['CUSTOMASSET1', issuerB],
            ['UNKNOWN', 'not-an-account'],
        ].map(([code, issuer], index) => ({
            id: `w44-${index}`,
            code,
            issuer,
            time: new Date(Date.now() - index).toISOString(),
            family: 'payments',
            status: 'submitted',
            direction: 'incoming',
            amount: '200',
        }));
        const f = await fixture('mobile-activity.html', '?lang=zh', { 'wallet:mainnet:demo-1:activity': records });
        const W = f.w.FresnicaWallet;
        assert.equal(W.issuerA, issuerA);
        f.action('filters');
        f.input('[data-filter-quantity="minQuantity"]', '45');
        f.click('[data-filter-select="asset"]');
        const choice = (key) => f.q(`[data-filter-name="asset"][data-filter-choice="${key}"]`);
        const copy = '.wallet-activity-filter-asset';
        for (const key of ['', 'XLM', 'USDC', 'UNKNOWN']) assert(!choice(key).querySelector(copy));
        assert.equal(choice('CUSTOMASSET1').querySelector(`${copy} small`).title, issuerB);
        assert.equal(choice('CUSTOMASSET1').querySelector(`${copy} small`).textContent, 'GBWH3D…VHWIBS');
        assert.equal(
            choice('CUSTOMASSET1').getAttribute('aria-label'),
            W.t('request.assetChoiceIssued', { code: 'CUSTOMASSET1', issuer: issuerB })
        );
        f.input('[data-filter-search]', 'custom');
        assert.equal(f.w.document.querySelectorAll('[data-filter-choice]').length, 1);
        choice('CUSTOMASSET1').click();
        assert.equal(f.q('[data-filter-quantity="minQuantity"]').value, '45');
        f.click('[data-filter-select="asset"]');
        assert(choice('CUSTOMASSET1').querySelector('svg'));
        f.click('[data-activity-filter-back]');
        f.action('apply-filters');
        assert.equal(f.w.document.querySelectorAll('.wallet-activity-row').length, 1);
        assert(f.q('[data-tx="w44-1"]'));
        f.clean();
    });
    await test('Activity load older uses the borderless quiet button in normal and filtered lists', async () => {
        const f = await fixture('mobile-activity.html');
        const button = () => f.q('[data-wallet-action="load-older"]');
        assert(button().classList.contains('wallet-button-quiet'));
        f.action('load-older');
        assert(f.q('[data-tx="received-xlm"]'));
        f.input('#wallet-activity-search', 'no-matching-activity');
        assert(button().classList.contains('wallet-button-quiet'));
        f.clean();
    });
    await test('Activity filter footer has only Apply and closing discards uncommitted changes', async () => {
        const f = await fixture('mobile-activity.html');
        f.action('filters');
        const footer = f.q('.wallet-overlay .wallet-sheet-body > .wallet-stack');
        assert(footer);
        assert.equal(footer.querySelectorAll('button').length, 1);
        assert.equal(footer.querySelector('button').dataset.walletAction, 'apply-filters');
        assert(!f.q('[data-wallet-action="refresh-filters"]'));
        assert(!f.q('[data-wallet-action="cancel-filters"]'));
        f.input('[data-filter-quantity="minQuantity"]', '200');
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        assert(!f.q('.wallet-overlay'));
        assert(f.q('[data-tx="sent-xlm"]'));
        f.action('filters');
        assert.equal(f.q('[data-filter-quantity="minQuantity"]').value, '');
        f.clean();
    });
    await test('Activity independent filters and hidden assets use switches with unchanged draft semantics', async () => {
        const f = await fixture('mobile-activity.html');
        f.action('filters');
        const controls = [...f.w.document.querySelectorAll('[data-filter-toggle]')];
        assert.equal(controls.length, 3);
        assert(
            controls.every(
                (node) => node.getAttribute('role') === 'switch' && node.classList.contains('wallet-activity-switch')
            )
        );
        f.click('[data-filter-toggle="hideDust"]');
        f.click('[data-filter-toggle="showFailed"]');
        f.action('manage-hidden');
        const hidden = [...f.w.document.querySelectorAll('[data-filter-hidden]')];
        assert(hidden.length > 0);
        assert(hidden.every((node) => node.getAttribute('role') === 'switch'));
        f.click('[data-filter-hidden="USDC"]');
        f.action('apply-filters');
        f.action('filters');
        assert(!f.q('[data-filter-toggle="hideDust"]').checked);
        assert(f.q('[data-filter-toggle="showFailed"]').checked);
        f.action('manage-hidden');
        assert(f.q('[data-filter-hidden="USDC"]').checked);
        f.clean();
    });
    await test('Activity amount range keeps independent inclusive bounds in one row', async () => {
        const f = await fixture('mobile-activity.html', '?lang=zh');
        const min = '[data-filter-quantity="minQuantity"]';
        const max = '[data-filter-quantity="maxQuantity"]';
        f.action('filters');
        assert.equal(f.q(min).placeholder, '大于或等于');
        assert.equal(f.q(max).placeholder, '小于或等于');
        assert.equal(f.q(min).parentElement.parentElement, f.q(max).parentElement.parentElement);
        assert.equal(f.q(min).parentElement.parentElement.className, 'wallet-activity-amount-range');
        assert.equal(f.q(min).parentElement.textContent, '≥');
        assert.equal(f.q(max).parentElement.textContent, '≤');
        assert(!f.q('[data-filter-comparison]'));
        assert(!f.q('[data-filter-select="quantity"]'));
        f.q(max).focus();
        assert.equal(f.q(max).placeholder, '输入数量');
        f.input(max, '50.25');
        f.action('apply-filters');
        assert(f.q('[data-tx="sent-xlm"]'));
        assert(!f.q('[data-tx="received-usdc"]'));
        f.action('filters');
        assert.equal(f.q(max).value, '50.25');
        f.input(min, '45');
        f.input(max, '45');
        f.action('apply-filters');
        assert(f.q('[data-tx="sent-xlm"]'));
        assert(!f.q('[data-tx="received-usdc"]'));
        assert(!f.q('[data-tx="swapped-xlm"]'));
        assert.equal(f.q('[data-filter="minQuantity"]').textContent, '≥ 45');
        assert.equal(f.q('[data-filter="maxQuantity"]').textContent, '≤ 45');
        f.action('filters');
        f.input(min, '200');
        f.action('apply-filters');
        assert.equal(f.q(max).getAttribute('aria-invalid'), 'true');
        f.input(max, '');
        f.action('apply-filters');
        assert(f.q('[data-tx="received-usdc"]'));
        assert(!f.q('[data-tx="sent-xlm"]'));
        f.action('filters');
        f.input(min, 'invalid');
        f.action('apply-filters');
        assert.equal(f.q(min).getAttribute('aria-invalid'), 'true');
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        assert(!f.q('[data-tx="sent-xlm"]'));
        f.click('[data-filter="minQuantity"]');
        assert(f.q('[data-tx="sent-xlm"]'));
        assert(f.q('[data-tx="received-usdc"]'));
        assert(!f.q('[data-filter="minQuantity"]'));
        assert(!f.q('[data-filter="maxQuantity"]'));
        f.clean();
    });
    await test('Activity amount range retains the former single-bound saved filter', async () => {
        const f = await fixture('mobile-activity.html', '', {
            'wallet:mainnet:demo-1:activity-view': { filters: { comparison: 'at-most', quantity: '50' } },
        });
        assert(f.q('[data-tx="sent-xlm"]'));
        assert(!f.q('[data-tx="received-usdc"]'));
        f.action('filters');
        assert.equal(f.q('[data-filter-quantity="minQuantity"]').value, '');
        assert.equal(f.q('[data-filter-quantity="maxQuantity"]').value, '50');
        f.clean();
    });
    await test('Activity nine types, failed-type visibility override, search resets filters, Cancel discards', async () => {
        const f = await fixture('mobile-activity.html');
        f.action('filters');
        f.click('[data-filter-select="type"]');
        assert.equal(f.w.document.querySelectorAll('[data-filter-choice]').length, 9);
        f.click('[data-filter-choice="failed"]');
        f.action('apply-filters');
        assert(!f.q('[data-tx="received-usdc"]'));
        f.action('load-older');
        assert(f.q('[data-tx="failed-payment"]'));
        f.input('#wallet-activity-search', 'USDC');
        assert(f.q('[data-tx="received-usdc"]'));
        assert(!f.q('[data-filter="type"]'));
        f.action('filters');
        f.click('[data-filter-select="type"]');
        f.click('[data-filter-choice="offers"]');
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        assert(f.q('[data-tx="received-usdc"]'));
        f.clean();
    });
    await test('Activity operation families and unknown identifier', async () => {
        for (const tx of [
            'sent-xlm',
            'swapped-xlm',
            'trust-usdc',
            'offer-usdc',
            'pool-exit',
            'account-create',
            'contract-call',
        ]) {
            const f = await fixture('mobile-transaction-details.html', `?tx=${tx}`);
            assert(f.q('.wallet-detail-hero'));
            assert(!/\bactivity\./.test(f.text()));
            f.clean();
        }
        const missing = await fixture('mobile-transaction-details.html', '?tx=does-not-exist');
        assert(!missing.q('.wallet-detail-hero'));
        missing.clean();
    });
    await test('Operation details remove repeated amount and direction and color signed hero amounts', async () => {
        for (const [tx, sign, tone] of [
            ['received-usdc', '+', 'is-positive'],
            ['sent-xlm', '−', 'is-negative'],
        ]) {
            const f = await fixture('mobile-transaction-details.html', `?tx=${tx}`);
            const amount = f.q('.wallet-detail-hero .wallet-amount');
            assert(amount);
            assert.equal(amount.classList.contains('is-positive'), tone === 'is-positive');
            assert.equal(amount.classList.contains('is-negative'), tone === 'is-negative');
            if (sign) assert(amount.textContent.startsWith(sign));
            const t = f.w.FresnicaWallet.t;
            const labels = [...f.w.document.querySelectorAll('.wallet-page-scroll .wallet-pair > span')].map(
                (node) => node.textContent
            );
            assert(!labels.includes(t('activity.detail.amount')));
            assert(!labels.includes(t('activity.detail.direction')));
            assert(labels.includes(t('activity.detail.transactionHash')));
            assert(!f.q('[data-wallet-action="copy-hash"]'));
            assert(!f.q('[data-wallet-action="explorer"]'));
            assert(!f.q('[data-wallet-action="refresh-detail"]'));
            f.clean();
        }
        const error = await fixture('mobile-transaction-details.html', '?tx=sent-xlm&scenario=error');
        assert(error.q('[data-wallet-action="refresh-detail"]'));
        error.clean();
    });
    await test('W45 swap groups signed amounts without duplicate party rows; payments retain both localized participant rows', async () => {
        const swap = await fixture('mobile-transaction-details.html', '?lang=zh&tx=swapped-xlm');
        const W = swap.w.FresnicaWallet;
        const legs = [...swap.w.document.querySelectorAll('.wallet-detail-swap-leg')];
        assert.equal(legs.length, 2);
        assert.deepEqual(
            legs.map((leg) => leg.getAttribute('aria-label')),
            ['发送', '收款']
        );
        assert.deepEqual(
            legs.map((leg) => leg.querySelector('.wallet-detail-swap-value').textContent),
            ['−150 XLM', '+22.5 USDC']
        );
        assert.equal(legs[0].querySelector('.wallet-detail-swap-issuer').textContent, 'stellar.org');
        assert.equal(legs[1].querySelector('.wallet-detail-issuer').title, W.issuerA);
        for (const leg of legs) {
            assert(!leg.classList.contains('wallet-card'));
            assert(!leg.querySelector('h3, .wallet-pair'));
            assert(!['发送', '收款', '发行方'].some((label) => leg.textContent.includes(label)));
        }
        assert.equal(swap.w.document.querySelectorAll('.wallet-detail-swap-leg-icon svg').length, 2);
        assert.equal(swap.w.document.querySelectorAll('.wallet-detail-issuer').length, 1);
        assert(!swap.q('.wallet-detail-hero .wallet-amount'));
        const summary = swap.q('.wallet-detail-hero > .wallet-detail-swap-summary');
        assert.equal(summary.children.length, 3);
        const divider = legs[0].nextElementSibling;
        assert(divider.classList.contains('wallet-detail-swap-divider'));
        assert.equal(divider.getAttribute('aria-hidden'), 'true');
        assert(divider.querySelector('svg'));
        assert.equal(divider.nextElementSibling, legs[1]);
        assert.equal(summary.nextElementSibling, swap.q('.wallet-detail-status'));
        assert(!swap.q('.wallet-card .wallet-detail-swap-leg'));
        assert(!swap.q('[data-wallet-action="participant-source"]'));
        assert(!swap.q('[data-wallet-action="participant-destination"]'));
        swap.clean();
        for (const tx of ['received-usdc', 'sent-xlm', 'failed-payment']) {
            const f = await fixture('mobile-transaction-details.html', `?lang=zh&tx=${tx}`);
            const from = f.q('[data-wallet-action="participant-source"]');
            const to = f.q('[data-wallet-action="participant-destination"]');
            assert(from && to);
            assert(from.classList.contains('wallet-detail-party') && to.classList.contains('wallet-detail-party'));
            const fromRow = from.closest('.wallet-pair');
            const toRow = to.closest('.wallet-pair');
            assert.equal(fromRow.firstElementChild.textContent, '发送方');
            assert.equal(toRow.firstElementChild.textContent, '接收方');
            assert.equal(fromRow.nextElementSibling, toRow);
            const parties = fromRow.closest('.wallet-card');
            assert.equal(toRow.closest('.wallet-card'), parties);
            assert.equal(parties.children.length, 2);
            assert(!f.q('.wallet-detail-swap-leg'));
            const wallet = f.w.FresnicaWallet;
            const fields = [...f.w.document.querySelectorAll('.wallet-pair > :first-child')];
            assert(!fields.some((node) => node.textContent === wallet.t('activity.detail.asset')));
            assert(!fields.some((node) => node.textContent === wallet.t('activity.detail.issuer')));
            if (tx !== 'failed-payment') {
                const identity = f.q('.wallet-detail-hero .wallet-detail-issuer');
                assert.equal(identity.title, tx === 'sent-xlm' ? 'stellar.org' : wallet.issuerA);
                assert.equal(f.w.document.querySelectorAll('.wallet-detail-issuer').length, 1);
            }
            for (const control of [from, to]) {
                const full = control.title;
                assert.equal(control.querySelector('span').textContent, `${full.slice(0, 6)}…${full.slice(-6)}`);
            }
            const fullAddress = from.title;
            f.action('participant-source');
            assert.equal(f.q('.wallet-overlay .wallet-address-block').textContent, fullAddress);
            f.clean();
        }
        const trust = await fixture('mobile-transaction-details.html', '?tx=trust-usdc');
        assert(trust.q('.wallet-participant[data-wallet-action="participant-source"]'));
        trust.clean();
        const css = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        assert.match(
            css,
            /\.wallet-detail-status\[data-status='submitted'\]\s*\{[^}]*color: var\(--native-content-secondary\)/
        );
    });
    await test('Operation details show compact issuer addresses and all three localized statuses', async () => {
        const pending = {
            id: 'pending-payment',
            family: 'payments',
            status: 'uncertain',
            direction: 'outgoing',
            amount: '12',
            code: 'USDC',
            source: 'GA52TUG4YSKW5BIEGSTHK7O2IHE25HUVZQDAUPRWBI55KMTWUT7BC6ZD',
            destination: 'GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS',
            time: '2026-11-30T10:00:00Z',
            hash: '40f68711e71c722f1ee59955a13f36160d9782a6b7e59a5d4d04388b6787c4ab',
        };
        for (const [lang, labels] of [
            ['en', ['Success', 'Failed', 'Processing']],
            ['zh', ['成功', '失败', '处理中']],
            ['zh-TW', ['成功', '失敗', '處理中']],
        ]) {
            for (const [tx, status, label] of [
                ['received-usdc', 'submitted', labels[0]],
                ['failed-payment', 'rejected', labels[1]],
                ['pending-payment', 'uncertain', labels[2]],
            ]) {
                const f = await fixture('mobile-transaction-details.html', `?lang=${lang}&tx=${tx}`, {
                    'wallet:mainnet:demo-1:activity': [pending],
                });
                const badge = f.q('.wallet-detail-hero .wallet-detail-status');
                const amount = f.q('.wallet-detail-hero .wallet-amount');
                if (status === 'rejected') {
                    assert(!amount && !badge);
                    assert.equal(
                        f.q('.wallet-detail-hero h2').textContent,
                        f.w.FresnicaWallet.t('activity.entry.failed')
                    );
                } else {
                    assert.equal(badge.dataset.status, status);
                    assert.equal(badge.textContent, label);
                    assert(f.q('.wallet-detail-asset-icon'));
                    assert.equal(amount.parentElement, badge.parentElement);
                    if (status === 'submitted') {
                        assert.equal(amount.nextElementSibling.className, 'wallet-detail-issuer');
                        assert.equal(amount.nextElementSibling.nextElementSibling, badge);
                    } else assert.equal(amount.nextElementSibling, badge);
                }
                if (status === 'submitted') {
                    const issuer = f.q('.wallet-detail-issuer');
                    const address = f.w.FresnicaWallet.issuerA;
                    assert.equal(issuer.title, address);
                    assert.equal(issuer.textContent, `${address.slice(0, 6)}…${address.slice(-6)}`);
                    assert(!issuer.closest('.wallet-pair-address'));
                    assert(f.q('.wallet-detail-hero .lucide-circle-dollar-sign'));
                    const style = f.w.document.createElement('style');
                    style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
                    f.w.document.head.append(style);
                    assert.equal(f.w.getComputedStyle(issuer).whiteSpace, 'nowrap');
                }
                if (status === 'uncertain') assert(f.q('.wallet-note-warning'));
                f.clean();
            }
        }
        const swap = await fixture('mobile-transaction-details.html', '?tx=swapped-xlm');
        assert(swap.w.document.querySelectorAll('.wallet-detail-issuer').length >= 1);
        for (const issuer of swap.w.document.querySelectorAll('.wallet-detail-issuer')) {
            if (issuer.title === 'stellar.org') {
                assert.equal(issuer.textContent, 'stellar.org');
            } else {
                assert(issuer.title.length > issuer.textContent.length);
            }
            assert(!issuer.closest('.wallet-pair-address'));
        }
        swap.clean();
    });
    await test('Claimable list, details and review retain asset artwork and emphasize quantity', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=claimable');
        const rows = [...f.w.document.querySelectorAll('.wallet-claim-row')];
        assert.equal(rows.length, 4);
        for (const row of rows) {
            assert(row.querySelector('.wallet-claim-asset-icon'));
            assert(row.querySelector('.wallet-claim-quantity'));
        }
        const usdc = rows[0];
        const xlm = rows[1];
        assert(usdc.querySelector('.wallet-claim-asset-icon svg'));
        assert(xlm.querySelector('.wallet-claim-asset-icon .stellar-xlm-logo'));
        const artwork = usdc.querySelector('.wallet-claim-asset-icon').innerHTML;
        const quantity = f.w.FresnicaWallet.amount('25.0000000');
        assert.equal(usdc.querySelector('.wallet-claim-quantity').textContent, quantity);
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        const identity = usdc.querySelector('.wallet-claim-identity');
        assert.equal(f.w.getComputedStyle(identity).display, 'flex');
        assert.equal(f.w.getComputedStyle(identity).alignItems, 'center');
        assert(identity.firstElementChild.classList.contains('wallet-claim-asset-icon'));
        assert(identity.lastElementChild.classList.contains('wallet-claim-identity-copy'));
        assert.equal(f.w.getComputedStyle(usdc.querySelector('.wallet-claim-quantity')).fontWeight, '700');
        assert.equal(f.w.getComputedStyle(usdc.querySelector('.wallet-claim-quantity')).fontSize, '16px');
        f.action('claim-detail');
        const assertSummary = (issuer) => {
            const summary = f.q('.wallet-claim-summary');
            assert(summary);
            assert.equal(summary.querySelector('.wallet-claim-asset-icon').innerHTML, artwork);
            assert.equal(summary.querySelector('.wallet-amount small').textContent, 'USDC');
            assert(summary.querySelector('.wallet-amount').textContent.includes(quantity));
            assert.equal(f.w.getComputedStyle(summary.querySelector('.wallet-amount')).fontSize, '30px');
            const issuerLine = summary.querySelector('.wallet-claim-issuer');
            assert.equal(issuerLine.textContent, issuer);
            assert.equal(summary.querySelector('.wallet-amount').nextElementSibling, issuerLine);
            assert.equal(f.w.getComputedStyle(issuerLine).textAlign, 'center');
        };
        assertSummary(f.w.FresnicaWallet.short(f.w.FresnicaWallet.issuerA));
        f.action('claim-prepare');
        await sleep(290);
        assertSummary(f.w.FresnicaWallet.short(f.w.FresnicaWallet.issuerA));
        assert(!f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.issuerA));
        assert.equal(f.w.document.querySelectorAll('.wallet-sheet-body .wallet-claim-issuer').length, 1);
        assert(!f.q('#wallet-market-passphrase'));
        assert.equal(f.w.document.querySelectorAll('.wallet-sheet-body .wallet-amount').length, 1);
        f.clean();
    });
    await test('Claimable grouping, detail technical fields, full review, Back returns list', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=claimable');
        assert.equal(f.w.document.querySelectorAll('[data-wallet-action="claim-detail"]').length, 4);
        f.action('claim-suspect');
        assert.equal(f.w.document.querySelectorAll('[data-wallet-action="claim-detail"]').length, 2);
        f.action('claim-detail');
        f.action('claim-technical');
        assert(f.text().includes('Balance ID'));
        f.q('.wallet-sheet-body').scrollTop = 168;
        f.action('claim-prepare');
        await sleep(290);
        assert(f.q('.wallet-overlay-modal'));
        assert(!f.q('#wallet-market-passphrase'));
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 0, 'Claim review starts at its warning and asset');
        f.q('.wallet-sheet-body').scrollTop = 120;
        f.slide();
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 120, 'Opening authorization retains the reading position');
        assert(f.q('#flow-auth-passphrase'));
        f.q('#flow-auth-passphrase').dispatchEvent(new f.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        assert(!f.q('#flow-auth-passphrase') && f.q('.wallet-overlay-modal'));
        f.click('.wallet-overlay-modal [data-wallet-dismiss][aria-label]');
        assert(!f.q('.wallet-overlay'));
        assert(f.q('[data-wallet-category="claimable"]'));
        f.action('claim-detail');
        f.q('.wallet-sheet-body').scrollTop = 96;
        f.action('claim-prepare');
        await sleep(290);
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 0, 'A newly prepared Claim review resets again');
        f.click('.wallet-overlay-modal [data-wallet-dismiss][aria-label]');
        f.clean();
    });
    await test('Claimable action-time authorization and uncertain reconciliation mutate once', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=claimable&scenario=uncertain');
        f.action('claim-detail');
        f.action('claim-prepare');
        await sleep(290);
        f.slide();
        assert.equal(f.w.FresnicaWallet.get('claimed', []).length, 0);
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
        await sleep(290);
        assert(f.q('.wallet-result-uncertain'));
        f.action('market-check');
        await sleep(310);
        assert(f.q('.wallet-result-submitted'));
        assert.equal(f.w.FresnicaWallet.get('claimed', []).length, 1);
        f.action('market-close');
        assert(!f.q('.wallet-overlay'));
        f.clean();
    });
    await test('W15 rejected or cancelled demo authorization does not claim a balance', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=claimable&scenario=wrong-passphrase');
        f.action('claim-detail');
        f.action('claim-prepare');
        await sleep(290);
        assert(!f.q('#wallet-market-passphrase'));
        f.slide();
        f.input('#flow-auth-passphrase', 'local fixture phrase');
        f.q('[data-auth-form]').dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true }));
        assert(f.q('#flow-auth-error').textContent);
        assert.equal(f.q('#flow-auth-passphrase').value, '');
        assert.equal(f.w.FresnicaWallet.get('claimed', []).length, 0);
        f.click('[data-auth-close]');
        assert(f.q('.wallet-overlay-modal [data-wallet-slide]'));
        assert(!f.q('#flow-auth-passphrase'));
        f.clean();
    });
    await test('SDEX list presents account name first, asset icons and decimal prices', async () => {
        const f = await fixture('mobile-markets.html', '?lang=zh');
        const account = f.q('.wallet-account-card > div');
        assert.equal(account.firstElementChild.textContent, f.w.FresnicaWallet.accountName());
        assert(!account.querySelector('small'));
        const W = f.w.FresnicaWallet;
        assert.equal(account.querySelector('code').textContent, W.short(W.account().address));
        assert.equal(account.querySelector('code').title, W.account().address);
        assert(f.q('.wallet-page-header [data-wallet-action="market-refresh"] svg'));
        assert(f.q('.wallet-page-footer [data-wallet-action="offer-create"]'));
        assert(!f.q('.wallet-page-scroll [data-wallet-action="offer-create"]'));
        assert(!f.q('.wallet-page-scroll [data-wallet-action="market-refresh"]'));
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        assert.equal(f.w.getComputedStyle(account).gridTemplateColumns, 'minmax(0, 1fr)');
        assert.equal(f.w.getComputedStyle(account.querySelector('code')).gridColumn, '1 / -1');
        const row = f.q('[data-offer="31742051"]');
        assert.equal(row.querySelectorAll('.wallet-order-asset-icon svg').length, 2);
        assert(row.querySelector('.wallet-order-asset-icon .stellar-xlm-logo'));
        const icons = row.querySelectorAll('.wallet-order-asset-icon');
        assert.equal(f.w.getComputedStyle(icons[1]).marginLeft, '-16px');
        const pair = row.querySelector('.wallet-order-main');
        assert.equal(f.w.getComputedStyle(pair).display, 'flex');
        assert.equal(f.w.getComputedStyle(pair).alignItems, 'center');
        assert.equal(pair.firstElementChild, icons[0].parentElement);
        assert(pair.lastElementChild.classList.contains('wallet-order-copy'));
        const amountLine = row.querySelector('.wallet-order-amount-line');
        assert.equal(amountLine.firstElementChild.textContent, 'USDC → XLM');
        assert.equal(amountLine.lastElementChild.textContent, '40');
        assert.equal(f.w.getComputedStyle(amountLine).display, 'flex');
        assert.equal(f.w.getComputedStyle(amountLine).justifyContent, 'space-between');
        assert.equal(row.querySelector('.wallet-order-price').textContent, '1 USDC = 6.6666667 XLM');
        assert(!row.textContent.includes('66666667/10000000'));
        assert(!row.textContent.includes('31742051'));
        assert.equal(f.q('[data-offer="31742052"] .wallet-order-price').textContent, '1 AQUA = 0.001 USDC');
        f.click('[data-offer="31742051"]');
        const detail = f.q('.wallet-sheet-body');
        assert(detail.textContent.includes('31742051'));
        assert(detail.textContent.includes('1 USDC = 6.6666667 XLM'));
        const [selling, buying] = detail.querySelectorAll('.wallet-order-detail-asset');
        assert.equal(selling.firstElementChild.textContent, '卖出资产');
        assert.equal(buying.firstElementChild.textContent, '买入资产');
        for (const card of [selling, buying]) {
            assert(card.children[1].classList.contains('wallet-claim-asset-icon'));
            assert.equal(card.children[2].tagName, 'STRONG');
        }
        const issuer = selling.querySelector('.wallet-order-detail-issuer');
        assert.equal(issuer, selling.querySelector('strong').nextElementSibling);
        assert.equal(issuer.title, W.asset('usdc').issuer);
        assert.equal(issuer.textContent, `${issuer.title.slice(0, 6)}…${issuer.title.slice(-6)}`);
        assert.equal(buying.querySelector('.wallet-order-detail-issuer').textContent, 'stellar.org');
        assert(!detail.querySelector('.wallet-pair .wallet-address[title]'));
        assert(!detail.textContent.includes('66666667/10000000'));
        assert.equal(detail.querySelectorAll('.wallet-order-detail-asset svg').length, 2);
        assert.equal(detail.querySelector('label[for="wallet-order-amount"]').textContent, '卖出数量 (USDC)');
        assert.equal(detail.querySelector('label[for="wallet-order-price"]').textContent, '价格 (XLM / USDC)');
        const actions = f.q('.wallet-modal-footer .wallet-order-actions');
        assert.equal(actions.children[0].dataset.walletAction, 'offer-cancel');
        assert.equal(actions.children[1].dataset.walletAction, 'offer-prepare');
        assert.equal(f.w.getComputedStyle(actions).display, 'flex');
        assert(!f.q('.wallet-overlay [data-wallet-action="market-close"]'));
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        assert(!f.q('.wallet-overlay'));
        f.clean();
    });
    await test('SDEX create picker stack, exact review, inline auth and result', async () => {
        const f = await fixture('mobile-markets.html');
        f.action('offer-create');
        assert(f.q('.wallet-modal-footer [data-wallet-action="offer-prepare"]'));
        assert(!f.q('.wallet-sheet-body [data-wallet-action="offer-prepare"]'));
        f.action('market-base');
        assert.equal(f.w.document.querySelectorAll('.wallet-overlay').length, 2);
        f.click('[data-wallet-pick="xlm"]');
        assert.equal(f.w.document.querySelectorAll('.wallet-overlay').length, 1);
        f.q('.wallet-sheet-body').scrollTop = 168;
        f.input('#wallet-order-amount', '100');
        f.input('#wallet-order-price', '0.15');
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 168, 'Form input preserves its scroll position');
        f.click('[data-wallet-action="market-side"][data-side="sell"]');
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 168, 'Same-stage rendering does not reset scrolling');
        f.action('offer-prepare');
        await sleep(290);
        assert(f.q('#wallet-market-passphrase'));
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 0, 'SDEX review starts at its summary');
        assert.equal(f.q('.wallet-sheet-header h2').textContent, 'Confirm new order');
        assert.equal(f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.networkLabel()), false);
        assert.equal(f.q('.wallet-market-review-summary .wallet-amount').textContent.trim(), '100 XLM');
        assert(f.q('.wallet-market-review-summary').textContent.includes('Estimated buy 15 USDC'));
        assert.equal(f.q('.wallet-market-review-summary').querySelectorAll('svg').length, 2);
        assert(!f.q('.wallet-market-review-details').open);
        assert(!f.q('.wallet-overlay [data-wallet-action="market-close"]'));
        assert(f.q('[data-wallet-slide]').disabled);
        f.q('.wallet-sheet-body').scrollTop = 200;
        f.input('#wallet-market-passphrase', 'local fixture phrase');
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 200, 'Passphrase input retains the reading position');
        const details = f.q('.wallet-market-review-details');
        details.open = true;
        assert(details.textContent.includes('Encoded price ratio'));
        assert.equal(f.q('#wallet-market-passphrase').value, 'local fixture phrase');
        assert(!f.q('[data-wallet-slide]').disabled);
        details.open = false;
        f.slide();
        await sleep(290);
        assert(f.q('.wallet-result-submitted'));
        f.action('market-close');
        assert.equal(f.w.FresnicaWallet.get('offers', []).length, 3);
        f.clean();
    });
    await test('SDEX update review distinguishes action and confirms edited amount', async () => {
        const f = await fixture('mobile-markets.html');
        f.click('[data-offer="31742051"]');
        f.input('#wallet-order-amount', '20');
        f.input('#wallet-order-price', '5');
        f.action('offer-prepare');
        await sleep(290);
        assert.equal(f.q('.wallet-sheet-header h2').textContent, 'Confirm order update');
        assert.equal(f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.networkLabel()), false);
        assert.equal(f.q('.wallet-market-review-summary .wallet-amount').textContent.trim(), '20 USDC');
        assert(f.q('.wallet-market-review-summary').textContent.includes('Estimated buy 100 XLM'));
        assert(f.q('.wallet-market-review-details').textContent.includes('31742051'));
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        assert(!f.q('.wallet-overlay'));
        f.clean();
    });
    await test('SDEX cancellation goes through exact review before removal', async () => {
        const f = await fixture('mobile-markets.html');
        f.click('[data-wallet-action="offer-detail"][data-offer="31742051"]');
        f.action('offer-cancel');
        await sleep(290);
        assert(f.q('#wallet-market-passphrase'));
        assert.equal(f.q('.wallet-sheet-header h2').textContent, 'Confirm order cancellation');
        assert.equal(f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.networkLabel()), true);
        assert(f.q('.wallet-market-review-summary').textContent.includes('Cancel remaining order'));
        assert.equal(f.q('.wallet-market-review-summary .wallet-amount').textContent.trim(), '40 USDC');
        assert(!f.q('.wallet-market-review-details').open);
        assert.equal(f.w.FresnicaWallet.get('offers', []).length, 0);
        f.input('#wallet-market-passphrase', 'local fixture phrase');
        f.slide();
        await sleep(290);
        assert(f.q('.wallet-result-submitted'));
        f.action('market-close');
        assert.equal(f.w.FresnicaWallet.get('offers', []).length, 1);
        f.clean();
    });
    await test('Market result keeps technical facts collapsed and reconciles the original transaction', async () => {
        for (const status of ['submitted', 'rejected', 'uncertain']) {
            const f = await fixture('mobile-markets.html', `?scenario=${status}`);
            f.click('[data-offer="31742051"]');
            f.action('offer-cancel');
            await sleep(290);
            f.input('#wallet-market-passphrase', 'local fixture phrase');
            f.slide();
            await sleep(290);
            assert(f.q(`.wallet-result-market.wallet-result-${status}`));
            const details = f.q('.wallet-market-review-details');
            assert(!details.open);
            assert(details.textContent.includes(f.w.FresnicaWallet.recordHash));
            assert.equal(details.querySelector('summary span').textContent, 'Transaction details');
            details.open = true;
            assert(details.open);
            assert.equal(f.q('[data-wallet-action="market-close"]').textContent, 'Done');
            assert.equal(!!f.q('[data-wallet-action="market-check"]'), status === 'uncertain');
            if (status === 'submitted') {
                assert(details.textContent.includes('58420319'));
                assert(!f.q('.wallet-result-market .wallet-note'));
            }
            if (status === 'rejected') {
                assert(details.textContent.includes('tx_failed'));
                assert(f.q('.wallet-result-market .wallet-note'));
            }
            if (status === 'uncertain') {
                f.action('market-check');
                assert(f.q('[data-wallet-action="market-check"]').disabled);
                assert(f.q('[data-wallet-action="market-close"]').disabled);
                await sleep(310);
                assert(f.q('.wallet-result-submitted'));
                assert(!f.q('[data-wallet-action="market-check"]'));
                assert.equal(f.w.FresnicaWallet.get('offers', []).length, 1);
            }
            f.action('market-close');
            assert(!f.q('.wallet-overlay'));
            f.clean();
        }
    });
    await test('Pool list uses shared half-overlapped token icons and header refresh', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=pools&lang=zh');
        const row = f.q('.wallet-pool-row');
        assert.equal(row.querySelectorAll('.wallet-order-asset-icon svg').length, 2);
        assert(row.querySelector('.wallet-order-asset-icon .stellar-xlm-logo'));
        assert(row.textContent.includes('450 XLM / 63.5 USDC'));
        assert.equal(row.querySelector('.wallet-pool-shares strong').textContent, '25');
        const refresh = f.q('.wallet-home-list-header [data-wallet-action="market-refresh"]');
        assert(refresh);
        assert(refresh.querySelector('svg'));
        assert.equal(f.w.document.querySelectorAll('[data-wallet-action="market-refresh"]').length, 1);
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        const icons = row.querySelectorAll('.wallet-order-asset-icon');
        assert.equal(f.w.getComputedStyle(icons[0]).width, '32px');
        assert.equal(f.w.getComputedStyle(icons[1]).marginLeft, '-16px');
        const pair = row.querySelector('.wallet-order-main');
        assert.equal(f.w.getComputedStyle(pair).display, 'flex');
        assert.equal(f.w.getComputedStyle(pair).alignItems, 'center');
        assert.equal(f.w.getComputedStyle(pair).gap, '10px');
        assert.equal(pair.firstElementChild, icons[0].parentElement);
        assert(pair.lastElementChild.classList.contains('wallet-order-copy'));
        const shares = row.querySelector('.wallet-pool-shares');
        assert.equal(f.w.getComputedStyle(shares).display, 'flex');
        assert.equal(f.w.getComputedStyle(shares).whiteSpace, 'nowrap');
        assert.equal(f.w.getComputedStyle(shares.querySelector('strong')).fontWeight, '700');
        f.action('pool-detail');
        assert(f.q('#wallet-pool-slippage'));
        f.clean();
    });
    await test('Pool partial disables cleanup, invalid slippage blocked, exact minimum review', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?category=pools');
        f.action('pool-detail');
        assert.equal(f.q('#wallet-pool-slippage').value, '0.5');
        assert.equal(f.q('#wallet-pool-slippage').getAttribute('inputmode'), 'decimal');
        assert.equal(f.q('#wallet-pool-close').getAttribute('role'), 'switch');
        assert.equal(f.q('.wallet-pool-summary').querySelectorAll('.wallet-order-asset-icon svg').length, 2);
        assert.equal(f.q('[data-pool-estimate="assetA"]').textContent, '450 XLM');
        assert.equal(f.q('[data-pool-estimate="assetB"]').textContent, '63.5 USDC');
        assert(!f.q('.wallet-overlay [data-wallet-action="market-close"]'));
        const detail = f.q('[data-wallet-action="pool-technical"]');
        assert.equal(detail.getAttribute('aria-expanded'), 'false');
        f.action('pool-technical');
        assert.equal(f.q('[data-wallet-action="pool-technical"]').getAttribute('aria-expanded'), 'true');
        assert(f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.issuerA));
        f.action('pool-technical');
        assert(!f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.issuerA));
        f.q('#wallet-pool-close').checked = true;
        f.click('[data-wallet-action="pool-mode"][data-all="false"]');
        assert(f.q('#wallet-pool-close').disabled);
        assert(!f.q('#wallet-pool-close').checked);
        assert.equal(f.q('[data-pool-estimate="assetA"]').textContent, '—');
        f.q('.wallet-sheet-body').scrollTop = 212;
        f.input('#wallet-pool-shares', '5');
        assert.equal(f.q('[data-pool-estimate="assetA"]').textContent, '90 XLM');
        assert.equal(f.q('[data-pool-estimate="assetB"]').textContent, '12.7 USDC');
        f.input('#wallet-pool-slippage', '10.01');
        f.action('pool-prepare');
        assert(f.q('#wallet-pool-slippage'));
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 212, 'Pool validation keeps the configuration position');
        f.input('#wallet-pool-slippage', '0.5');
        f.action('pool-prepare');
        await sleep(290);
        assert(f.text().includes('Minimum received'));
        assert(f.text().includes('89.55 XLM'));
        assert(f.text().includes('0.5%'));
        assert.equal(f.q('.wallet-pool-summary .wallet-amount').textContent.trim(), '5 shares');
        assert(f.q('.wallet-sheet-body').textContent.includes(f.w.FresnicaWallet.networkLabel()));
        assert(!f.q('.wallet-market-review-details').open);
        assert(!f.q('.wallet-overlay [data-wallet-action="market-close"]'));
        assert.equal(f.q('.wallet-sheet-body').scrollTop, 0, 'Pool review starts at its warning and network');
        f.input('#wallet-market-passphrase', 'local fixture phrase');
        f.slide();
        await sleep(290);
        assert(f.q('.wallet-result-submitted'));
        f.clean();
    });
    await test('W07 asset catalog header and manual action layout', async () => {
        const f = await fixture('mobile-demo-1-1.html', '?lang=zh&scenario=catalog-error');
        f.action('add-asset');
        const refresh = f.q('[data-wallet-action="refresh-catalog"]');
        const close = f.q('.wallet-add-asset-header [data-wallet-dismiss]');
        assert(refresh && close);
        assert.equal(refresh.nextElementSibling, close);
        assert(!refresh.hidden && !refresh.disabled);
        assert.equal(refresh.getAttribute('aria-label'), '刷新');
        assert(!f.q('[data-wallet-action="cancel-add"]'));
        const actions = f.q('.wallet-add-asset-actions');
        const manual = f.q('[data-wallet-action="toggle-catalog-mode"]');
        const add = f.q('[data-wallet-action="add-selected"]');
        assert.equal(actions.firstElementChild, manual);
        assert.equal(manual.nextElementSibling, add);
        assert.equal(manual.textContent, '手动添加');
        assert(add.disabled);
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        assert.equal(f.w.getComputedStyle(actions).gridTemplateColumns, 'minmax(0, 1fr) minmax(0, 2fr)');
        f.action('refresh-catalog');
        assert(f.q('[data-add-asset="eurc"]'));
        assert(!f.q('[data-wallet-action="add-selected"]').disabled);
        f.action('toggle-catalog-mode');
        assert(refresh.hidden);
        assert.equal(f.w.getComputedStyle(refresh).display, 'none');
        assert(f.q('#wallet-asset-code'));
        assert.equal(f.q('[data-wallet-action="toggle-catalog-mode"]').textContent, '列表');
        f.action('toggle-catalog-mode');
        assert(!refresh.hidden);
        close.click();
        assert(!f.q('.wallet-add-asset-header'));
        f.clean();
    });
    await test('Add asset explicit selection then action, native sources and manual URL state', async () => {
        const f = await fixture('mobile-demo-1-1.html');
        f.action('add-asset');
        assert.equal(f.w.document.querySelectorAll('[data-directory-source]').length, 3);
        f.click('[data-add-asset="eurc"]');
        assert.equal(f.navigations.length, 0);
        f.action('add-selected');
        assert.equal(f.navigations.at(-1).file, 'mobile-manage-assets.html');
        f.action('add-asset');
        f.action('toggle-catalog-mode');
        assert(f.q('[data-wallet-action="add-selected"]').disabled);
        f.input('#wallet-asset-domain', 'https://example.org/.well-known/stellar.toml');
        f.action('load-catalog');
        assert(f.q('#wallet-asset-code').disabled);
        await sleep(300);
        assert.equal(f.q('#wallet-asset-code').value, 'EURC');
        assert(!f.q('[data-wallet-action="add-selected"]').disabled);
        f.clean();
    });
    await test('Extended operation families resolve native fields in three locales', async () => {
        const records = [
            'claim-created',
            'claim-received',
            'claim-unknown',
            'claim-clawback',
            'clawback',
            'trust-authorized',
            'trust-flags',
            'sponsorship-begin',
            'sponsorship-end',
            'account-options',
            'account-merge',
            'sponsorship-revoked',
            'historical-inflation',
            'data-change',
            'extend-ttl',
            'restore-entries',
            'sequence-bump',
            'contract-create',
            'contract-constructor',
            'contract-upload',
            'contract-events-unavailable',
            'unsupported-shape',
        ];
        for (const lang of ['en', 'zh', 'zh-TW'])
            for (const tx of records) {
                const f = await fixture('mobile-transaction-details.html', `?lang=${lang}&tx=${tx}`);
                assert(f.q('.wallet-detail-hero'));
                assert(!/\bactivity\./.test(f.text()), `${tx} ${lang}`);
                if (tx === 'claim-unknown') assert(!f.q('.wallet-amount'));
                f.clean();
            }
    });
    await test('W45 removes repeated fields while retaining unique facts, raw metadata, and actionable roles', async () => {
        const cases = {
            'trust-usdc': { once: ['信任账户', '发行方', '限额'] },
            'offer-usdc': { once: ['40 USDC', '买入资产', '委托价格', '卖出资产发行方'], absent: ['资产', '卖出资产'] },
            'pool-exit': {
                once: ['流动性池 ID', '赎回份额', '实际收到储备', '发行方'],
                reserve: '180 XLM / 25.4 USDC',
            },
            'account-create': {
                once: ['−1.5 XLM', 'stellar.org', '出资方', '创建的账户'],
                absent: ['初始余额', '资产'],
            },
            'contract-call': {
                once: ['+25 USDC', '发行方', '事件发送方', '事件接收方', '源账户', '函数符号'],
                absent: ['主机函数'],
            },
            'failed-payment': {
                once: ['操作失败', '发送方', '接收方'],
                absent: ['失败'],
                notice: '不代表已完成的付款',
            },
            'claim-created': { once: ['−25 USDC', '创建者', '领取人', '记录的条件'], absent: ['可领取数量', '资产'] },
            'claim-received': { once: ['+25 USDC', '可领取余额 ID'], absent: ['已领取数量', '资产', '发行方'] },
            'claim-clawback': { once: ['10 USDC', '可领取余额 ID', '源账户'], absent: ['已收回数量', '资产'] },
            clawback: { once: ['−12 USDC', '发行方', '持有人'], absent: ['已收回数量', '资产'] },
            'trust-authorized': { once: ['信任线交易授权', '发行方', '信任方', '资产'], absent: ['历史授权'] },
            'trust-flags': { once: ['发行方', '信任方', '请求启用的标志', '请求关闭的标志'] },
            'sponsorship-begin': { once: ['赞助方', '受益方'] },
            'sponsorship-end': { once: ['赞助方', '受益方'] },
            'account-merge': { once: ['被合并账户', '接收账户'], absent: ['源账户'] },
            'contract-create': { once: ['创建合约', '部署者', '源账户'], absent: ['主机函数'] },
            'contract-constructor': { once: ['通过构造器创建合约', '合约 ID', '源账户'], absent: ['主机函数'] },
            'contract-upload': { once: ['上传合约代码', '源账户'], absent: ['主机函数'] },
            'contract-events-unavailable': { once: ['合约调用', '合约 ID', '源账户'], absent: ['主机函数'] },
            'unsupported-shape': { once: ['不支持的操作', 'invoke_host_function', '源账户'] },
        };
        for (const [tx, rules] of Object.entries(cases)) {
            const f = await fixture('mobile-transaction-details.html', `?lang=zh&tx=${tx}`);
            const nodes = [
                ...f.w.document.querySelectorAll(
                    '.wallet-detail-hero h2, .wallet-detail-hero .wallet-amount, .wallet-detail-hero .wallet-detail-issuer, .wallet-detail-status, .wallet-pair > *, .wallet-participant small:first-child'
                ),
            ];
            const values = nodes.map((node) => node.textContent.trim());
            for (const label of rules.once)
                assert.equal(values.filter((v) => v === label).length, 1, `${tx}: ${label}`);
            for (const label of rules.absent || []) assert(!values.includes(label), `${tx}: ${label}`);
            for (const label of ['操作 ID', '操作类型', '时间', '交易哈希'])
                assert(values.includes(label), `${tx}: ${label}`);
            if (rules.reserve) assert(values.includes(rules.reserve), tx);
            if (rules.notice) assert(f.text().includes(rules.notice), tx);
            if (tx === 'account-merge' || tx === 'claim-created' || tx === 'trust-authorized') {
                const full = f.q('[data-wallet-action="participant-source"] code').title;
                f.action('participant-source');
                assert.equal(f.q('.wallet-overlay .wallet-address-block').textContent, full);
            }
            f.clean();
        }
    });
    await test('W45 localizes the main receipt and puts raw metadata in collapsed technical details', async () => {
        const f = await fixture('mobile-transaction-details.html', '?tx=received-usdc&lang=zh');
        const details = f.q('.wallet-activity-technical');
        assert(details && !details.open);
        assert.equal(details.querySelector('summary span').textContent, '技术详情');
        for (const label of ['操作 ID', '交易哈希', '操作代码']) assert(details.textContent.includes(label));
        assert(!details.querySelector('button, a'));
        const rows = [...f.w.document.querySelectorAll('.wallet-pair')].filter((row) => !details.contains(row));
        const value = (key) => rows.find((row) => row.firstElementChild.textContent === key)?.lastElementChild;
        assert.equal(value('操作类型').textContent, '付款');
        assert.match(value('时间').textContent, /^\d{4}[年/]/);
        assert(value('发送方').querySelector('button'));
        assert(value('接收方').querySelector('button'));
        f.action('participant-source');
        assert.equal(
            f.q('.wallet-overlay .wallet-address-block').textContent,
            value('发送方').querySelector('button').title
        );
        assert(f.q('.wallet-overlay [data-wallet-action="copy"]'));
        f.clean();
        const pending = await fixture(
            'mobile-transaction-details.html',
            '?tx=pending-swap&scenario=pending&review=swap-check-example&lang=zh'
        );
        const check = pending.q('[data-wallet-action="check-swap"]');
        assert(check && !check.closest('details'));
        pending.clean();
    });
    await test('W45 abbreviates public addresses across all operation details but not IDs or the participant menu', async () => {
        const coverage = JSON.parse(fs.readFileSync(path.join(__dirname, 'coverage-B.json'), 'utf8'));
        const routes = new Set(
            coverage.find(({ id }) => id === 'W45').state_routes.map(({ route }) => route.split('?')[1])
        );
        for (const scenario of [
            'loading',
            'error',
            'stale',
            'offline',
            'not-found',
            'not-associated',
            'external-open-failed',
        ])
            routes.add(`tx=received-usdc&scenario=${scenario}`);
        const address = /\b(?:[GC][A-Z2-7]{55}|M[A-Z2-7]{68})\b/g;
        const shorten = (full) => `${full.slice(0, 6)}…${full.slice(-6)}`;
        for (const lang of ['zh', 'en']) {
            for (const query of routes) {
                const f = await fixture('mobile-transaction-details.html', `?${query}&lang=${lang}`);
                const scroll = f.q('.wallet-page-scroll');
                assert(scroll, query);
                const walker = f.w.document.createTreeWalker(scroll, f.w.NodeFilter.SHOW_TEXT);
                for (let node = walker.nextNode(); node; node = walker.nextNode())
                    assert.equal(
                        [...node.textContent.matchAll(address)].length,
                        0,
                        `${lang} ${query}: ${node.textContent}`
                    );
                const displays = scroll.querySelectorAll(
                    '.wallet-detail-address, .wallet-detail-issuer, .wallet-detail-party, .wallet-participant .wallet-address'
                );
                for (const item of displays) {
                    const full = item.title;
                    if ([...full.matchAll(address)].length)
                        assert.equal(item.textContent, full.replace(address, shorten), `${lang} ${query}: ${full}`);
                }
                if (f.q('.wallet-detail-hero')) {
                    assert(scroll.textContent.includes(f.w.FresnicaWallet.recordHash), query);
                    if (query.includes('tx=sponsorship-revoked'))
                        assert(scroll.textContent.includes(`USDC:${shorten(f.w.FresnicaWallet.issuerA)}`));
                    if (query.includes('tx=pool-exit'))
                        assert(
                            scroll.textContent.includes(
                                '54a8be7701dd68e95cb7c7f007c0f4d96c7ad942611eb2c9c9be8ea3a9f24524'
                            )
                        );
                }
                f.clean();
            }
        }
        const trust = await fixture('mobile-transaction-details.html', '?tx=trust-usdc');
        const shown = trust.q('.wallet-participant[data-wallet-action="participant-source"] .wallet-address');
        assert(shown.title && shown.textContent === shorten(shown.title));
        trust.action('participant-source');
        assert.equal(trust.q('.wallet-overlay .wallet-address-block').textContent, shown.title);
        trust.clean();
    });
    await test('W04/W05 retry appears only when asset data needs recovery', async () => {
        for (const asset of ['xlm', 'usdc']) {
            const ready = await fixture('mobile-asset-details.html', `?asset=${asset}&scenario=ready`);
            assert(ready.q('.wallet-sheet-body .wallet-amount'));
            assert(!ready.q('.wallet-sheet-body [data-wallet-action="refresh"]'));
            ready.clean();
            for (const scenario of ['stale', 'error']) {
                const failed = await fixture('mobile-asset-details.html', `?asset=${asset}&scenario=${scenario}`);
                assert(failed.q('.wallet-sheet-body [data-wallet-action="refresh"]'));
                const navigationCount = failed.navigations.length;
                failed.click('.wallet-sheet-body [data-wallet-action="refresh"]');
                assert.equal(failed.navigations.length, navigationCount + 1);
                const navigation = failed.navigations.at(-1);
                assert.equal(navigation.file, 'mobile-asset-details.html');
                assert.equal(navigation.params.asset, asset);
                assert.equal(navigation.params.scenario, 'ready');
                failed.clean();
            }
        }
    });
    await test('Asset missing reserve metadata and inactive states never fabricate zero', async () => {
        const f = await fixture('mobile-asset-details.html', '?asset=xlm&scenario=reserve-unavailable');
        assert(f.text().includes('has not been calculated'));
        assert(!f.q('.wallet-sheet-body').textContent.includes('12 XLM'));
        assert(f.q('.wallet-sheet-body [data-wallet-action="refresh"]'));
        f.clean();
        const f2 = await fixture('mobile-asset-details.html', '?asset=xlm&scenario=inactive');
        assert(f2.q('.wallet-sheet-body').textContent.includes('not activated'));
        assert(!f2.q('.wallet-sheet-body .wallet-amount'));
        f2.clean();
    });
    await test('Participant address-only label keeps transaction Memo and read-only menu', async () => {
        const f = await fixture('mobile-send.html');
        const address = f.w.FresnicaWallet.issuerB;
        f.w.FresnicaPreviewState.saveContacts([
            { id: 'plain', name: 'Saved address', address, memoType: 'none', memo: '' },
        ]);
        f.w.FresnicaWallet.participant(address, { editable: false, memoType: 'id', memo: '99' });
        assert(f.q('.wallet-sheet-body').textContent.includes('99'));
        assert(f.q('.wallet-sheet-header').textContent.includes('Saved address'));
        assert.equal(f.q('.wallet-participant-menu-copy .wallet-address-block').textContent, address);
        assert(f.q('.wallet-participant-menu-identity > .wallet-participant-menu-icon'));
        assert.equal(f.q('.wallet-participant-menu-copy strong').textContent, 'Saved address');
        assert(f.q('.wallet-participant-menu-copy small').textContent.includes('99'));
        assert(f.q('.wallet-participant-menu-actions [data-wallet-action="copy"] svg'));
        assert(f.q('.wallet-participant-menu-actions [data-wallet-action="share"] svg'));
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        for (const action of ['copy', 'share']) {
            const control = f.q(`.wallet-participant-menu-actions [data-wallet-action="${action}"]`);
            assert.equal(f.w.getComputedStyle(control).flexDirection, 'row');
            assert.equal(f.w.getComputedStyle(control).minHeight, '48px');
            assert.equal(control.firstElementChild.tagName.toLowerCase(), 'svg');
            assert.equal(control.lastElementChild.tagName, 'SPAN');
        }
        assert(!f.q('.wallet-participant-menu [data-wallet-action="cancel"]'));
        assert(!f.q('[data-wallet-action="edit"]'));
        f.action('share');
        await sleep();
        assert(f.q('[data-participant-error] [role="alert"]'));
        f.click('.wallet-sheet-header [data-wallet-dismiss]');
        f.w.FresnicaWallet.participant(address);
        assert(f.q('.wallet-participant-menu [data-wallet-action="edit"] svg'));
        assert(!f.q('.wallet-participant-menu [data-wallet-action="cancel"]'));
        f.clean();
    });
    await test('W50 keeps the own-wallet label beside the name and addresses on a separate row', async () => {
        const f = await fixture('mobile-transaction-details.html', '?tx=sent-xlm&reviewSurface=W50&lang=zh');
        const wallet = f.w.FresnicaWallet;
        const selector = '.wallet-participant-name-line';
        const card = f.w.document.createElement('div');
        card.innerHTML = wallet.participantCard(wallet.account().address, 'Account', 'participant-source');
        for (const row of [card.querySelector(selector), f.q('.wallet-participant-menu-copy ' + selector)]) {
            assert(row);
            assert.equal(row.querySelector('strong').textContent, wallet.account().name);
            assert.equal(row.querySelector('small').textContent, '我的钱包');
            assert.equal(row.nextElementSibling.tagName, 'CODE');
            assert.equal(row.parentElement.textContent.split('我的钱包').length, 2);
        }
        card.innerHTML = wallet.participantCard(wallet.issuerA, 'Account', 'participant-source');
        assert(!card.querySelector(selector));
        f.clean();
    });
    await test('Home fiat toggle is mainnet-only, reserve preference independent', async () => {
        const f = await fixture('mobile-demo-1-1.html');
        const before = f.q('.wallet-native-amount').textContent;
        f.action('toggle-fiat');
        assert.notEqual(f.q('.wallet-native-amount').textContent, before);
        assert(f.q('.wallet-native-amount').textContent.includes('USD'));
        f.w.FresnicaPreviewState.saveSettings({ reserveDisplay: false });
        assert(!f.q('.wallet-reserve-row'));
        f.w.FresnicaPreviewState.setNetwork('testnet');
        assert(f.q('.wallet-native-amount').disabled);
        f.clean();
    });
    await test('Orders and Claimable cancel pending preparation without late review', async () => {
        const f = await fixture('mobile-markets.html');
        f.action('offer-create');
        f.input('#wallet-order-amount', '10');
        f.input('#wallet-order-price', '0.3');
        f.action('offer-prepare');
        f.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        await sleep(300);
        assert(!f.q('.wallet-overlay'));
        f.clean();
        const f2 = await fixture('mobile-demo-1-1.html', '?category=claimable');
        f2.action('claim-detail');
        f2.action('claim-prepare');
        f2.click('.wallet-overlay [data-wallet-dismiss][aria-label]');
        await sleep(300);
        assert(!f2.q('.wallet-overlay'));
        f2.clean();
    });
    await test('W01 named new and funded examples isolate the normal wallet and backup session', async () => {
        const seeds = { accounts: [], 'active-account': 'keep-account', session: { pendingAccountId: 'keep-backup' } };
        for (const lang of ['zh', 'en']) {
            for (const scenario of ['new-wallet', 'funded-wallet']) {
                const f = await fixture(
                    'mobile-demo-1-1.html',
                    `?scenario=${scenario}&audit=W01&lang=${lang}&theme=dark`,
                    seeds,
                    { hostScripts: true }
                );
                const empty = scenario === 'new-wallet';
                assert.equal(!!f.q('.wallet-inactive'), empty);
                assert.equal(!!f.q('.phone-list .wallet-native-pinned'), !empty);
                assert.equal(!!f.q('.phone-list .phone-asset[data-asset="usdc"]'), !empty);
                assert.equal(f.q('[data-wallet-action="send"]').disabled, empty);
                assert.equal(f.q('[data-wallet-action="swap"]').disabled, empty);
                assert.equal(f.q('[data-wallet-action="receive"]').disabled, false);
                if (empty) {
                    assert.equal(
                        f.q('[data-wallet-action="copy-address"]').textContent,
                        f.w.FresnicaWallet.account().address
                    );
                    assert.deepEqual(
                        Array.from(f.w.FresnicaWallet.assets(), (asset) => [asset.id, asset.balance]),
                        [['xlm', '0']]
                    );
                }
                assert.equal(f.navigations.length, 0);
                for (const [key, value] of Object.entries(seeds)) {
                    assert.deepEqual(JSON.parse(f.w.localStorage.getItem('fresnica-flow-20261130:' + key)), value);
                }
                f.clean();
            }
        }
    });
    await test('New inactive account has zero native-only fixture and transaction gates', async () => {
        const f = await fixture('mobile-demo-1-1.html');
        const address = f.w.FresnicaWallet.issuerB;
        f.w.FresnicaPreviewState.saveAccounts([
            {
                id: 'new-account',
                name: 'New account',
                address,
                type: 'software',
                identityKind: 'classic',
                networkId: 'mainnet',
                active: false,
                balance: '0',
                canSign: true,
                hidden: false,
            },
        ]);
        f.w.FresnicaPreviewState.setActiveAccount('new-account');
        assert.equal(f.w.FresnicaWallet.assets().length, 1);
        assert.equal(f.w.FresnicaWallet.assets()[0].balance, '0');
        assert(f.q('[data-wallet-action="send"]').disabled);
        assert(f.q('[data-wallet-action="swap"]').disabled);
        assert(!f.q('[data-wallet-action="receive"]').disabled);
        assert(f.q('.wallet-inactive'));
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.appendChild(style);
        for (const selector of ['.wallet-inactive > h2', '.wallet-inactive > .wallet-note']) {
            assert.equal(f.w.getComputedStyle(f.q(selector)).textAlign, 'center');
        }
        f.w.FresnicaPreviewState.setNetwork('testnet');
        f.action('friendbot');
        await sleep(310);
        assert.equal(f.w.FresnicaPreviewState.activeAccount().active, false);
        assert.equal(f.w.FresnicaWallet.assets()[0].balance, '10000.0000000');
        assert(f.w.FresnicaWallet.capabilities().canSend);
        f.w.FresnicaPreviewState.setNetwork('mainnet');
        assert.equal(f.w.FresnicaWallet.assets()[0].balance, '0');
        assert(!f.w.FresnicaWallet.capabilities().canSend);
        f.clean();
    });
    await test('DS01 shortens only the read-only Swap hint and does not enable signing', async () => {
        for (const [lang, copy] of [
            ['zh', '无法签名'],
            ['en', 'Cannot sign'],
            ['zh-TW', '無法簽名'],
        ]) {
            const f = await fixture(
                'mobile-demo-1-1.html',
                '?panel=actions&scenario=read-only&lang=' + lang,
                {},
                { hostScripts: true }
            );
            const swap = f.q('[data-actions-action="swap"]');
            assert(swap.disabled);
            assert.equal(swap.querySelector('small').textContent, copy);
            assert.notEqual(f.w.FresnicaFlow.t('nav.accountReadOnly'), copy);
            assert(!f.q('[data-actions-action="scan"]').disabled);
            f.clean();
        }
    });
    await test('Actions suggestions share the four-column Recent layout and scan remains separate', async () => {
        const recent = [
            { origin: 'https://orbit.example', url: 'https://orbit.example/swap', networkId: 'mainnet', openedAt: 2 },
            { origin: 'https://nova.example', url: 'https://nova.example/pay', networkId: 'mainnet', openedAt: 1 },
        ];
        const f = await fixture('mobile-demo-1-1.html', '?lang=zh&panel=actions', { recent }, { hostScripts: true });
        const suggestions = f.q('.actions-flow-suggestions');
        assert(suggestions);
        assert.equal(suggestions.querySelectorAll('button').length, 4);
        assert(!suggestions.querySelector('small'));
        const tones = [...suggestions.querySelectorAll('[data-avatar-tone]')].map((node) => node.dataset.avatarTone);
        assert.equal(new Set(tones).size, 4);
        assert.equal(suggestions.closest('section').nextElementSibling, f.q('.actions-flow-recent').closest('section'));
        for (const action of ['swap', 'activity']) {
            assert(f.q(`[data-actions-action="${action}"] > svg + .actions-flow-quick-copy > strong`));
        }
        assert(!f.q('.actions-flow-quick [data-actions-action="scan"]'));
        assert(f.q('.actions-flow-scan[data-actions-action="scan"] svg'));
        const style = fs.readFileSync(path.join(base, 'mobile-actions-flow.css'), 'utf8');
        assert.match(style, /\.actions-flow-suggestions\s*\{[^}]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
        assert.match(style, /\.actions-flow-quick button\s*\{[^}]*flex-direction: row/);
        assert.match(style, /\.actions-flow-scan\s*\{[^}]*background: #111111/);
        f.click('[data-actions-action="suggestion:2"]');
        assert.equal(f.navigations.at(-1).file, 'mobile-dapps.html');
        assert.equal(f.navigations.at(-1).params.scannedUrl, 'https://atlas.example/pools');
        assert(!f.q('#document-actions-panel'));
        f.w.FresnicaActions.open();
        f.click('[data-actions-action="scan"]');
        assert.equal(f.navigations.at(-1).file, 'mobile-request.html');
        assert.equal(f.navigations.at(-1).params.view, 'scan');
        f.clean();
        const testnet = await fixture(
            'mobile-demo-1-1.html',
            '?panel=actions',
            { network: 'testnet' },
            { hostScripts: true }
        );
        assert.equal(testnet.q('.actions-flow-suggestions').querySelectorAll('button').length, 2);
        testnet.clean();
    });
    await test('W36 source selection displays exact spendable amounts and asset identity without a history action', async () => {
        const f = await fixture('mobile-swap.html', '?entry=actions&lang=zh');
        const W = f.w.FresnicaWallet;
        assert.equal(f.q('.wallet-page-header h1').textContent, W.t('actions.swap.choose'));
        assert(!f.q('.wallet-page-header [data-wallet-action="history"]'));
        assert(!f.q('.wallet-page-scroll [data-wallet-action="history"]'));
        assert(f.q('.wallet-swap-source-head').textContent.includes(W.t('swap.form.spendable')));
        const xlm = f.q('.wallet-swap-source-row[data-asset="xlm"]');
        assert(xlm.querySelector('.stellar-xlm-logo'));
        assert.equal(xlm.querySelector('small').textContent, 'stellar.org');
        assert.equal(W.asset('xlm').issuer, '');
        assert.equal(W.issuerDisplay({ code: 'XLM' }), '');
        assert.equal(W.issuerDisplay({ code: 'XLM', issuer: W.issuerA }), W.issuerA);
        const usdc = f.q('.wallet-swap-source-row[data-asset="usdc"]');
        const style = f.w.document.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-wallet-flow.css'), 'utf8');
        f.w.document.head.append(style);
        for (const row of [xlm, usdc]) {
            const identity = row.querySelector('.wallet-swap-source-identity');
            const layout = f.w.getComputedStyle(identity);
            assert.equal(layout.display, 'flex');
            assert.equal(layout.flexWrap, 'nowrap');
            assert.equal(layout.alignItems, 'center');
            assert.equal(f.w.getComputedStyle(identity.firstElementChild).flexShrink, '0');
            assert.equal(f.w.getComputedStyle(identity.querySelector('strong')).whiteSpace, 'nowrap');
            assert.equal(f.w.getComputedStyle(identity.lastElementChild).display, 'grid');
            assert.equal(f.w.getComputedStyle(row.querySelector('.wallet-swap-source-balance')).display, 'flex');
        }
        assert.equal(f.w.getComputedStyle(usdc.querySelector('small')).whiteSpace, 'nowrap');
        const asset = W.asset('usdc');
        assert(usdc.querySelector('.lucide-circle-dollar-sign'));
        assert.equal(usdc.querySelector('small').textContent, W.short(asset.issuer));
        assert.equal(usdc.querySelector('small').title, asset.issuer);
        assert.equal(usdc.querySelector('.wallet-swap-source-balance strong').textContent, W.amount(asset.available));
        f.click('.wallet-swap-source-row[data-asset="usdc"]');
        assert(f.q('#wallet-swap-pay'));
        assert(f.q('[data-wallet-action="choose-source"]').textContent.includes('USDC'));
        f.clean();
        const empty = await fixture('mobile-swap.html', '?entry=actions&scenario=empty-assets');
        assert(!empty.q('.wallet-swap-source-row'));
        assert(empty.q('[data-wallet-action="retry"]'));
        empty.clean();
    });
    await test('W37 W38 swap cards and settings retain exact asset identity and quote lifecycle', async () => {
        const f = await fixture('mobile-swap.html', '?asset=usdc');
        const W = f.w.FresnicaWallet;
        const issuer = W.asset('usdc').issuer;
        const cards = f.w.document.querySelectorAll('.wallet-swap-amount-card');
        assert.equal(cards.length, 2);
        for (const [index, expected] of [W.short(issuer), 'stellar.org'].entries()) {
            const stack = cards[index].querySelector('.wallet-swap-asset-stack');
            assert(stack.querySelector('.wallet-swap-asset-control'));
            assert.equal(stack.querySelector('.wallet-send-issuer').textContent, expected);
        }
        assert(!f.q('.wallet-account-card'));
        assert(f.q('.wallet-page-header [data-wallet-action="settings"]').disabled);
        assert(!f.q('.wallet-page-header [data-wallet-action="history"]'));
        f.input('#wallet-swap-pay', '25');
        f.action('quote');
        await sleep(280);
        assert(f.q('[data-wallet-quote]'));
        assert(!f.q('.wallet-account-card'));
        assert(!f.q('.wallet-page-header [data-wallet-action="settings"]').disabled);
        f.action('settings');
        assert(f.q('#wallet-sheet-title-swap-settings'));
        assert(!f.q('.wallet-swap-route-asset .wallet-send-issuer'));
        assert(!f.q('#wallet-swap-path').textContent.includes('stellar.org'));
        assert(!f.q('#wallet-swap-path').textContent.includes(W.short(issuer)));
        f.click('[data-swap-slippage="100"]');
        f.click('.wallet-sheet-header [data-wallet-dismiss]');
        assert(f.q('[data-wallet-quote]').textContent.includes('0.5%'));
        f.action('settings');
        f.click('[data-swap-slippage="custom"]');
        f.input('#wallet-swap-slippage', '1.25');
        f.q('input[name="swap-route"][value="intermediate"]').click();
        f.action('settings-done');
        assert(!f.q('#wallet-sheet-title-swap-settings'));
        assert(f.q('[data-wallet-quote]').textContent.includes('1.25%'));
        assert.equal(f.q('#wallet-swap-pay').value, '25');
        f.action('settings');
        assert(f.q('input[name="swap-route"][value="intermediate"]').checked);
        f.click('.wallet-sheet-header [data-wallet-dismiss]');
        f.input('#wallet-swap-pay', '26');
        assert(!f.q('[data-wallet-quote]'));
        assert(f.q('.wallet-page-header [data-wallet-action="settings"]').disabled);
        f.clean();
    });
    await test('Actions source loading and route intermediate never repeat endpoints', async () => {
        const loading = await fixture('mobile-swap.html', '?entry=actions&scenario=loading');
        assert(loading.q('.wallet-loading'));
        assert(!loading.q('[data-wallet-action="source"]'));
        loading.clean();
        const f = await fixture('mobile-swap.html', '?asset=aqua');
        f.input('#wallet-swap-pay', '100');
        f.action('quote');
        await sleep(280);
        f.action('settings');
        assert(f.q('#wallet-swap-path'));
        assert(!f.q('#wallet-swap-path').textContent.includes('AQUA → AQUA'));
        f.clean();
    });
    fs.writeFileSync(
        path.join(__dirname, 'wallet-dom-test-results.json'),
        JSON.stringify({ timestamp: new Date().toISOString(), results }, null, 2)
    );
    console.log(JSON.stringify(results, null, 2));
    process.exitCode = results.some((r) => r.status === 'failed') ? 1 : 0;
})();
