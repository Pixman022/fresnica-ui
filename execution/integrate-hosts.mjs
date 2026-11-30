import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
const root = 'public/fresnica-flow-preview-20261130';
const home = fs.readFileSync(path.join(root, 'mobile-demo-1-1.html'), 'utf8');
const secondary = fs.readFileSync(path.join(root, 'mobile-manage-assets.html'), 'utf8');
fs.writeFileSync(path.join(root, 'mobile-receive.html'), home);
fs.writeFileSync(
    path.join(root, 'mobile-request.html'),
    secondary.replace('data-wallet-page="manage-assets"', 'data-wallet-page="request"')
);
const modules = {
    'mobile-demo-1-1.html': [
        'vendor/qrcode.js',
        'vendor/qrcode_UTF8.js',
        'mobile-request-flow.js',
        'mobile-home-features.js',
        'mobile-markets-flow.js',
    ],
    'mobile-receive.html': [
        'mobile-home-features.js',
        'mobile-markets-flow.js',
        'vendor/qrcode.js',
        'vendor/qrcode_UTF8.js',
        'mobile-request-flow.js',
    ],
    'mobile-request.html': ['vendor/qrcode.js', 'vendor/qrcode_UTF8.js', 'mobile-request-flow.js'],
    'mobile-asset-details.html': [
        'vendor/qrcode.js',
        'vendor/qrcode_UTF8.js',
        'mobile-request-flow.js',
        'mobile-home-features.js',
        'mobile-markets-flow.js',
    ],
    'mobile-manage-assets.html': ['mobile-home-features.js'],
    'mobile-markets.html': ['mobile-markets-flow.js'],
    'mobile-send.html': ['mobile-send-flow.js'],
    'mobile-swap.html': ['mobile-swap-flow.js'],
    'mobile-activity.html': ['mobile-activity-flow.js'],
    'mobile-transaction-details.html': ['mobile-activity-flow.js'],
    'mobile-settings-detail.html': ['mobile-settings-detail.js', 'mobile-connected-dapps.js'],
    'mobile-settings.html': ['mobile-settings-home.js'],
    'mobile-dapps.html': ['mobile-dapps-features.js'],
    'mobile-dapp-browser.html': ['mobile-dapp-browser.js'],
    'mobile-network-nodes.html': [],
};
const base = [
    'mobile-preview-fullscreen.js',
    'mobile-flow-i18n.js',
    'mobile-preview-state.js',
    'mobile-flow-core.js',
    'mobile-c-ui.js',
    'mobile-accounts-flow.js',
    'mobile-contacts-flow.js',
    'mobile-security-flow.js',
    'mobile-settings-network.js',
    'mobile-wallet-flow.js',
];
const commonCss = [
    'mobile-flow-core.css',
    'mobile-c-ui.css',
    'mobile-wallet-flow.css',
    'mobile-accounts-flow.css',
    'mobile-contacts-flow.css',
    'mobile-security-flow.css',
    'mobile-settings-network.css',
    'mobile-actions-flow.css',
    'mobile-session-flow.css',
];
for (const [filename, pageModules] of Object.entries(modules)) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, filename), 'utf8'));
    const d = dom.window.document;
    d.querySelectorAll('script').forEach((node) => node.remove());
    const nav = d.querySelector('.preview-nav');
    if (nav) nav.replaceChildren();
    const main = d.querySelector('main');
    if (main) main.setAttribute('aria-label', 'Fresnica document flow preview');
    const description = d.querySelector('meta[name="description"]');
    if (description)
        description.content =
            'Fresnica document flow preview. Interactive public sample data; no signing or blockchain submission.';
    if (filename === 'mobile-request.html') {
        d.title = 'Fresnica — Request';
        d.body.dataset.walletPage = 'request';
    }
    if (filename === 'mobile-receive.html') {
        d.title = 'Fresnica — Receive';
        d.body.dataset.walletPage = 'home';
    }
    const styles = new Set(
        [...d.querySelectorAll('link[rel="stylesheet"]')].map((node) =>
            node.getAttribute('href').split('?')[0].replace(/^\.\//, '')
        )
    );
    for (const file of [
        ...commonCss,
        ...pageModules
            .filter((file) => fs.existsSync(path.join(root, file.replace(/\.js$/, '.css'))))
            .map((file) => file.replace(/\.js$/, '.css')),
    ]) {
        if (styles.has(file)) continue;
        const link = d.createElement('link');
        link.rel = 'stylesheet';
        link.href = './' + file;
        d.head.append(link);
        styles.add(file);
    }
    for (const file of [
        ...base,
        ...pageModules,
        'mobile-gallery-system.js',
        'mobile-actions-flow.js',
        'mobile-session-flow.js',
    ]) {
        const script = d.createElement('script');
        script.src = './' + file;
        script.defer = true;
        d.body.append(script);
    }
    fs.writeFileSync(path.join(root, filename), dom.serialize() + '\n');
}
for (const file of [
    'mobile-demo.html',
    'mobile-demo-1-1-reference.html',
    'mobile-secondary.js',
    'mobile-wallet-switch.js',
    'mobile-activity-filter.js',
])
    fs.rmSync(path.join(root, file), { force: true });
console.log('Integrated', Object.keys(modules).length, 'page hosts.');
