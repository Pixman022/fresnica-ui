import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
const execution = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(execution, '../public/fresnica-flow-preview-20261130');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (error) => {
    if (!error.message.includes('navigation')) errors.push(error.message);
});
const dom = new JSDOM(html, {
    url: 'http://localhost/fresnica-flow-preview-20261130/index.html?lang=en&quick=0',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: vc,
});
const w = dom.window,
    d = w.document;
w.matchMedia = () => ({ matches: false });
const legacyKey = 'fresnica-v3-motion-preview:accounts';
w.localStorage.setItem(legacyKey, 'original-v3-must-stay');
w.localStorage.setItem('fresnica-flow-20261130:accounts', '[{"id":"kept-until-reset"}]');
w.sessionStorage.setItem('legacy-session', 'keep');
w.sessionStorage.setItem('fresnica-flow-20261130:test-session', 'clear');
['mobile-flow-i18n.js', 'mobile-preview-state.js', 'mobile-flow-index.js'].forEach((file) =>
    w.eval(fs.readFileSync(path.join(base, file), 'utf8'))
);
const checks = [];
function check(name, run) {
    run();
    checks.push({ name, passed: true });
}
check('107 applicable entries, eight groups, and no fabricated AS26/W51 route', () => {
    assert(!new URL(w.location.href).searchParams.has('quick'));
    assert.equal(w.FresnicaFlowIndex.count, 107);
    assert.equal(d.querySelectorAll('.flow-entry').length, 107);
    assert.equal(d.querySelectorAll('.flow-entry-group').length, 8);
    assert(!d.querySelector('#audit-AS26'));
    assert(!d.querySelector('#audit-W51'));
    assert(d.querySelector('[data-copy="scopeBody"]').textContent.includes('AS26'));
    assert.equal(w.localStorage.getItem(legacyKey), 'original-v3-must-stay');
    assert(w.localStorage.getItem('fresnica-flow-20261130:accounts'));
});
check('W45 renders localized example names without changing the fixture routes', () => {
    const item = d.querySelector('#audit-W45');
    const scene = w.FresnicaFlowScenes.records.find(({ id }) => id === 'W45');
    const expected = { en: 'Swap', zh: '兑换', 'zh-TW': '兌換' };
    assert.equal(scene.examples.length, 33);
    for (const [lang, swap] of Object.entries(expected)) {
        d.querySelector(`[data-index-language="${lang}"]`).click();
        const names = scene.examples.map(w.FresnicaFlowScenes.sceneLabel);
        assert.equal(new Set(names).size, 33);
        assert.equal(names[2], swap);
        assert(!names.includes('swapped xlm'));
        if (lang === 'en') assert(names.every((label) => /^[A-Z]/.test(label)));
        else assert(names.every((label) => /[\u3400-\u9fff]/.test(label)));
        assert.equal(new URL(scene.examples[2].route, w.location.href).searchParams.get('tx'), 'swapped-xlm');
        assert(item);
    }
    d.querySelector('[data-index-language="en"]').click();
});
check('Every primary/scenario URL is a real host in this version', () => {
    const entries = w.FresnicaFlowIndex.entries();
    assert(entries.every((entry) => entry.route));
    const home = entries.find((entry) => entry.id === 'W01');
    const homeFixture = (scenario) =>
        home.examples.find(
            (option) => new URL(option.route, w.location.href).searchParams.get('scenario') === scenario
        );
    assert.equal(homeFixture('stale')?.labelEn, 'Cached balances');
    assert(!homeFixture('quote-unavailable'));
    assert.equal(entries.find((entry) => entry.id === 'AS09').examples.length, 0);
    const visibleScenarios = (id) =>
        entries
            .find((entry) => entry.id === id)
            .examples.map((example) => new URL(example.route, w.location.href).searchParams.get('scenario'));
    assert.deepEqual(Array.from(visibleScenarios('AS08')), ['wrong-passphrase', 'system-auth-repair']);
    assert.deepEqual(Array.from(visibleScenarios('AS25')), ['change-error']);
    const scan = entries.find((entry) => entry.id === 'W34');
    assert(!scan.examples.some((example) => example.route.includes('scenario=photo-cancelled')));
    assert(scan.examples.some((example) => example.route.includes('scenario=photo-empty')));
    const revokeError = entries
        .find((entry) => entry.id === 'DS15')
        .examples.map((example) => new URL(example.route, w.location.href))
        .find((example) => example.searchParams.get('scenario') === 'connected-revoke-failed');
    assert.equal(revokeError?.searchParams.get('review'), 'connected');
    for (const entry of entries)
        for (const route of [entry.route, ...entry.examples.map((item) => item.route)]) {
            const url = new URL(route, w.location.href);
            assert.equal(url.origin, w.location.origin);
            assert(url.pathname.includes('/fresnica-flow-preview-20261130/'));
            assert(fs.existsSync(path.join(base, path.basename(url.pathname))));
        }
});
check('ID search, clear and group filter retain the relevant real entries', () => {
    const search = d.querySelector('#flow-search');
    search.value = 'AS25';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(d.querySelectorAll('.flow-entry').length, 1);
    assert(d.querySelector('#audit-AS25'));
    d.querySelector('#flow-clear-search').click();
    assert.equal(d.querySelectorAll('.flow-entry').length, 107);
    d.querySelector('[data-flow-group="contacts"]').click();
    assert.equal(d.querySelectorAll('.flow-entry').length, 4);
    assert(d.querySelector('#audit-W49'));
    d.querySelector('[data-flow-group="all"]').click();
    assert.equal(d.querySelectorAll('.flow-entry').length, 107);
});
check('Language/theme controls update copy, ARIA state and destination query', () => {
    d.querySelector('[data-index-language="zh"]').click();
    assert(d.querySelector('#flow-hero-title').textContent.includes('从入口'));
    assert.equal(d.documentElement.lang, 'zh-CN');
    d.querySelector('button[data-index-theme="dark"]').click();
    assert.equal(d.documentElement.dataset.indexTheme, 'dark');
    const route = new URL(d.querySelector('[data-flow-route="AS02"]').href);
    assert.equal(route.searchParams.get('lang'), 'zh');
    assert.equal(route.searchParams.get('theme'), 'dark');
    assert(!route.searchParams.has('quick'));
    d.querySelector('[data-index-language="zh-TW"]').click();
    assert(d.querySelector('#flow-hero-title').textContent.includes('從入口'));
    d.querySelector('[data-index-language="en"]').click();
    assert(d.querySelector('#audit-AS02 h4').textContent.includes('Create your first wallet'));
});
check('Explicit reset clears only new-version state and does not resurrect cached preferences', () => {
    w.FresnicaPreviewState.saveSettings({ developerMode: true, themeMode: 'dark' });
    d.querySelector('#flow-reset-open').click();
    assert(d.querySelector('#flow-reset-dialog').hasAttribute('open'));
    assert(w.localStorage.getItem('fresnica-flow-20261130:accounts'));
    d.querySelector('#flow-reset-confirm').click();
    assert.equal(w.localStorage.getItem('fresnica-flow-20261130:accounts'), null);
    assert.equal(w.sessionStorage.getItem('fresnica-flow-20261130:test-session'), null);
    assert.equal(w.localStorage.getItem(legacyKey), 'original-v3-must-stay');
    assert.equal(w.sessionStorage.getItem('legacy-session'), 'keep');
    const settings = JSON.parse(w.localStorage.getItem('fresnica-flow-20261130:settings'));
    assert.equal(settings.developerMode, undefined);
    assert.equal(settings.themeMode, 'dark');
    assert.equal(settings.language, 'en');
    assert(!d.querySelector('#flow-index-notice').hidden);
});
check('Empty personal-list examples hide saved rows without clearing them or leaking review edits', () => {
    const entries = w.FresnicaFlowIndex.entries();
    const storage = w.localStorage;
    const key = 'wallet:mainnet:demo-1:swap-history';
    const stateFile = fs.readFileSync(path.join(base, 'mobile-preview-state.js'), 'utf8');
    const prefix = 'fresnica-flow-20261130:';
    for (const id of ['W23', 'W42', 'DS01', 'DS02', 'DS03']) {
        const route = entries
            .find((entry) => entry.id === id)
            .examples.find(
                (example) =>
                    new URL(example.route, dom.window.location.href).searchParams.get('review') === 'empty-personal'
            )?.route;
        assert(route, id);
    }
    for (const name of ['recent', 'my-dapps', 'tracked-assets', key]) storage.setItem(prefix + name, '[1]');
    storage.setItem(prefix + 'recentFailure', 'true');
    storage.setItem(prefix + 'network', '"testnet"');
    const visit = (query) => {
        dom.reconfigure({ url: 'http://localhost/fresnica-flow-preview-20261130/mobile-dapps.html' + query });
        w.eval(stateFile);
        return w.FresnicaPreviewState;
    };
    const empty = visit('?review=empty-personal');
    assert.equal(empty.network(), 'testnet');
    assert.equal(empty.get('recentFailure', false), false);
    for (const name of ['recent', 'my-dapps', 'tracked-assets', key]) {
        assert.equal(empty.get(name, []).length, 0);
        assert.equal(empty.set(name, [2]), true);
        assert.equal(empty.get(name, [])[0], 2);
        assert.equal(storage.getItem(prefix + name), '[1]');
    }
    const normal = visit('');
    assert.equal(normal.get('recentFailure'), true);
    for (const name of ['recent', 'my-dapps', 'tracked-assets', key]) assert.equal(normal.get(name)[0], 1);
});
assert.deepEqual(errors, []);
const report = {
    method: 'jsdom actual index DOM, real coverage URLs, scoped storage assertions',
    checks,
    runtimeErrors: errors,
    entryCount: 107,
    exampleCount: w.FresnicaFlowIndex.entries().reduce((count, row) => count + row.examples.length, 0),
    visualQa: 'pending root browser verification',
};
fs.writeFileSync(path.join(execution, 'qa-flow-index-results.json'), JSON.stringify(report, null, 2) + '\n');
console.log(
    JSON.stringify({
        passed: checks.length,
        total: checks.length,
        runtimeErrors: errors,
        entries: report.entryCount,
        examples: report.exampleCount,
    })
);
dom.window.close();

// Exercise the same directory records against the real sample control implementation.
await import('./qa-review-tabs.mjs');
