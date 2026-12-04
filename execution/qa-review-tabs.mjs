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
        const phone = w.document.querySelector('.home11-phone');
        phone.replaceChildren();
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
for (const host of hosts) {
    const markup = read(host);
    assert(markup.includes('./mobile-review-tabs.js') && markup.includes('./mobile-flow-index.js'), host);
}
assert.equal(hosts.size, 15);
assert.equal(grouped, 95);
console.log(
    JSON.stringify({
        entries: w.FresnicaFlowScenes.records.length,
        multiStateEntries: grouped,
        distinctEntryRoutes: routes,
        hosts: hosts.size,
    })
);
dom.window.close();
