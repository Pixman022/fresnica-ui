import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';
import assert from 'node:assert/strict';
import { fullInputTestSource } from './flow-validation-test-runtime.mjs';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(__dirname, '../public/fresnica-flow-preview-20261130');
const files = ['mobile-flow-i18n.js', 'mobile-preview-state.js', 'mobile-flow-core.js'];
const wait = (ms = 280) => new Promise((resolve) => setTimeout(resolve, ms));
const records = [];
const errors = [];
function env(view, options = {}) {
    const url =
        'http://localhost/fresnica-flow-preview-20261130/' +
        (options.file || 'mobile-settings-detail.html') +
        '?view=' +
        view +
        (options.query ? '&' + options.query : '');
    const html = fs
        .readFileSync(path.join(base, options.file || 'mobile-settings-detail.html'), 'utf8')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const vc = new VirtualConsole();
    vc.on('jsdomError', (error) => {
        if (!error.message.includes('navigation')) errors.push(error.message);
    });
    const dom = new JSDOM(html, { url, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
    const w = dom.window;

    w.TextEncoder = TextEncoder;
    w.TextDecoder = TextDecoder;
    let clipboard = '';
    const navigation = [],
        longTimers = [];
    Object.defineProperty(w.navigator, 'clipboard', {
        value: {
            writeText: async (text) => {
                clipboard = text;
            },
            readText: async () => clipboard,
        },
    });
    const realTimeout = w.setTimeout.bind(w);
    w.setTimeout = (callback, ms, ...args) => {
        if (ms >= 30000) {
            longTimers.push({ callback, ms });
            return realTimeout(() => {}, ms);
        }
        return realTimeout(callback, ms, ...args);
    };
    files.forEach((name) => {
        const source = fs.readFileSync(path.join(base, name), 'utf8');
        w.eval(name === 'mobile-flow-core.js' && !options.quick ? fullInputTestSource(source) : source);
    });
    const S = w.FresnicaPreviewState;
    if (options.accounts !== undefined) S.saveAccounts(options.accounts);
    if (options.session) S.saveSession(options.session);
    if (options.settings) S.saveSettings(options.settings);
    if (options.security) S.saveSecurity(options.security);
    w.FresnicaFlow = Object.freeze({
        ...w.FresnicaFlow,
        go(file, params = {}) {
            navigation.push({ file, params });
        },
        home() {
            navigation.push({ file: 'mobile-demo-1-1.html', params: {} });
        },
    });
    ['mobile-accounts-flow.js', 'mobile-contacts-flow.js', 'mobile-security-flow.js'].forEach((name) =>
        w.eval(fs.readFileSync(path.join(base, name), 'utf8'))
    );
    function input(selector, value) {
        const node = w.document.querySelector(selector);
        assert(node, 'Missing ' + selector);
        node.value = value;
        node.dispatchEvent(new w.Event('input', { bubbles: true }));
        return node;
    }
    function change(selector, value) {
        const node = w.document.querySelector(selector);
        assert(node, 'Missing ' + selector);
        if (node.type === 'checkbox') node.checked = value;
        else node.value = value;
        node.dispatchEvent(new w.Event('change', { bubbles: true }));
        return node;
    }
    function click(selector) {
        const node = w.document.querySelector(selector);
        assert(node, 'Missing ' + selector);
        assert(!node.disabled, 'Disabled ' + selector);
        node.click();
        return node;
    }
    return {
        w,
        S,
        doc: w.document,
        input,
        change,
        click,
        navigation,
        longTimers,
        clipboard: () => clipboard,
        close() {
            dom.window.close();
        },
    };
}
async function test(name, fn) {
    try {
        await fn();
        records.push({ name, passed: true });
        console.log('PASS', name);
    } catch (error) {
        records.push({ name, passed: false, error: error.stack });
        console.error('FAIL', name, error.message);
    }
}
function authorizeAccount(e, credential = 'Orbit meadow fixture 2026') {
    e.click('[data-account-action="submit"]');
    assert(e.doc.querySelector('#account-passphrase-dialog'));
    if (credential) {
        e.input('#account-passphrase', credential);
        if (e.doc.querySelector('#account-confirm')) e.input('#account-confirm', credential);
    }
    e.click('[data-account-action="authorize-form"]');
}
(async () => {
    await test('AS01 first method screen: four direct choices, no HD/cancel', async () => {
        const e = env('add-account', { query: 'context=first', accounts: [] });
        assert.equal(e.doc.querySelectorAll('.accounts-choice').length, 4);
        assert(e.doc.querySelector('.secondary-back').hidden);
        assert(!e.doc.querySelector('a[href*="account-hd"]'));
        e.close();
    });
    await test('AS02/06/07: first wallet confirms three arbitrary nonblank review inputs', async () => {
        const e = env('account-create', { query: 'context=first', accounts: [] });
        assert.equal(e.doc.querySelector('#account-form input[type="password"]'), null);
        e.click('[data-account-action="submit"]');
        assert.equal(e.S.accounts().length, 0);
        const submit = () => e.doc.querySelector('[data-account-action="authorize-form"]');
        assert(submit().disabled);
        e.input('#account-passphrase', '123456789012345');
        e.input('#account-confirm', '123456789012345');
        assert(submit().disabled);
        e.input('#account-passphrase', 'Orbit horse');
        e.input('#account-confirm', 'Orbit horse');
        assert(submit().disabled);
        e.change('[data-short-risk]', true);
        assert(!submit().disabled);
        e.click('[data-account-action="authorize-form"]');
        await wait();
        assert.equal(e.S.accounts().length, 1);
        assert.equal(e.S.accounts()[0].name, '');
        assert.equal(e.S.accounts()[0].backupStatus, 'pending');
        assert.equal(e.S.accounts()[0].active, false);
        assert.equal(e.S.accounts()[0].balance, '0');
        assert.equal(e.doc.querySelectorAll('.accounts-backup-word').length, 12);
        assert(e.doc.querySelector('.secondary-back').hidden);
        assert(!e.doc.querySelector('.accounts-phrase-switch'));
        e.click('[data-account-action="verify-start"]');
        assert.equal(e.doc.querySelectorAll('[data-verification-word]').length, 3);
        assert.equal(e.doc.querySelectorAll('.accounts-backup-word').length, 0);
        const verify = () => e.doc.querySelector('[data-account-action="verify-submit"]');
        const arbitrary = ['review sample one', '测试内容', '12345!?'];
        e.input('#backup-word-0', arbitrary[0]);
        e.input('#backup-word-1', arbitrary[1]);
        e.input('#backup-word-2', '  ');
        assert(verify().disabled);
        e.input('#backup-word-2', arbitrary[2]);
        assert(!verify().disabled);
        e.click('[data-account-action="verify-submit"]');
        await wait();
        for (const value of Object.values({ ...e.w.localStorage, ...e.w.sessionStorage }))
            assert(arbitrary.every((answer) => !String(value).includes(answer)));
        assert.equal(e.S.accounts()[0].backupStatus, 'confirmed');
        assert.equal(e.S.session().pendingAccountId, null);
        assert.equal(e.navigation.at(-1).file, 'mobile-demo-1-1.html');
        e.close();
    });
    await test('AS02 keeps Continue below the scrolling form without changing other account forms', async () => {
        const e = env('account-create', { query: 'context=first', accounts: [], quick: true });
        const layout = e.doc.querySelector('#settings-detail-content.accounts-first-create-layout');
        assert(layout.querySelector('.accounts-first-create-scroll #account-form'));
        assert(layout.querySelector('.secondary-footer [data-account-action="submit"]'));
        e.click('[data-account-action="submit"]');
        assert(e.doc.querySelector('#account-passphrase-dialog #account-passphrase'));
        e.close();
        for (const [view, context] of [
            ['account-create', 'add'],
            ['account-import-phrase', 'first'],
        ]) {
            const other = env(view, { query: 'context=' + context, quick: true });
            assert.equal(other.doc.querySelector('.accounts-first-create-layout'), null);
            assert(other.doc.querySelector('#settings-detail-content > [data-account-action="submit"]'));
            other.close();
        }
    });
    await test('AS02 explains the local account label and leaves other naming forms alone', async () => {
        const e = env('account-create', { query: 'context=first&lang=zh', accounts: [], quick: true });
        const input = e.doc.querySelector('#account-label');
        assert.equal(input.placeholder, '请为账户命名');
        assert.equal(input.value, '');
        const hint = e.doc.getElementById(input.getAttribute('aria-describedby'));
        assert.equal(hint.textContent, '用于区分你的账户，仅在此设备上显示，可在设置中修改。');
        assert(e.doc.querySelector('.secondary-footer [data-account-action="submit"]'));
        e.close();
        for (const [page, context] of [
            ['account-import-phrase', 'first'],
            ['account-create', 'add'],
        ]) {
            const other = env(page, { query: 'context=' + context + '&lang=zh', quick: true });
            assert(!other.doc.querySelector('#account-label-hint'));
            other.close();
        }
    });
    await test('AS02 shows passphrase purpose only in the sheet and hides only the empty counter', async () => {
        for (const [locale, purpose] of [
            ['en', 'Protect your new wallet with an App Passphrase.'],
            ['zh', '设置 App 口令以保护新钱包。'],
            ['zh-TW', '設定 App 口令以保護新錢包。'],
        ]) {
            const e = env('account-create', { query: 'context=first&lang=' + locale, accounts: [], quick: true });
            const page = e.doc.querySelector('#settings-detail-content');
            assert(!page.textContent.includes(purpose));
            assert.equal(e.doc.querySelector('#account-passphrase-dialog'), null);
            e.click('[data-account-action="submit"]');
            const sheet = e.doc.querySelector('#account-passphrase-dialog');
            assert(sheet.textContent.includes(purpose));
            assert.equal(
                sheet
                    .querySelector('.accounts-passphrase-notes')
                    .contains(sheet.querySelector('[data-passphrase-guidance]')),
                true
            );
            const count = sheet.querySelector('[data-passphrase-count]');
            assert(count.hidden);
            e.input('#account-passphrase', 'fixture');
            assert(!count.hidden && count.textContent.trim());
            e.input('#account-passphrase', '');
            assert(count.hidden);
            e.close();
        }
    });
    await test('Creation backup headings have no standalone decoration and retain their controls', async () => {
        for (const [view, query, action] of [
            ['account-backup', 'context=first', 'verify-start'],
            ['account-backup', 'context=first&resume=true', 'verify-start'],
            ['account-backup-pending', 'context=first', 'resume'],
            ['account-backup-pending', 'context=add', 'resume'],
        ]) {
            const e = env(view, { query, quick: true });
            const hero = e.doc.querySelector('.accounts-backup-hero');
            assert(hero.querySelector('h2').textContent.trim());
            assert.equal(hero.children.length, 1);
            assert.equal(hero.querySelector('svg, .accounts-avatar'), null);
            assert(e.doc.querySelector('[data-account-action="' + action + '"]'));
            e.close();
        }
    });
    await test('Chinese backup and recovery use mnemonic terminology, including field accessibility names', () => {
        for (const [language, term] of [
            ['zh', '助记词'],
            ['zh-TW', '助記詞'],
        ]) {
            for (const theme of ['light', 'dark']) {
                for (const [view, context] of [
                    ['account-backup', 'context=first'],
                    ['account-backup', 'context=add'],
                    ['account-backup-pending', 'context=first'],
                    ['account-backup-verify', 'context=first'],
                    ['account-backup-verify', 'context=add&resume=true'],
                ]) {
                    const e = env(view, { query: context + '&lang=' + language + '&theme=' + theme, quick: true });
                    const title = e.doc.querySelector('#settings-detail-title');
                    const content = e.doc.querySelector('#settings-detail-content');
                    assert((title.textContent + content.textContent).includes(term));
                    assert(!/恢复短语|恢復短語/.test(title.textContent + content.innerHTML));
                    for (const input of content.querySelectorAll('[data-verification-word]')) {
                        assert(input.getAttribute('aria-label').includes(term));
                    }
                    e.close();
                }
            }
        }
        for (const name of ['mobile-flow-i18n.js', 'mobile-accounts-flow.js', 'mobile-flow-index.js']) {
            assert(!/恢复短语|恢復短語/.test(fs.readFileSync(path.join(base, name), 'utf8')), name);
        }
    });
    await test('AS07 AS08 AS17 verification has one title, one instruction and all controls', () => {
        const contexts = ['context=first', 'context=add', 'context=first&resume=true', 'context=add&resume=true'];
        const languages = [
            [
                'en',
                'Verify recovery phrase',
                'Enter the words at the positions shown below, using your offline backup.',
                'View recovery phrase',
                'Verify',
            ],
            ['zh', '验证助记词', '请根据离线备份，填写下方指定位置的单词。', '查看助记词', '验证'],
            ['zh-TW', '驗證助記詞', '請根據離線備份，填寫下方指定位置的單字。', '查看助記詞', '驗證'],
        ];
        for (const context of contexts) {
            for (const [language, title, instruction, view, submit] of languages) {
                for (const theme of ['light', 'dark']) {
                    const query = context + '&lang=' + language + '&theme=' + theme;
                    const e = env('account-backup-verify', { query });
                    const content = e.doc.querySelector('#settings-detail-content');
                    assert.equal(e.doc.querySelector('#settings-detail-title').textContent, title);
                    assert(content.classList.contains('accounts-backup-verify-layout'));
                    assert.equal(content.querySelector('.accounts-backup-hero, .accounts-backup-guidance, h3'), null);
                    const notes = content.querySelectorAll('.accounts-flow-guidance');
                    assert.equal(notes.length, 1);
                    assert.equal(notes[0].textContent, instruction);
                    assert.equal(content.firstElementChild, notes[0]);
                    assert.equal(content.querySelectorAll('label[for^="backup-word-"]').length, 3);
                    assert.equal(content.querySelectorAll('[data-verification-word]').length, 3);
                    const show = content.querySelector('[data-account-action="show-phrase"]');
                    const verify = content.querySelector('[data-account-action="verify-submit"]');
                    assert.equal(show.textContent, view);
                    assert(show.classList.contains('accounts-backup-view'));
                    assert(show.querySelector('svg'));
                    assert.equal(verify.textContent, submit);
                    assert.equal(show.nextElementSibling, verify);
                    assert(verify.disabled);
                    e.close();
                }
            }
        }
    });
    await test('AS07 direct first-wallet verification retains simulated save failure', async () => {
        const e = env('account-backup-verify', { query: 'context=first&scenario=backup-default-error' });
        [0, 1, 2].forEach((i) => e.input('#backup-word-' + i, 'fixture answer ' + i));
        e.click('[data-account-action="verify-submit"]');
        await wait();
        assert.equal(e.S.activeAccount().backupStatus, 'pending');
        assert.equal(e.S.session().pendingAccountId, e.S.activeAccount().id);
        assert(e.doc.querySelector('#account-resume-passphrase'));
        assert(e.doc.querySelector('[role="alert"]'));
        e.close();
    });
    await test('AS08 resumed first-wallet backup still rejects arbitrary inputs in strict mode', async () => {
        const e = env('account-backup-verify', { query: 'context=first&resume=true' });
        [0, 1, 2].forEach((i) => e.input('#backup-word-' + i, 'not the displayed word'));
        e.click('[data-account-action="verify-submit"]');
        assert(e.doc.querySelector('[role="alert"]'));
        assert.equal(e.doc.querySelector('#backup-word-0').value, 'not the displayed word');
        assert.equal(e.navigation.length, 0);
        e.close();
    });
    await test('AS06/08 interruption removes words and requires fresh passphrase', async () => {
        const e = env('account-backup');
        e.w.dispatchEvent(new e.w.Event('blur'));
        assert(e.doc.querySelector('#account-resume-passphrase'));
        assert.equal(e.doc.querySelectorAll('.accounts-backup-word').length, 0);
        e.input('#account-resume-passphrase', 'fixture');
        e.click('[data-account-action="resume"]');
        await wait();
        assert.equal(e.doc.querySelectorAll('.accounts-backup-word').length, 12);
        e.close();
    });
    await test('AS03 first import omits advanced fields and completes without new backup', async () => {
        const e = env('account-import-phrase', { query: 'context=first', accounts: [] });
        assert(!e.doc.querySelector('#account-index'));
        assert(!e.doc.querySelector('#account-passphrase'));
        authorizeAccount(e);
        assert(e.doc.querySelector('[role="alert"]'));
        e.input('#account-material', e.w.FresnicaAccountUI.words().join(' '));
        authorizeAccount(e);
        await wait();
        assert.equal(e.S.accounts()[0].backupStatus, 'imported');
        assert.equal(e.S.session().pendingAccountId, null);
        assert.equal(e.navigation.at(-1).file, 'mobile-demo-1-1.html');
        e.close();
    });
    await test('AS04 and AS05 first private/public imports return directly to Home', async () => {
        let e = env('account-import-secret', { query: 'context=first', accounts: [] });
        e.input('#account-material', 'SAMPLE_SECRET_NOT_A_STELLAR_KEY');
        assert(!e.doc.querySelector('#account-passphrase'));
        authorizeAccount(e);
        await wait();
        assert.equal(e.S.accounts()[0].recoveryKind, 'secret');
        assert.equal(e.navigation.at(-1).file, 'mobile-demo-1-1.html');
        e.close();
        e = env('account-watch-only', { query: 'context=first', accounts: [] });
        assert(!e.doc.querySelector('input[type="password"]'));
        assert(!e.doc.querySelector('[data-account-action="submit"]').disabled);
        e.click('[data-account-action="submit"]');
        assert(e.doc.querySelector('[role="alert"]'));
        e.input('#account-address', e.w.FresnicaAccountUI.publicAddress(80));
        e.click('[data-account-action="submit"]');
        await wait();
        assert.equal(e.S.accounts()[0].canSign, false);
        assert.equal(e.navigation.at(-1).file, 'mobile-demo-1-1.html');
        e.close();
    });
    await test('AS15/16/18/20: five methods, existing protection and HD derivation', async () => {
        let e = env('add-account');
        assert.equal(e.doc.querySelectorAll('.accounts-choice').length, 5);
        assert(!e.doc.querySelector('a[href*="account-hd"]').hasAttribute('aria-disabled'));
        e.close();
        e = env('account-create');
        assert(!e.doc.querySelector('#account-passphrase'));
        e.click('[data-account-action="submit"]');
        assert(e.doc.querySelector('#account-passphrase-dialog #account-passphrase'));
        assert(!e.doc.querySelector('#account-confirm'));
        e.click('[data-account-action="dialog-close"]');
        assert(!e.doc.querySelector('#account-passphrase'));
        assert.equal(e.S.accounts().length, 2);
        e.close();
        e = env('account-import-phrase');
        assert(e.doc.querySelector('#account-index'));
        assert(!e.doc.querySelector('#account-confirm'));
        e.close();
        e = env('account-hd');
        assert(!e.doc.querySelector('#account-passphrase'));
        e.input('#account-index', '2147483648');
        assert(e.doc.querySelector('[data-account-action="submit"]').disabled);
        e.input('#account-index', '2');
        authorizeAccount(e, 'fixture');
        await wait();
        assert.equal(e.S.accounts().at(-1).derivationIndex, 2);
        assert.equal(e.S.accounts().at(-1).active, false);
        assert.equal(e.S.accounts().at(-1).balance, '0');
        assert.equal(e.navigation.at(-1).params.view, 'accounts');
        assert(e.S.accounts().at(-1).sourceId);
        e.close();
        e = env('account-hd', { query: 'scenario=no-source', quick: true });
        assert(e.doc.querySelector('[data-account-action="submit"]').disabled);
        e.doc
            .querySelector('#account-form')
            .dispatchEvent(new e.w.Event('submit', { bubbles: true, cancelable: true }));
        assert(!e.doc.querySelector('#account-passphrase-dialog'));
        assert.equal(e.S.accounts().length, 2);
        e.close();
    });
    await test('AS10 picker returns current-network selection and Memo-free account', async () => {
        const e = env('security');
        let selected;
        const handle = e.w.FresnicaAccounts.openPicker({
            onSelect: (a) => {
                selected = a;
            },
            onAdd: false,
        });
        assert.equal(e.doc.querySelectorAll('[data-pick-account]').length, 2);
        e.click('[data-pick-account="demo-2"]');
        await wait();
        assert.equal(selected.id, 'demo-2');
        assert.equal(e.S.activeAccount().id, 'demo-2');
        assert(!e.doc.querySelector('.accounts-picker-overlay'));
        handle.close();
        e.close();
    });
    await test('AS10 marks only read-only and contract, with no count or classic label', async () => {
        const name = 'Long read-only account label';
        const address = 'GA52TUG4YSKW5BIEGSTHK7O2IHE25HUVZQDAUPRWBI55KMTWUT7BC6ZD';
        const accounts = [
            { id: 'read-only', name, address, type: 'watch-only', canSign: false },
            { id: 'classic', name: 'Classic', address: 'GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C' },
            {
                id: 'contract',
                name: 'Contract',
                address: 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM',
                type: 'watch-only',
                identityKind: 'contract',
                canSign: false,
            },
        ];
        for (const [lang, current, readOnly] of [
            ['en', 'Current', 'Read-only'],
            ['zh', '当前', '只读'],
            ['zh-TW', '目前', '唯讀'],
        ]) {
            const e = env('security', { accounts, query: 'lang=' + lang });
            const handle = e.w.FresnicaAccounts.openPicker({ onAdd: false });
            const row = e.doc.querySelector('[data-pick-account="read-only"]');
            const nameRow = row.querySelector('.accounts-picker-name-row');
            assert.equal(row.getAttribute('aria-checked'), 'true');
            assert(row.getAttribute('aria-label').includes(address));
            assert.equal(nameRow.querySelector('b').textContent, name);
            assert.equal(nameRow.querySelector('.accounts-picker-kind').textContent, readOnly);
            assert.equal(nameRow.querySelector('em').textContent, current);
            const shown = row.querySelector('.accounts-picker-address');
            assert.equal(shown.textContent, 'GA52TUG4YS…TWUT7BC6ZD');
            assert.equal(shown.title, address);
            const notes = e.doc.querySelectorAll('.accounts-picker-note');
            assert.equal(notes.length, 1);
            assert.equal(notes[0].textContent, e.w.FresnicaFlow.t('accounts.select.description'));
            assert.equal(e.doc.querySelectorAll('[data-pick-account]').length, 3);
            const classic = e.doc.querySelector('[data-pick-account="classic"]');
            assert.equal(classic.getAttribute('aria-checked'), 'false');
            assert.equal(classic.getAttribute('aria-label'), 'Classic, ' + accounts[1].address);
            assert.equal(classic.querySelectorAll('small').length, 1);
            assert(!classic.querySelector('.accounts-picker-kind'));
            const contract = e.doc.querySelector('[data-pick-account="contract"]');
            assert.equal(contract.getAttribute('aria-checked'), 'false');
            assert.equal(
                contract.querySelector('.accounts-picker-name-row .accounts-picker-kind').textContent,
                e.w.FresnicaFlow.t('accounts.select.kind.contract')
            );
            handle.close();
            e.close();
        }
    });
    await test('AS11/13 account list preserves order without move controls and rename accepts an empty label', async () => {
        let e = env('accounts');
        const accounts = e.S.accounts().reverse();
        e.close();
        e = env('accounts', { accounts });
        const ids = Array.from(accounts, (account) => account.id);
        const activeId = e.S.activeAccount().id;
        const rows = [...e.doc.querySelectorAll('.accounts-native-card a.accounts-row')];
        assert.deepEqual(
            rows.map((row) => new URL(row.href).searchParams.get('account')),
            ids
        );
        assert.equal(e.doc.querySelector('[data-move], .accounts-inline-sort'), null);
        assert.equal(e.S.network(), 'mainnet');
        assert.equal(e.doc.querySelector('.accounts-row-info > small'), null);
        assert.equal(e.doc.querySelectorAll('[data-account-action="copy"]').length, 0);
        assert(e.doc.querySelector('[data-account-action="add"]'));
        for (const [index, row] of rows.entries()) {
            const address = accounts[index].address;
            assert(row.querySelector('.accounts-list-heading .accounts-native-name'));
            assert(row.querySelector('.accounts-list-heading .accounts-row-tags'));
            assert.equal(
                row.querySelector('.accounts-list-address-wide').textContent,
                `${address.slice(0, 10)}…${address.slice(-10)}`
            );
            assert.equal(
                row.querySelector('.accounts-list-address-narrow').textContent,
                `${address.slice(0, 7)}…${address.slice(-7)}`
            );
        }
        assert.deepEqual(
            Array.from(e.S.accounts(), (account) => account.id),
            ids
        );
        assert.equal(e.S.activeAccount().id, activeId);
        assert(e.S.setNetwork('testnet'));
        assert.deepEqual(
            [...e.doc.querySelectorAll('.accounts-row-info > small')].map((label) => label.textContent),
            Array.from(accounts, () => 'Stellar Testnet')
        );
        e.close();
        e = env('account-details', { query: 'account=demo-1' });
        assert.deepEqual(
            [...e.doc.querySelectorAll('.accounts-pair-label')].map((label) => label.textContent),
            ['Account type', 'Visibility', 'Wallet address']
        );
        assert.equal(e.S.network(), 'mainnet');
        e.click('[data-account-action="copy"]');
        await wait();
        assert.equal(e.clipboard(), e.S.accounts().find((account) => account.id === 'demo-1').address);
        e.click('[data-account-action="rename"]');
        e.input('#account-rename', '');
        e.click('[data-account-action="rename-save"]');
        await wait();
        assert.equal(e.S.accounts()[0].name, '');
        assert(e.doc.querySelector('.accounts-hero').textContent.includes('Stellar account'));
        e.close();
    });
    await test('AS12/14 last visible cannot hide, last local record can delete', async () => {
        let sample = env('accounts');
        const one = sample.S.accounts().slice(0, 1);
        sample.close();
        const e = env('account-details', { query: 'account=demo-1', accounts: one });
        assert(e.doc.querySelector('[data-account-action="visibility"]').disabled);
        e.click('[data-account-action="remove"]');
        e.click('[data-account-action="remove-confirm"]');
        await wait();
        assert.equal(e.S.accounts().length, 0);
        assert.equal(e.navigation.at(-1).params.context, 'first');
        e.close();
    });
    await test('AS22/23 security defaults, Android developer warning, save gate and persistence', async () => {
        const e = env('security', { settings: { developer: true } });
        assert.equal(e.doc.querySelector('[data-security-toggle="biometric"]').getAttribute('aria-checked'), 'true');
        assert.equal(e.doc.querySelector('#security-timeout').value, '30');
        assert.equal(e.doc.querySelectorAll('#security-timeout option').length, 4);
        assert(
            !e.doc.querySelector('#security-current, [data-security-action="save"], [data-security-action="recovery"]')
        );
        e.click('[data-security-toggle="screenshotProtection"]');
        assert(!e.doc.querySelector('.settings-detail-sheet-overlay').hidden);
        e.click('[data-security-action="allow-capture"]');
        assert.notEqual(e.S.security().screenshotProtection, false);
        e.click('[data-security-action="save"]');
        assert(e.doc.querySelector('[data-review-surface="AS22"] #flow-auth-passphrase'));
        e.click('[data-review-surface="AS22"] [data-auth-close]');
        assert.notEqual(e.S.security().screenshotProtection, false);
        e.click('[data-security-action="save"]');
        e.input('#flow-auth-passphrase', 'fixture');
        e.doc
            .querySelector('[data-auth-form]')
            .dispatchEvent(new e.w.Event('submit', { bubbles: true, cancelable: true }));
        await wait();
        assert.equal(e.S.security().screenshotProtection, false);
        assert(!e.doc.querySelector('[data-security-action="save"], [data-review-surface="AS22"]'));
        e.close();
    });
    await test('AS22 unchanged, reverted and retired drafts do not save', async () => {
        const e = env('security');
        const save = '[data-security-action="save"]';
        assert(!e.doc.querySelector(save));
        const setTimeoutValue = (seconds) => {
            const select = e.doc.querySelector('#security-timeout');
            select.value = seconds;
            select.dispatchEvent(new e.w.Event('change', { bubbles: true }));
        };
        setTimeoutValue('60');
        assert(e.doc.querySelector(save));
        setTimeoutValue('30');
        assert(!e.doc.querySelector(save));
        setTimeoutValue('60');
        e.click(save);
        e.input('#flow-auth-passphrase', 'fixture');
        e.doc
            .querySelector('[data-auth-form]')
            .dispatchEvent(new e.w.Event('submit', { bubbles: true, cancelable: true }));
        e.w.dispatchEvent(new e.w.Event('blur'));
        await wait();
        assert(!e.doc.querySelector('[data-review-surface="AS22"]'));
        assert.equal(e.doc.querySelector('#security-timeout').value, '30');
        assert(!e.doc.querySelector(save));
        assert.notEqual(e.S.security().autoLock, 60);
        e.close();
    });
    await test('AS23 updates the open screenshot warning language without changing protection', async () => {
        const e = env('security', { query: 'platform=android&scenario=developer&lang=zh' });
        const toggle = '[data-security-toggle="screenshotProtection"]';
        e.click(toggle);
        const overlay = e.doc.querySelector('.settings-detail-sheet-overlay');
        const title = overlay.querySelector('#settings-detail-dialog-title');
        assert.equal(title.textContent, '允许截屏');
        e.w.FresnicaI18n.setLocale('en');
        assert(!overlay.hidden);
        assert.equal(title.textContent, 'Allow screenshots');
        assert.equal(
            overlay.querySelector('.security-footnote').textContent,
            e.w.FresnicaFlow.t('security.settings.captureWarning')
        );
        assert.equal(overlay.querySelector('[data-security-action="cancel-capture"]').textContent, 'Cancel');
        assert.equal(overlay.querySelector('.settings-detail-sheet-close').getAttribute('aria-label'), 'Close');
        e.w.FresnicaI18n.setLocale('zh-TW');
        assert.equal(title.textContent, '允許截圖');
        e.click('[data-security-action="cancel-capture"]');
        assert(overlay.hidden);
        assert.equal(e.doc.querySelector(toggle).getAttribute('aria-checked'), 'true');
        assert.notEqual(e.S.security().screenshotProtection, false);
        e.close();
    });
    await test('AS24 recovery reveal, copy and 60-second hiding', async () => {
        const e = env('recovery', { query: 'account=demo-1' });
        e.input('#security-recovery-current', 'fixture');
        e.click('[data-security-action="reveal"]');
        await wait();
        assert(e.doc.querySelector('.security-material-output').value.includes('Derivation index'));
        e.click('[data-security-action="copy"]');
        await wait(10);
        assert(e.clipboard().includes('forest01'));
        const timer = e.longTimers.find((x) => x.ms === 60000);
        assert(timer);
        timer.callback();
        await wait(10);
        assert.equal(e.doc.querySelector('.security-material-output').value, '');
        assert(e.doc.querySelector('#security-recovery-current'));
        e.close();
    });
    await test('AS25 change passphrase clears fields and routes to locked Settings', async () => {
        const e = env('passphrase');
        e.input('#security-change-current', 'fixture old');
        e.input('#security-change-new', 'Orbit meadow fixture 2026');
        e.input('#security-change-confirm', 'Orbit meadow fixture 2026');
        e.click('[data-security-action="change"]');
        await wait();
        assert.equal(e.S.session().locked, true);
        assert.equal(e.S.session().returnTo, 'settings');
        assert.equal(e.navigation.at(-1).params.view, 'lock');
        e.close();
    });
    await test('AS09 uses the same branded lock layout for light and dark themes', () => {
        const originalLogo = fs.readFileSync(path.join(base, 'fresnica-app-logo.svg'), 'utf8');
        const lockLogo = fs.readFileSync(path.join(base, 'fresnica-lock-logo.svg'), 'utf8');
        assert.equal(lockLogo, originalLogo.replace(/^ {4}<rect[^>]*\/>\r?\n/m, ''));
        assert(!/<rect\b/.test(lockLogo));
        for (const theme of ['light', 'dark']) {
            const e = env('lock', { quick: true, query: 'lang=zh&theme=' + theme });
            assert(e.doc.querySelector('.security-lock-screen'));
            assert(e.doc.querySelector('.secondary-header').hidden);
            const hero = e.doc.querySelector('.security-lock-hero');
            assert.equal(hero.querySelector('img').getAttribute('src'), './fresnica-lock-logo.svg');
            assert.equal(hero.querySelector('h2').textContent, 'Fresnica');
            assert.equal(hero.querySelector('.security-lock-subtitle').textContent, '钱包已锁定，解锁后继续使用。');
            const backdrop = e.doc.querySelector('iframe.security-lock-backdrop');
            assert.equal(backdrop.getAttribute('sandbox'), '');
            assert(backdrop.hasAttribute('inert'));
            assert(e.doc.querySelector('.security-lock-actions [data-security-action="unlock"]'));
            assert.equal(e.doc.querySelector('#security-unlock'), null);
            e.close();
        }
    });
    await test('AS09 unlock and failure state are actionable', async () => {
        let e = env('lock', { session: { locked: true, returnTo: 'settings' } });
        e.input('#security-unlock', 'fixture');
        e.click('[data-security-action="unlock"]');
        await wait();
        assert.equal(e.S.session().locked, false);
        assert.equal(e.navigation.at(-1).file, 'mobile-settings.html');
        e.close();
        e = env('lock', { query: 'scenario=wrong-passphrase', session: { locked: true } });
        e.input('#security-unlock', 'wrong');
        e.click('[data-security-action="unlock"]');
        await wait();
        assert(e.doc.querySelector('[role="alert"]'));
        assert.equal(e.doc.querySelector('#security-unlock').value, '');
        assert.equal(e.S.session().locked, true);
        e.close();
    });
    await test('W46/47/48 contacts direct editor, name/memo validation, persistence and delete sheet', async () => {
        const e = env('contacts');
        assert.equal(e.doc.querySelectorAll('[data-edit-contact]').length, 2);
        assert(e.doc.querySelector('.secondary-header-end [data-contact-command="add"] svg'));
        assert(!e.doc.querySelector('#settings-detail-content [data-contact-command="add"]'));
        for (const row of e.doc.querySelectorAll('[data-edit-contact]')) {
            const contact = e.S.contacts().find((item) => item.id === row.dataset.editContact);
            const address = row.querySelector('.contacts-address-short');
            assert.equal(address.title, contact.address);
            assert.equal(address.textContent, contact.address.slice(0, 7) + '…' + contact.address.slice(-7));
            const tag = row.querySelector('.contacts-name-line .contacts-memo-tag');
            assert.equal(Boolean(tag), Boolean(contact.memo));
        }
        e.click('[data-contact-command="add"]');
        assert(!e.doc.querySelector('.contacts-editor-avatar'));
        assert(!e.doc.querySelector('[data-contact-command="share"]'));
        assert(!e.doc.querySelector('[data-contact-command="ask-delete"]'));
        const style = e.doc.createElement('style');
        style.textContent = fs.readFileSync(path.join(base, 'mobile-contacts-flow.css'), 'utf8');
        e.doc.head.append(style);
        const editor = e.doc.querySelector('.contacts-page-editor');
        const actions = editor.querySelector('.contacts-editor-actions');
        assert.equal(e.w.getComputedStyle(editor).display, 'flex');
        assert.equal(e.w.getComputedStyle(editor).flexDirection, 'column');
        assert.equal(e.w.getComputedStyle(actions).marginTop, 'auto');
        assert.equal(editor.lastElementChild, actions);
        assert.equal(actions.querySelectorAll('button').length, 1);
        assert(!e.doc.querySelector('[data-contact-command="cancel"]'));
        assert(e.doc.querySelector('.contacts-address-entry textarea#contact-address'));
        assert(e.doc.querySelector('.contacts-address-entry [data-contact-command="scan"] svg'));
        assert(!e.doc.querySelector('#contact-memo'));
        e.input('#contact-address', e.w.FresnicaAccountUI.publicAddress(50));
        e.click('[data-contact-command="save"]');
        assert(e.doc.querySelector('[role="alert"]'));
        e.input('#contact-name', 'New contact');
        e.click('#contact-memo-type');
        assert.equal(e.doc.querySelector('#contact-memo-type').getAttribute('aria-expanded'), 'true');
        assert.equal(e.doc.querySelectorAll('.contacts-memo-options [role="option"]').length, 5);
        e.click('[data-contact-memo-option="id"]');
        assert.equal(e.doc.querySelector('#contact-memo-type').dataset.memoType, 'id');
        e.input('#contact-memo', '18446744073709551616');
        e.click('[data-contact-command="save"]');
        assert(e.doc.querySelector('[role="alert"]'));
        e.input('#contact-memo', '000123');
        e.click('[data-contact-command="save"]');
        await wait();
        assert.equal(e.S.contacts().length, 3);
        const created = e.S.contacts().at(-1);
        assert.equal(created.memo, '123');
        const createdRow = e.doc.querySelector('[data-edit-contact="' + created.id + '"]');
        assert.equal(createdRow.querySelector('.contacts-name-line .contacts-memo-tag').textContent, 'ID: 123');
        e.click('[data-edit-contact="' + created.id + '"]');
        assert(e.doc.querySelector('#contact-name'));
        assert(e.doc.querySelector('.contacts-editor-avatar'));
        assert.equal(e.doc.querySelector('#contact-address').value, created.address);
        assert(e.doc.querySelector('.secondary-header-end [data-contact-command="share"] svg'));
        e.click('[data-contact-command="share"]');
        assert(e.doc.querySelector('.contacts-inline-share textarea').value.includes(created.address));
        const editing = e.doc.querySelector('.contacts-page-editor');
        assert(editing.lastElementChild.classList.contains('contacts-editor-actions'));
        assert.equal(editing.lastElementChild.querySelectorAll('button').length, 2);
        e.click('[data-contact-command="close-share"]');
        e.click('[data-contact-command="ask-delete"]');
        const confirmation = e.doc.querySelector('.contacts-delete-overlay [role="dialog"]');
        assert(confirmation);
        assert(confirmation.textContent.includes(created.name));
        assert.equal(confirmation.querySelectorAll('button').length, 2);
        assert(!confirmation.querySelector('button[data-contact-dismiss]'));
        e.click('[data-contact-command="keep"]');
        assert(!e.doc.querySelector('.contacts-delete-overlay'));
        assert.equal(e.S.contacts().length, 3);
        e.click('[data-contact-command="ask-delete"]');
        e.click('[data-contact-command="delete"]');
        await wait();
        assert.equal(e.S.contacts().length, 2);
        e.close();
    });
    await test('W49 scanner preserves name draft and fills address/Memo; closed scanner callback is retired', async () => {
        const e = env('contacts');
        e.click('[data-contact-command="add"]');
        e.input('#contact-name', 'Draft stays');
        e.click('[data-contact-command="scan"]');
        await wait(300);
        assert(e.doc.querySelector('.contacts-contact-scanner .contacts-scanner-frame svg'));
        assert(!e.doc.querySelector('.contacts-contact-scanner [data-contact-command="cancel"]'));
        e.click('.contacts-send-torch');
        assert.equal(e.doc.querySelector('.contacts-send-torch').getAttribute('aria-pressed'), 'true');
        await wait(1150);
        assert.equal(e.doc.querySelector('#contact-name').value, 'Draft stays');
        assert.equal(e.doc.querySelector('#contact-memo-type').dataset.memoType, 'id');
        assert(e.doc.querySelector('#contact-address').value.startsWith('G'));
        let called = false;
        const handle = e.w.FresnicaContacts.openScanner({
            onScan: () => {
                called = true;
            },
        });
        handle.close();
        await wait(1450);
        assert.equal(called, false);
        e.close();
    });
    await test('W26 shared picker carries Memo and is invalidated by a context change', async () => {
        const e = env('security');
        let chosen;
        e.w.FresnicaContacts.openPicker({
            onPick: (row) => {
                chosen = row;
            },
        });
        e.click('[data-recipient="contact:contact-exchange"]');
        assert.equal(chosen.memoType, 'id');
        assert.equal(chosen.memo, '20261130');
        assert(!e.doc.querySelector('.contacts-shared-overlay'));
        e.w.FresnicaContacts.openPicker({
            onPick: () => {
                throw new Error('Stale picker fired');
            },
        });
        e.S.setNetwork('testnet');
        assert(!e.doc.querySelector('.contacts-shared-overlay'));
        e.close();
    });
    await test('Quick pending backup lets other examples open without clearing pending data', async () => {
        for (const file of ['mobile-demo-1-1.html', 'mobile-activity.html', 'mobile-settings-detail.html']) {
            const e = env(file === 'mobile-settings-detail.html' ? 'account-create' : 'none', {
                file,
                query: 'context=first',
                quick: true,
                session: { pendingAccountId: 'demo-1', networkConfirmed: false, onboardingFixture: true },
            });
            e.S.saveAccounts(
                e.S.accounts().map((account) =>
                    account.id === 'demo-1' ? { ...account, backupStatus: 'pending' } : account
                )
            );
            const before = JSON.stringify(e.S.accounts());
            e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
            await wait(20);
            assert.deepEqual(e.navigation, []);
            assert.equal(e.S.session().pendingAccountId, 'demo-1');
            assert.equal(e.S.session().networkConfirmed, false);
            assert.equal(JSON.stringify(e.S.accounts()), before);
            e.close();
        }
        const e = env('none', { file: 'mobile-demo-1-1.html', query: 'scenario=pending-backup', quick: true });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert.equal(e.navigation.at(-1).params.view, 'account-backup-pending');
        assert.equal(
            e.S.accounts().find((account) => account.id === e.S.session().pendingAccountId).backupStatus,
            'pending'
        );
        e.close();
    });
    await test('Pending review exit preserves locale/theme, while resume errors and full-input gate remain', async () => {
        const e = env('account-backup-pending', {
            query: 'lang=zh&scenario=resume-error',
            quick: true,
            settings: { themeMode: 'dark' },
        });
        const exit = e.doc.querySelector('[data-account-review-exit]');
        const target = new URL(exit.href);
        assert.equal(target.pathname.split('/').at(-1), 'index.html');
        assert(!target.searchParams.has('quick'));
        assert.equal(target.searchParams.get('theme'), 'dark');
        assert.equal(target.searchParams.get('lang'), 'zh');
        assert(!target.searchParams.has('scenario'));
        e.click('[data-account-action="resume"]');
        await wait();
        assert(e.doc.querySelector('[role="alert"]'));
        assert.equal(e.doc.querySelectorAll('.accounts-backup-word').length, 0);
        assert(e.doc.querySelector('[data-account-review-exit]'));
        e.close();
        const strict = env('account-backup-pending');
        assert(!strict.doc.querySelector('[data-account-review-exit]'));
        assert(strict.doc.querySelector('[data-account-action="resume"]').disabled);
        strict.close();
    });
    await test('RT01 lock/pending/network/first-use precedence and startup error has no retry', async () => {
        let e = env('none', {
            file: 'mobile-demo-1-1.html',
            session: { locked: true, pendingAccountId: 'demo-1', networkConfirmed: false },
        });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert.equal(e.navigation.at(-1).params.view, 'lock');
        e.close();
        e = env('none', {
            file: 'mobile-demo-1-1.html',
            session: { pendingAccountId: 'demo-1', networkConfirmed: false },
        });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert.equal(e.navigation.at(-1).params.view, 'account-backup-pending');
        e.close();
        e = env('none', { file: 'mobile-demo-1-1.html', query: 'scenario=first-use&start=1' });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert.equal(e.navigation.at(-1).params.view, 'network');
        e.close();
        e = env('none', { file: 'mobile-demo-1-1.html', session: { networkConfirmed: true, onboardingFixture: true } });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert.equal(e.navigation.at(-1).params.view, 'add-account');
        e.close();
        e = env('none', { file: 'mobile-demo-1-1.html', query: 'scenario=startup-error' });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert(e.doc.querySelector('.session-root-screen'));
        assert.equal(e.doc.querySelectorAll('.session-root-screen button').length, 0);
        e.close();
    });
    await test('RT02 empty-network sample preserves existing accounts and selects Settings first', async () => {
        const e = env('none', { file: 'mobile-demo-1-1.html', query: 'scenario=empty-network&start=1' });
        const normalFixture = [
            {
                id: 'retained-normal',
                name: 'Unchanged',
                address: e.w.FresnicaAccountUI.publicAddress(10),
                identityKind: 'classic',
                networkId: 'mainnet',
            },
        ];
        e.S.set('accounts', normalFixture);
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-session-flow.js'), 'utf8'));
        await wait(20);
        assert.equal(e.S.network(), 'testnet');
        assert.equal(e.S.accounts().length, 1);
        assert.equal(e.S.accounts()[0].identityKind, 'contract');
        assert.equal(e.S.activeAccount(), null);
        assert.equal(e.navigation.at(-1).file, 'mobile-settings.html');
        assert.equal(JSON.stringify(e.S.get('accounts')), JSON.stringify(normalFixture));
        e.close();
    });
    await test('AS17 compact backup chips change fixture language and length without extra form rows', () => {
        const e = env('account-backup', { query: 'context=add&lang=zh', quick: true });
        const words = () => [...e.doc.querySelectorAll('.accounts-backup-word b')].map((node) => node.textContent);
        const overlay = e.doc.querySelector('.settings-detail-sheet-overlay');
        assert.equal(e.doc.querySelector('#settings-detail-title').textContent, '备份助记词');
        assert.equal(e.doc.querySelector('.accounts-backup-hero'), null);
        assert.equal(e.doc.querySelectorAll('.accounts-backup-chip').length, 2);
        assert.equal(words().length, 12);
        assert(!e.doc.querySelector('.secondary-back').hidden);
        e.click('[data-picker-kind="language"]');
        assert(!overlay.hidden);
        assert.equal(overlay.querySelectorAll('[role="radio"]').length, 3);
        assert.equal(overlay.querySelector('[aria-checked="true"]').dataset.backupValue, 'english');
        e.click('[data-backup-value="zh-TW"]');
        assert(overlay.hidden);
        assert(words().every((word) => word.startsWith('範')));
        e.click('[data-picker-kind="length"]');
        assert.equal(overlay.querySelectorAll('[role="radio"]').length, 2);
        e.click('[data-backup-value="24"]');
        assert.equal(words().length, 24);
        const previous = words();
        const refresh = e.doc.querySelector('[data-account-action="backup-regenerate"]');
        assert(refresh.closest('.accounts-as17-backup'));
        assert.equal(e.doc.querySelector('.secondary-header [data-account-action="backup-regenerate"]'), null);
        assert.equal(refresh.textContent, '换一组助记词');
        assert.equal(refresh.parentElement.previousElementSibling.querySelectorAll('.accounts-backup-word').length, 24);
        assert.equal(refresh.hasAttribute('aria-haspopup'), false);
        e.click('[data-account-action="backup-regenerate"]');
        assert(overlay.hidden);
        assert.equal(overlay.dataset.backupPicker, undefined);
        assert.notDeepEqual(words(), previous);
        assert.equal(words().length, 24);
        assert(words().every((word) => word.startsWith('範')));
        const regenerated = words();
        e.click('[data-account-action="verify-start"]');
        assert.equal(e.doc.querySelectorAll('[data-verification-word]').length, 3);
        e.click('[data-account-action="show-phrase"]');
        assert.deepEqual(words(), regenerated);
        e.click('[data-picker-kind="length"]');
        e.click('.settings-detail-sheet-close');
        assert(overlay.hidden);
        assert.equal(words().length, 24);
        e.close();
    });
    await test('AS17 skip confirmation keeps the risk in the sheet and cancels without state changes', () => {
        const cases = [
            ['en', 'Skip backup verification?', 'losing this account permanently'],
            ['zh', '跳过备份验证？', '永久失去此账户'],
            ['zh-TW', '跳過備份驗證？', '永久失去此帳戶'],
        ];
        for (const [lang, title, risk] of cases) {
            for (const theme of ['light', 'dark']) {
                const e = env('account-backup', { query: 'context=add&lang=' + lang + '&theme=' + theme, quick: true });
                const overlay = e.doc.querySelector('.settings-detail-sheet-overlay');
                const words = e.doc.querySelector('.accounts-backup-words').textContent;
                const accounts = JSON.stringify(e.S.accounts());
                const session = JSON.stringify(e.S.session());
                assert.equal(e.doc.querySelector('#settings-detail-content .accounts-backup-risk'), null);
                assert(e.doc.querySelector('.accounts-backup-warning'));
                const open = (selector) => {
                    e.click(selector);
                    assert(!overlay.hidden);
                    assert.equal(overlay.dataset.backupPicker, 'skip');
                    assert.equal(e.doc.querySelector('#settings-detail-dialog-title').textContent, title);
                    assert(overlay.querySelector('.accounts-backup-risk').textContent.includes(risk));
                    assert.equal(e.doc.activeElement.dataset.accountAction, 'dialog-close');
                    assert.equal(e.navigation.length, 0);
                    assert.equal(JSON.stringify(e.S.accounts()), accounts);
                    assert.equal(JSON.stringify(e.S.session()), session);
                };
                const unchanged = () => {
                    assert(overlay.hidden);
                    assert.equal(e.doc.querySelector('.accounts-backup-words').textContent, words);
                    assert.equal(e.navigation.length, 0);
                    assert.equal(JSON.stringify(e.S.accounts()), accounts);
                    assert.equal(JSON.stringify(e.S.session()), session);
                };
                open('[data-account-action="verify-later"]');
                e.click('[data-account-action="dialog-close"]');
                unchanged();
                open('.secondary-back');
                e.click('.settings-detail-sheet-close');
                unchanged();
                open('[data-account-action="verify-later"]');
                overlay.click();
                unchanged();
                open('[data-account-action="verify-later"]');
                overlay.dispatchEvent(new e.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                unchanged();
                e.click('[data-account-action="backup-regenerate"]');
                assert(overlay.hidden);
                assert.equal(overlay.dataset.backupPicker, undefined);
                assert.notEqual(e.doc.querySelector('.accounts-backup-words').textContent, words);
                assert.equal(e.navigation.length, 0);
                assert.equal(JSON.stringify(e.S.accounts()), accounts);
                e.click('[data-account-action="verify-start"]');
                assert.equal(e.doc.querySelectorAll('[data-verification-word]').length, 3);
                assert.equal(e.doc.querySelector('[data-account-action="backup-regenerate"]'), null);
                e.close();
            }
        }
    });
    await test('AS17 later verification retains pending fixture and selected settings', () => {
        const e = env('account-backup', { query: 'context=add', quick: true });
        e.click('[data-picker-kind="length"]');
        e.click('[data-backup-value="24"]');
        e.click('[data-account-action="verify-later"]');
        assert.equal(e.navigation.length, 0);
        e.click('[data-account-action="verify-later-confirm"]');
        const pending = e.S.session();
        assert(pending.pendingAccountId);
        assert.equal(pending.backupPreview.length, 24);
        assert.equal(e.S.accounts().find((account) => account.id === pending.pendingAccountId).backupStatus, 'pending');
        assert.equal(e.navigation.at(-1).params.view, 'accounts');
        const accounts = e.S.accounts();
        e.close();
        const resumed = env('account-backup', {
            query: 'context=add&resume=true',
            quick: true,
            session: pending,
            accounts,
        });
        assert.equal(resumed.doc.querySelectorAll('.accounts-backup-word').length, 24);
        assert.equal(resumed.doc.querySelector('.accounts-backup-chip'), null);
        assert.equal(resumed.doc.querySelector('[data-account-action="backup-regenerate"]'), null);
        resumed.close();
    });
    await test('AS17 additional backup returns to Accounts; selection failure stays protected and pending', async () => {
        for (const failed of [false, true]) {
            const e = env('account-create', { query: failed ? 'scenario=backup-default-error' : '' });
            authorizeAccount(e);
            await wait();
            e.click('[data-account-action="verify-start"]');
            [0, 1, 2].forEach((i) => e.input('#backup-word-' + i, 'not the displayed word'));
            e.click('[data-account-action="verify-submit"]');
            assert(e.doc.querySelector('[role="alert"]'));
            assert.equal(e.S.accounts().at(-1).backupStatus, 'pending');
            const words = e.w.FresnicaAccountUI.words();
            [...e.doc.querySelectorAll('[data-verification-word]')].forEach((node, i) => {
                const position = Number(node.getAttribute('aria-label').match(/\d+/)[0]);
                e.input('#backup-word-' + i, words[position - 1]);
            });
            e.click('[data-account-action="verify-submit"]');
            await wait();
            if (failed) {
                assert.equal(e.S.accounts().at(-1).backupStatus, 'pending');
                assert(e.S.session().pendingAccountId);
                assert(e.doc.querySelector('#account-resume-passphrase'));
                assert(e.doc.querySelector('[role="alert"]'));
            } else {
                assert.equal(e.S.accounts().at(-1).backupStatus, 'confirmed');
                assert.equal(e.navigation.at(-1).params.view, 'accounts');
            }
            e.close();
        }
    });
    await test('AS18/19/21 invalid indexes and import errors stay in form; watch-only does not change active account', async () => {
        let e = env('account-import-phrase');
        e.input('#account-material', e.w.FresnicaAccountUI.words().join(' '));
        for (const value of ['', '1e2', '-1', '1.0']) {
            e.input('#account-index', value);
            authorizeAccount(e);
            assert(e.doc.querySelector('[role="alert"]'));
            assert.equal(e.S.accounts().length, 2);
        }
        e.close();
        e = env('account-import-secret', { query: 'scenario=account-exists' });
        e.input('#account-material', 'SAMPLE_SECRET_NOT_A_STELLAR_KEY');
        authorizeAccount(e);
        await wait();
        assert(e.doc.querySelector('[role="alert"]'));
        assert.equal(e.S.accounts().length, 2);
        e.close();
        for (const hidden of [false, true]) {
            e = env('account-watch-only', { query: 'context=add' });
            const accounts = e.S.accounts();
            const duplicate = accounts[1];
            e.S.saveAccounts(accounts.map((a) => (a.id === duplicate.id ? { ...a, hidden } : a)));
            const stored = JSON.stringify(e.S.accounts());
            const active = e.S.activeAccount().id;
            const backHref = e.doc.querySelector('.secondary-back').getAttribute('href');
            const addressDraft = '  ' + duplicate.address.toLowerCase() + '  ';
            e.input('#account-label', 'Kept duplicate draft');
            e.input('#account-address', addressDraft);
            e.click('[data-account-action="submit"]');
            await wait();
            assert.equal(e.doc.querySelector('[role="alert"]')?.textContent, e.w.FresnicaI18n.t('accounts.add.error'));
            assert.equal(JSON.stringify(e.S.accounts()), stored);
            assert.equal(e.S.activeAccount().id, active);
            assert.equal(e.navigation.length, 0);
            assert.equal(e.doc.querySelector('#account-label').value, 'Kept duplicate draft');
            assert.equal(e.doc.querySelector('#account-address').value, addressDraft);
            assert.equal(e.doc.querySelector('.secondary-back').getAttribute('href'), backHref);
            assert(!e.doc.querySelector('.secondary-back').hidden);
            assert(!e.doc.querySelector('[data-account-action="submit"]').disabled);
            e.close();
        }
        e = env('account-watch-only');
        const previous = e.S.activeAccount().id;
        const uniqueAddress = e.w.FresnicaAccountUI.publicAddress(77);
        e.input('#account-label', 'New public watch account');
        e.input('#account-address', '  ' + uniqueAddress.toLowerCase() + '  ');
        e.click('[data-account-action="submit"]');
        await wait();
        assert.equal(e.S.accounts().length, 3);
        assert.equal(e.S.accounts().at(-1).address, uniqueAddress);
        assert.equal(e.S.accounts().at(-1).name, 'New public watch account');
        assert.equal(e.S.accounts().at(-1).canSign, false);
        assert.equal(e.S.activeAccount().id, previous);
        assert.equal(e.navigation.at(-1).params.view, 'accounts');
        e.close();
        for (const networkId of ['mainnet', 'testnet']) {
            e = env('account-watch-only');
            const contractAddress = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM';
            e.S.saveAccounts([
                ...e.S.accounts(),
                {
                    id: 'contract-identity',
                    name: 'Hidden contract',
                    address: contractAddress,
                    networkId,
                    identityKind: 'contract',
                    hidden: true,
                    canSign: false,
                },
            ]);
            const active = e.S.activeAccount().id;
            e.input('#account-address', contractAddress);
            e.click('[data-account-action="submit"]');
            await wait();
            assert.equal(e.S.accounts().length, networkId === 'mainnet' ? 3 : 4);
            assert.equal(e.S.activeAccount().id, active);
            if (networkId === 'mainnet') {
                assert(e.doc.querySelector('[role="alert"]'));
                assert.equal(e.navigation.length, 0);
            } else {
                assert.equal(e.S.accounts().at(-1).networkId, 'mainnet');
                assert.equal(e.navigation.at(-1).params.view, 'accounts');
            }
            e.close();
        }
    });
    await test('AS12 preserves the full address and AS13 follows language changes without losing its draft', async () => {
        const e = env('account-details', { query: 'account=demo-1&lang=zh&scenario=rename-error' });
        const hero = e.doc.querySelector('.accounts-hero');
        const edit = hero.querySelector('[data-account-action="rename"]');
        assert(edit.querySelector('svg'));
        assert.equal(edit.getAttribute('aria-label'), '编辑名称');
        const card = hero.nextElementSibling;
        assert.equal(card.querySelectorAll('.accounts-pair').length, 2);
        assert.equal(card.querySelector('.accounts-pair-value').textContent, '经典账户');
        assert.equal(
            card.querySelector('.accounts-address-content .accounts-address-value').textContent,
            e.S.accounts()[0].address
        );
        e.click('[data-account-action="rename"]');
        const draft = e.input('#account-rename', 'Draft stays');
        e.w.FresnicaI18n.setLocale('en');
        assert.equal(e.doc.querySelector('#settings-detail-dialog-title').textContent, 'Edit account label');
        assert.equal(e.doc.querySelector('label[for="account-rename"]').textContent, 'Account label');
        assert.equal(draft.placeholder, 'Optional label');
        assert.equal(draft.value, 'Draft stays');
        assert.equal(e.doc.querySelector('.settings-detail-sheet-close').getAttribute('aria-label'), 'Close');
        assert.equal(e.doc.querySelector('[data-account-action="rename-save"]').textContent, 'Save label');
        e.click('[data-account-action="rename-save"]');
        await wait();
        assert.equal(
            e.doc.querySelector('[data-dialog-error] [role="alert"]').textContent,
            'Unable to update the account label. Try again.'
        );
        e.w.FresnicaI18n.setLocale('zh-TW');
        assert.equal(e.doc.querySelector('#settings-detail-dialog-title').textContent, '編輯帳戶名稱');
        assert.equal(
            e.doc.querySelector('[data-dialog-error] [role="alert"]').textContent,
            '無法更新帳戶名稱，請再試一次。'
        );
        assert.equal(draft.value, 'Draft stays');
        e.close();
    });
    await test('AS14 translates an open confirmation and its specific error without deleting a record', async () => {
        const e = env('account-details', { query: 'account=demo-1&lang=zh&scenario=pending-transaction' });
        e.click('[data-account-action="remove"]');
        e.w.FresnicaI18n.setLocale('en');
        assert.equal(e.doc.querySelector('#settings-detail-dialog-title').textContent, 'Delete local wallet record?');
        assert.equal(e.doc.querySelector('[data-account-action="remove-confirm"]').textContent, 'Delete local record');
        assert.equal(e.doc.querySelector('[data-account-action="dialog-close"]').textContent, 'Keep account');
        e.click('[data-account-action="remove-confirm"]');
        await wait();
        e.w.FresnicaI18n.setLocale('zh');
        assert.equal(
            e.doc.querySelector('[data-dialog-error] [role="alert"]').textContent,
            e.w.FresnicaFlow.t('accounts.delete.pendingError')
        );
        assert.equal(e.S.accounts().length, 2);
        e.close();
    });
    await test('AS13/14 rename and pending-transaction errors preserve existing local records', async () => {
        let e = env('account-details', { query: 'account=demo-1&scenario=rename-error' });
        e.click('[data-account-action="rename"]');
        e.input('#account-rename', 'Draft stays');
        e.click('[data-account-action="rename-save"]');
        await wait();
        assert.equal(e.doc.querySelector('#account-rename').value, 'Draft stays');
        assert(e.doc.querySelector('[role="alert"]'));
        assert.equal(e.S.accounts()[0].name, 'SuperWallet');
        e.close();
        e = env('account-details', { query: 'account=demo-1&scenario=pending-transaction' });
        e.click('[data-account-action="remove"]');
        e.click('[data-account-action="remove-confirm"]');
        await wait();
        assert(e.doc.querySelector('[role="alert"]'));
        assert.equal(e.S.accounts().length, 2);
        e.close();
    });
    await test('AS22/24 platform restrictions, protected-save error and multiple-signer clearing', async () => {
        let e = env('security', { query: 'platform=ios' });
        assert(!e.doc.querySelector('[data-security-toggle="screenshotProtection"]'));
        e.close();
        e = env('security', { query: 'scenario=save-error', settings: { developer: true } });
        e.click('[data-security-toggle="screenshotProtection"]');
        e.click('[data-security-action="allow-capture"]');
        e.click('[data-security-action="save"]');
        e.input('#flow-auth-passphrase', 'fixture');
        e.doc
            .querySelector('[data-auth-form]')
            .dispatchEvent(new e.w.Event('submit', { bubbles: true, cancelable: true }));
        await wait();
        assert.equal(e.S.security().screenshotProtection, true);
        assert(e.doc.querySelector('[data-review-surface="AS22"] #flow-auth-error').textContent);

        e.close();
        e = env('recovery', { query: 'account=demo-1&scenario=multiple-signers' });
        assert.equal(e.doc.querySelectorAll('[data-security-signer]').length, 2);
        e.input('#security-recovery-current', 'fixture');
        e.click('[data-security-action="reveal"]');
        await wait();
        assert(e.doc.querySelector('.security-material-output').value.includes('forest01'));
        e.click('[data-security-signer="demo-1-secondary"]');
        assert.equal(e.doc.querySelector('.security-material-output').value, '');
        assert(e.doc.querySelector('[data-security-action="reveal"]').disabled);
        e.input('#security-recovery-current', 'fixture');
        e.click('[data-security-action="reveal"]');
        await wait();
        assert.equal(e.doc.querySelector('.security-material-output').value, 'SAMPLE_SECRET_NOT_A_STELLAR_KEY');
        e.close();
        e = env('recovery', { query: 'scenario=recovery-unavailable' });
        assert(!e.doc.querySelector('#security-recovery-current'));
        assert(e.doc.querySelector('[data-security-action="hide"]'));
        e.close();
    });
    await test('W49 denied/blocked scanner paths retry successfully without stale callbacks', async () => {
        const e = env('contacts', { query: 'scenario=camera-blocked' });
        let chosen;
        e.w.FresnicaContacts.openScanner({
            onScan: (row) => {
                chosen = row;
            },
        });
        await wait();
        assert(e.doc.querySelector('[data-contact-command="settings"]'));
        e.click('[data-contact-command="settings"]');
        await wait(1450);
        assert(chosen.address.startsWith('G'));
        assert.equal(chosen.memoType, 'id');
        e.close();
    });
    await test('DS16 native menu groups, account count, conditional lock and support-failure route', async () => {
        let e = env('none', { file: 'mobile-settings.html' });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-settings-home.js'), 'utf8'));
        assert.equal(e.doc.querySelectorAll('.settings-home-group').length, 4);
        assert.equal(e.doc.querySelectorAll('[data-settings-home-view]').length, 9);
        assert(e.doc.querySelector('[data-settings-home-view="accounts"]').textContent.includes('2 accounts'));
        assert(e.doc.querySelector('[data-settings-lock]'));
        e.click('[data-settings-lock]');
        assert.equal(e.S.session().locked, true);
        assert.equal(e.navigation.at(-1).params.view, 'lock');
        e.close();
        e = env('none', { file: 'mobile-settings.html', accounts: [], query: 'scenario=support-error' });
        e.w.eval(fs.readFileSync(path.join(base, 'mobile-settings-home.js'), 'utf8'));
        assert(!e.doc.querySelector('[data-settings-lock]'));
        e.click('[data-settings-support]');
        assert.equal(e.navigation.at(-1).params.view, 'support');
        e.close();
    });
    await test('A native copy resolves in English, Simplified Chinese and Traditional Chinese', async () => {
        const classicLabel = { en: 'Classic account', zh: '经典账户', 'zh-TW': '經典帳戶' };
        for (const language of Object.keys(classicLabel)) {
            for (const view of [
                'accounts',
                'add-account',
                'account-create',
                'account-import-phrase',
                'account-hd',
                'account-details',
                'account-backup-pending',
                'security',
                'recovery',
                'passphrase',
                'lock',
                'contacts',
            ]) {
                const e = env(view, { query: 'lang=' + language });
                const content = e.doc.querySelector('#settings-detail-content').textContent;
                assert(
                    !/\b(?:accounts\.(?:add|select)|recovery\.(?:title|warning)|contacts\.(?:name|local)|passphrase\.policy)\./.test(
                        content
                    ),
                    view + ': unresolved dictionary key'
                );
                if (view === 'accounts') {
                    assert.equal(
                        e.doc.querySelector('.accounts-row-tags .accounts-tag').textContent,
                        classicLabel[language]
                    );
                }
                e.close();
            }
        }
    });
    await test('AS07 Show phrase clears verification answers; network changes retire sensitive drafts', async () => {
        let e = env('account-backup');
        e.click('[data-account-action="verify-start"]');
        e.input('#backup-word-0', 'old answer');
        e.click('[data-account-action="show-phrase"]');
        e.click('[data-account-action="verify-start"]');
        assert([...e.doc.querySelectorAll('[data-verification-word]')].every((input) => input.value === ''));
        assert(e.doc.querySelector('[data-account-action="verify-submit"]').disabled);
        e.S.setNetwork('testnet');
        assert(e.doc.querySelector('#account-resume-passphrase'));
        e.close();
        e = env('account-create');
        e.click('[data-account-action="submit"]');
        e.input('#account-passphrase', 'fixture');
        e.S.setNetwork('testnet');
        assert.equal(e.doc.querySelector('#account-passphrase'), null);
        assert.equal(e.S.accounts().length, 2);
        e.close();
    });
    await test('Quick review: empty creation, backup verification, and password change remain navigable', async () => {
        let e = env('account-create', { query: 'context=first&quick=0', quick: true, accounts: [] });
        authorizeAccount(e, '');
        await wait();
        assert.equal(e.S.accounts().length, 1);
        assert.equal(e.S.accounts()[0].active, true);
        assert.equal(e.doc.querySelectorAll('.accounts-backup-word').length, 12);
        e.click('[data-account-action="verify-start"]');
        e.click('[data-account-action="verify-submit"]');
        await wait();
        assert.equal(e.S.accounts()[0].backupStatus, 'confirmed');
        assert.equal(e.navigation.at(-1).file, 'mobile-demo-1-1.html');
        e.close();
        e = env('account-import-phrase', { query: 'context=first', quick: true, accounts: [] });
        authorizeAccount(e, '');
        await wait();
        assert.equal(e.S.accounts().length, 1);
        e.close();
        e = env('passphrase', { quick: true });
        e.click('[data-security-action="change"]');
        await wait();
        assert.equal(e.S.session().locked, false);
        e.close();
        e = env('lock', { query: 'scenario=wrong-passphrase', quick: true, session: { locked: true } });
        assert.equal(e.doc.querySelector('#security-unlock'), null);
        assert.equal(e.doc.querySelector('[data-security-action="biometric"]'), null);
        assert.equal(e.doc.querySelector('.security-flow-phone .security-footnote'), null);
        assert.equal(e.doc.querySelector('[data-security-action="unlock"]').disabled, false);
        e.click('[data-security-action="unlock"]');
        await wait();
        assert.equal(e.S.session().locked, false);
        assert.equal(e.navigation.at(-1).file, 'mobile-demo-1-1.html');
        e.close();
    });
    const output = {
        generatedAt: new Date().toISOString(),
        method: 'jsdom actual-host interaction tests with isolated fixture storage and navigation recorder',
        passed: records.filter((r) => r.passed).length,
        total: records.length,
        runtimeErrors: errors,
        tests: records,
    };
    fs.writeFileSync(path.join(__dirname, 'qa-A-results.json'), JSON.stringify(output, null, 2));
    if (records.some((r) => !r.passed) || errors.length) process.exitCode = 1;
})();
