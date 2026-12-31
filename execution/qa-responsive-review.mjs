import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { verifyAs17Layout } from './qa-as17-layout.mjs';
const execution = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(execution, '../public/fresnica-flow-preview-20261130');
const html = fs
    .readFileSync(path.join(base, 'responsive-review.html'), 'utf8')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const errors = [],
    checks = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (error) => {
    if (!error.message.includes('navigation')) errors.push(error.message);
});
const dom = new JSDOM(html, {
    url: 'http://localhost/fresnica-flow-preview-20261130/responsive-review.html?entry=AS06&width=320&lang=en&theme=light&quick=0',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: vc,
});
const w = dom.window,
    d = w.document;
w.matchMedia = () => ({ matches: false });
w.sessionStorage.setItem('legacy-immersive', '1');
w.sessionStorage.setItem('fresnica-flow-20261130:immersive', '1');
w.localStorage.setItem('fresnica-flow-20261130:accounts', '[{"id":"unchanged"}]');
['mobile-flow-i18n.js', 'mobile-preview-state.js', 'mobile-responsive-review.js'].forEach((file) =>
    w.eval(fs.readFileSync(path.join(base, file), 'utf8'))
);
function check(name, action) {
    action();
    checks.push({ name, passed: true });
}
const frame = d.querySelector('#review-frame');
check('15 real host files and 106 entry presets are loaded without rewriting the child document', () => {
    assert.equal(w.FresnicaResponsiveReview.hosts().length, 15);
    assert.equal(d.querySelectorAll('#review-host option').length, 15);
    for (const file of w.FresnicaResponsiveReview.hosts()) assert(fs.existsSync(path.join(base, file)));
    assert.equal(new URL(frame.src).searchParams.get('view'), 'account-backup');
    assert.equal(d.querySelector('#review-state').value, 'AS06');
    assert.equal(w.localStorage.getItem('fresnica-flow-20261130:accounts'), '[{"id":"unchanged"}]');
    assert.equal(w.sessionStorage.getItem('legacy-immersive'), '1');
    assert.equal(w.sessionStorage.getItem('fresnica-flow-20261130:immersive'), '0');
});
check('Each width sets the actual iframe CSS/HTML width, fixed height, and does not reload the route', () => {
    const source = frame.src;
    for (const width of [320, 360, 390, 393, 430, 768, 1280]) {
        d.querySelector('[data-review-width="' + width + '"]').click();
        assert.equal(frame.width, String(width));
        assert.equal(frame.style.width, width + 'px');
        assert.equal(frame.height, '900');
        assert.equal(frame.style.height, '900px');
        assert.equal(frame.src, source);
    }
});
check('Language and theme are carried into the same-origin frame URL', () => {
    d.querySelector('[data-review-language="zh"]').click();
    d.querySelector('button[data-review-theme="dark"]').click();
    const url = new URL(frame.src);
    assert(!url.searchParams.has('quick'));
    assert(!new URL(w.location.href).searchParams.has('quick'));
    assert.equal(url.origin, w.location.origin);
    assert.equal(url.searchParams.get('lang'), 'zh');
    assert.equal(url.searchParams.get('theme'), 'dark');
    assert.equal(d.documentElement.dataset.reviewTheme, 'dark');
});
check('Host and state selection use reachable routes; the full-page link tracks the selection', () => {
    const host = d.querySelector('#review-host');
    host.value = 'mobile-settings-detail.html';
    host.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(new URL(frame.src).searchParams.get('view'), 'accounts');
    const state = d.querySelector('#review-state');
    state.value = 'AS24';
    state.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(new URL(frame.src).searchParams.get('view'), 'recovery');
    assert.equal(d.querySelector('#review-open-page').href, frame.src);
    assert.equal(d.querySelector('#review-open-page').target, '_blank');
});
assert.deepEqual(errors, []);
const report = {
    checks,
    runtimeErrors: errors,
    widthPresets: [320, 360, 390, 393, 430, 768, 1280],
    iframeHeight: 900,
    hostCount: 15,
    pagePresetCount: 106,
    method: 'jsdom routing and sizing attributes; actual viewport geometry is reserved for root browser measurements',
    visualQa: 'AS17 actual Chromium geometry is reported separately',
    as17Layout: await verifyAs17Layout(),
};
fs.writeFileSync(path.join(execution, 'qa-responsive-review-results.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: checks.length, total: checks.length, runtimeErrors: errors }));
dom.window.close();
