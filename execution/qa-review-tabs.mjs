import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const directory = new URL('../public/fresnica-flow-preview-20261130/', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, directory), 'utf8');
const base = 'http://localhost/fresnica-flow-preview-20261130/';
const html = '<div class="home11-display"><main class="home11-phone"></main></div>';
const dom = new JSDOM(html, { url: base + 'mobile-activity.html', runScripts: 'outside-only' });
const w = dom.window;
w.matchMedia = () => ({ matches: false });
for (const script of ['mobile-flow-i18n.js', 'mobile-preview-state.js', 'mobile-flow-core.js', 'mobile-flow-index.js'])
    w.eval(read(script));
const script = read('mobile-review-tabs.js');
const contextual = new Set(
    'AS13 AS14 W06 W10 W11 W12 W14 W15 W16 W18 W20 W21 W22 W25 W26 W27 W28 W29 W30 W38 W39 W40 W41 W44 W47 W48 W49 W50 DS03 DS04 DS06 DS07 DS08 DS09 DS10 DS11 DS12 DS13 DS14 DS21 DS26'.split(
        ' '
    )
);
const attachPhone = () => {
    const oldPhone = w.document.querySelector('.home11-phone');
    const phone = w.document.createElement('main');
    phone.className = 'home11-phone';
    oldPhone.replaceWith(phone);
    return phone;
};
let grouped = 0,
    routes = 0;
const hosts = new Set();
for (const entry of w.FresnicaFlowScenes.records) {
    const options = [entry.route, ...entry.examples.map((item) => item.route).filter((route) => route !== entry.route)];
    if (options.length > 1) grouped++;
    for (const [index, route] of options.entries()) {
        const url = new URL(route, base);
        hosts.add(url.pathname.split('/').pop());
        url.searchParams.set('audit', entry.id);
        url.searchParams.set('theme', 'dark');
        const language = url.searchParams.get('lang') || 'en';
        url.searchParams.set('lang', language);
        dom.reconfigure({ url: url.href });
        // Remount as in normal navigation; avoid carrying prior gallery chrome or event listeners.
        w.document.querySelector('[data-review-controls]')?.remove();
        const phone = attachPhone();
        if (contextual.has(entry.id)) phone.dataset.reviewStage = entry.id;
        w.document.body.dataset.walletPage = url.pathname.endsWith('/mobile-demo-1-1.html') ? 'home' : '';
        if (entry.id === 'AS10') {
            const picker = w.document.createElement('div');
            picker.className = 'accounts-picker-overlay';
            phone.append(picker);
        }
        w.localStorage.setItem('fresnica-flow-20261130:language', language);
        w.eval(script);
        const panel = w.document.querySelector('[data-review-controls]');
        routes++;
        if (options.length === 1) {
            assert.equal(panel, null, entry.id);
            continue;
        }
        assert(panel && !panel.closest('.home11-phone'), entry.id);
        assert.equal(panel.querySelector('.review-example-title').textContent.split(' · ')[0], entry.id);
        assert.equal(panel.querySelector('button, [data-review-locale]'), null, entry.id);
        const links = [...panel.querySelectorAll('[data-review-state]')];
        assert.equal(links.length, options.length, entry.id);
        if (links.length) {
            assert.equal(links[index].getAttribute('aria-current'), 'page', entry.id + ': ' + route);
            assert.equal(links.filter((link) => link.hasAttribute('aria-current')).length, 1);
            for (const [i, link] of links.entries()) {
                const href = new URL(link.href),
                    expected = new URL(options[i], base);
                assert.equal(href.searchParams.get('audit'), entry.id);
                assert.equal(href.searchParams.get('lang'), expected.searchParams.get('lang') || language);
                assert.equal(href.searchParams.get('theme'), 'dark');
                assert(!href.searchParams.has('quick'));
                assert.equal(href.pathname, expected.pathname);
                for (const [k, v] of expected.searchParams) assert.equal(href.searchParams.get(k), v);
                if (language === 'en')
                    assert(!/[\u3400-\u9fff]/u.test(link.textContent), entry.id + ': ' + link.textContent);
            }
        }
    }
}
// A manual fixture link is not yet its sheet. Actual markers outrank the URL and restore the parent when closed.
w.document.querySelector('[data-review-controls]')?.remove();
const phone = attachPhone();
w.document.body.dataset.walletPage = 'activity';
dom.reconfigure({ url: base + 'mobile-activity.html?audit=W44&lang=en' });
w.localStorage.setItem('fresnica-flow-20261130:language', 'en');
w.eval(script);
const panelTitle = () => w.document.querySelector('.review-example-title')?.textContent;
const flush = () => new Promise((resolve) => w.setTimeout(resolve, 0));
assert(panelTitle().startsWith('W43'));
const lower = w.document.createElement('section');
lower.dataset.reviewSurface = 'W44';
lower.style.zIndex = '10';
phone.append(lower);
await flush();
assert.equal(panelTitle(), undefined, 'a single-state sheet hides the list tabs');
const upper = w.document.createElement('section');
upper.dataset.reviewSurface = 'W50';
upper.style.zIndex = '20';
phone.append(upper);
await flush();
assert(panelTitle().startsWith('W50'));
upper.hidden = true;
await flush();
assert.equal(panelTitle(), undefined);
lower.remove();
await flush();
assert(panelTitle().startsWith('W43'));
phone.dataset.reviewStage = 'AS13';
await flush();
assert(panelTitle().startsWith('AS13'));
delete phone.dataset.reviewStage;
await flush();
assert(panelTitle().startsWith('W43'));
for (const host of hosts) {
    const markup = read(host);
    assert(markup.includes('./mobile-review-tabs.js') && markup.includes('./mobile-flow-index.js'), host);
}
assert.equal(hosts.size, 15);
assert.equal(grouped, 92);
assert.equal(w.FresnicaFlowScenes.records.find(({ id }) => id === 'AS11').examples.length, 0);
console.log(
    JSON.stringify({
        entries: w.FresnicaFlowScenes.records.length,
        multiStateEntries: grouped,
        distinctEntryRoutes: routes,
        hosts: hosts.size,
    })
);
dom.window.close();
