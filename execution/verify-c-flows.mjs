import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fullInputTestSource } from './flow-validation-test-runtime.mjs';
const root = path.resolve('public/fresnica-flow-preview-20261130');
const reports = [],
    openWindows = new Set();
const sleep = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));
function boot(file, params = '', initial = {}) {
    const virtualConsole = new VirtualConsole();
    const errors = [];
    virtualConsole.on('jsdomError', (error) => errors.push(error.message));
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), {
        url: 'https://preview.example/fresnica-flow-preview-20261130/' + file + params,
        runScripts: 'outside-only',
        pretendToBeVisual: true,
        virtualConsole,
    });
    const w = dom.window;

    openWindows.add(w);
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.navigator.clipboard = { writeText: async () => {} };
    w.URL.createObjectURL = () => 'blob:fixture';
    w.URL.revokeObjectURL = () => {};
    for (const [key, value] of Object.entries(initial))
        w.localStorage.setItem('fresnica-flow-20261130:' + key, JSON.stringify(value));
    for (const name of [
        'mobile-flow-i18n.js',
        'mobile-preview-state.js',
        'mobile-flow-core.js',
        'mobile-c-ui.js',
        'mobile-settings-network.js',
    ]) {
        let source = fs.readFileSync(path.join(root, name), 'utf8');
        if (name === 'mobile-flow-core.js')
            source = fullInputTestSource(source).replace(
                'location.assign(target.href)',
                'window.__lastNavigation=target.href'
            );
        w.eval(source);
    }
    const module =
        file === 'mobile-settings-detail.html'
            ? 'mobile-settings-detail.js'
            : file === 'mobile-dapps.html'
              ? 'mobile-dapps-features.js'
              : file === 'mobile-dapp-browser.html'
                ? 'mobile-dapp-browser.js'
                : null;
    if (file === 'mobile-dapp-browser.html') {
        w.eval(fs.readFileSync(path.join(root, 'mobile-accounts-flow.js'), 'utf8'));
        w.eval(fs.readFileSync(path.join(root, 'mobile-wallet-flow.js'), 'utf8'));
    }
    if (module) w.eval(fs.readFileSync(path.join(root, module), 'utf8'));
    if (file === 'mobile-settings-detail.html')
        w.eval(fs.readFileSync(path.join(root, 'mobile-connected-dapps.js'), 'utf8'));
    const click = (selector) => {
        const el = w.document.querySelector(selector);
        assert.ok(el, 'missing ' + selector);
        el.click();
        return el;
    };
    const text = () => w.document.querySelector('.home11-phone').textContent;
    return {
        w,
        dom,
        click,
        text,
        errors,
        close() {
            assert.equal(w.FresnicaI18n.missingKeys().length, 0, w.FresnicaI18n.missingKeys().join(','));
            assert.deepEqual(errors, []);
            dom.window.close();
            openWindows.delete(w);
        },
    };
}
async function test(name, fn) {
    try {
        await fn();
        reports.push({ name, status: 'passed' });
    } catch (error) {
        reports.push({ name, status: 'failed', error: error.stack });
    } finally {
        for (const w of openWindows) w.close();
        openWindows.clear();
    }
}
await test('DS16 native settings group order and direct lock action', () => {
    const x = boot('mobile-settings.html');
    x.w.eval(fs.readFileSync(path.join(root, 'mobile-settings-home.js'), 'utf8'));
    const groups = [...x.w.document.querySelectorAll('.settings-home-group')];
    assert.equal(groups.length, 4);
    const views = groups.map((group) =>
        [...group.querySelectorAll('[data-settings-home-view]')].map((row) => row.dataset.settingsHomeView)
    );
    assert.deepEqual(views, [
        ['accounts', 'contacts'],
        ['general', 'advanced'],
        ['security', 'privacy', 'connected'],
        ['terms', 'about'],
    ]);
    const lock = groups[2].querySelector('[data-settings-lock]');
    assert.ok(lock);
    assert.equal(lock.querySelector('.gallery-settings-chevron'), null);
    assert.ok(groups[3].querySelector('[data-settings-support]'));
    assert.equal(groups[2].querySelector('[data-settings-home-view="connected"] small'), null);
    assert.equal(x.w.document.querySelector('.gallery-settings-footnote'), null);
    x.close();
});
await test('DS17 groups inline preferences and omits the retired FEX tab replacement', () => {
    const x = boot('mobile-settings-detail.html', '?view=general');
    const doc = x.w.document;
    const group = doc.querySelector('.fc-general-settings .fc-card');
    assert.ok(group.querySelector('[data-c-action="open:appearance"] small'));
    assert.ok(group.querySelector('[data-c-action="open:language"] small'));
    const currency = group.querySelector('.fc-general-currency #fc-currency');
    const currencies = [...currency.options].map((option) => option.value);
    assert.deepEqual(currencies, ['USD', 'EUR', 'CNY']);
    assert.equal(group.querySelector('.fc-pair strong').textContent, '1 XLM ≈ $ 0.30');
    assert.equal(doc.querySelectorAll('.fc-general-settings .fc-card').length, 2);
    currency.value = 'EUR';
    currency.dispatchEvent(new x.w.Event('change', { bubbles: true }));
    assert.equal(x.w.FresnicaPreviewState.settings().currency, 'EUR');
    x.w.FresnicaI18n.setLocale('zh');
    assert.equal(doc.querySelector('[data-c-action="toggle:activityFexShortcut"]'), null);
    assert.equal(doc.querySelectorAll('.fc-general-settings [role="switch"]').length, 3);
    x.close();
});
await test('DS17 preferences persist and failure keeps previous value', () => {
    const x = boot('mobile-settings-detail.html', '?view=general');
    x.click('[data-c-action="toggle:haptics"]');
    assert.equal(x.w.FresnicaPreviewState.settings().haptics, false);
    x.close();
    const y = boot('mobile-settings-detail.html', '?view=general&scenario=preferences-save-failed');
    y.click('[data-c-action="toggle:haptics"]');
    assert.equal(y.w.FresnicaPreviewState.settings().haptics, true);
    assert.ok(y.text().includes('previous preference'));
    y.close();
});
await test('DS18 four theme choices and dedicated image theme entry', () => {
    const x = boot('mobile-settings-detail.html', '?view=appearance');
    const doc = x.w.document;
    const panel = doc.querySelector('.fc-theme-settings');
    assert.equal(panel.querySelectorAll('[data-c-action^="theme:"]').length, 3);
    assert.ok(panel.querySelector('[data-c-action="open:image-theme"]'));
    assert.equal(panel.querySelector('[data-c-action="pick-image"]'), null);
    x.click('[data-c-action="theme:dark"]');
    assert.equal(x.w.FresnicaPreviewState.settings().themeMode, 'dark');
    x.click('[data-c-action="open:image-theme"]');
    assert.ok(x.w.__lastNavigation.includes('view=image-theme'));
    x.close();
});
await test('DS18 image theme preview and explicit apply preserve saved preferences', () => {
    const x = boot('mobile-settings-detail.html', '?view=image-theme');
    const doc = x.w.document;
    assert.equal(doc.querySelector('[data-c-action="apply-image-theme"]').disabled, true);
    assert.ok(doc.querySelector('.secondary-back').href.includes('view=appearance'));
    const group = doc.querySelector('.fc-theme-color-group');
    assert(group.querySelector('.fc-image-swatch [data-c-action="open-palette"]'));
    const pick = group.querySelector('[data-c-action="pick-image"]');
    assert.equal(pick.previousElementSibling.className, 'fc-image-swatch');
    assert(pick.querySelector('#fc-image-note'));
    assert.equal(pick.getAttribute('aria-describedby'), 'fc-image-note');
    assert(
        group.compareDocumentPosition(doc.querySelector('.fc-image-theme-previews')) &
            x.w.Node.DOCUMENT_POSITION_FOLLOWING
    );
    x.close();
    const y = boot('mobile-settings-detail.html', '?view=image-theme', {
        settings: { themeMode: 'system', imagePalette: { primary: '#345678', secondary: '#345678' } },
    });
    assert.equal(y.w.document.querySelectorAll('.fc-image-mini').length, 2);
    assert.equal(y.w.FresnicaPreviewState.settings().themeMode, 'system');
    y.click('[data-c-action="apply-image-theme"]');
    assert.equal(y.w.FresnicaPreviewState.settings().themeMode, 'image');
    assert.equal(y.w.FresnicaPreviewState.settings().palette, '#345678');
    assert.ok(y.w.__lastNavigation.includes('view=appearance'));
    y.close();
});
await test('DS18 newly selected image remains a draft until applied', async () => {
    const x = boot('mobile-settings-detail.html', '?view=image-theme');
    const w = x.w;
    w.createImageBitmap = async () => ({ close() {} });
    w.HTMLCanvasElement.prototype.getContext = () => ({
        drawImage() {},
        getImageData: () => ({ data: new Uint8ClampedArray([52, 86, 120, 255]) }),
    });
    const input = w.document.querySelector('#fc-theme-image');
    Object.defineProperty(input, 'files', {
        value: [new w.File(['image'], 'theme.png', { type: 'image/png' })],
    });
    input.dispatchEvent(new w.Event('change', { bubbles: true }));
    await sleep(30);
    assert.equal(w.FresnicaPreviewState.settings().themeMode, 'system');
    assert.equal(w.FresnicaPreviewState.settings().imagePalette, undefined);
    assert.ok(w.document.querySelector('.fc-image-swatch').textContent.includes('#345678'));
    x.click('[data-c-action="apply-image-theme"]');
    assert.equal(w.FresnicaPreviewState.settings().themeMode, 'image');
    assert.equal(w.FresnicaPreviewState.settings().imagePalette.primary, '#345678');
    x.close();
});
await test('DS18 custom palette previews a color before saving and preserves the image route', () => {
    const x = boot('mobile-settings-detail.html', '?view=image-theme');
    const doc = x.w.document;
    const q = (selector) => doc.querySelector(selector);
    assert.equal(q('.settings-detail-title')?.textContent ?? doc.querySelector('h1').textContent, 'Custom theme');
    const original = q('.fc-image-swatch small').textContent;
    assert(q('#fc-theme-image'));
    x.click('[data-c-action="open-palette"]');
    x.click('[data-c-action="preset:#4466b4"]');
    x.click('.fc-theme-palette-overlay [data-c-close]');
    assert.equal(q('.fc-image-swatch small').textContent, original);
    x.click('[data-c-action="open-palette"]');
    const field = q('#fc-palette-hex');
    field.value = '#xx';
    field.dispatchEvent(new x.w.Event('input', { bubbles: true }));
    assert(q('[data-c-action="use-palette"]').disabled);
    field.value = '4466B4';
    field.dispatchEvent(new x.w.Event('input', { bubbles: true }));
    x.click('[data-c-action="use-palette"]');
    assert.equal(q('.fc-image-swatch small').textContent, '#4466B4');
    assert.equal(x.w.FresnicaPreviewState.settings().themeMode, 'system');
    assert.equal(x.w.FresnicaPreviewState.settings().imagePalette, undefined);
    x.click('[data-c-action="apply-image-theme"]');
    assert.equal(x.w.FresnicaPreviewState.settings().themeMode, 'image');
    assert.equal(x.w.FresnicaPreviewState.settings().imagePalette.primary, '#4466b4');
    x.close();
});
await test('DS18 recommendation uses visible nearby colors but never overrides the draft', () => {
    const x = boot('mobile-settings-detail.html', '?view=image-theme');
    x.click('[data-c-action="open-palette"]');
    const doc = x.w.document;
    const input = doc.querySelector('#fc-palette-hex');
    const row = doc.querySelector('[data-palette-recommendation]');
    const update = (value) => {
        input.value = value;
        input.dispatchEvent(new x.w.Event('input', { bubbles: true }));
    };
    const rgbLum = (hex) =>
        [1, 3, 5].reduce((sum, start, i) => {
            const value = parseInt(hex.slice(start, start + 2), 16) / 255;
            return (
                sum +
                (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]
            );
        }, 0);
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    for (const seed of ['#C7DDFF', '#000001', '#0000FF', '#FF00FF', '#FFEE00', '#FFFFFF', '#888888']) {
        update(seed);
        assert.equal(input.value, seed);
        const recommended = row.querySelector('code').textContent;
        const l = rgbLum(recommended);
        assert(ratio(l, rgbLum('#f7f8fa')) >= 3 && ratio(l, rgbLum('#242625')) >= 3);
        assert(ratio(l, l > 0.22 ? rgbLum('#101312') : 1) >= 4.5);
        if (seed === '#888888') assert.equal(recommended, seed);
    }
    update('#zz');
    assert(row.hidden);
    update('#C7DDFF');
    assert(!row.hidden);
    const selected = row.querySelector('code').textContent;
    x.click('[data-c-action="recommend-palette"]');
    assert.equal(input.value, selected);
    assert(row.querySelector('button').disabled);
    assert.equal(x.w.FresnicaPreviewState.settings().imagePalette, undefined);
    x.click('[data-c-action="use-palette"]');
    assert.equal(doc.querySelector('.fc-image-swatch small').textContent, selected);
    assert.equal(x.w.FresnicaPreviewState.settings().imagePalette, undefined);
    x.close();
});
await test('DS18 uses the shared readable foreground without replacing the selected color', () => {
    const x = boot('mobile-settings-detail.html', '?view=image-theme');
    const doc = x.w.document;
    const color = '#7E7E7E';
    x.click('[data-c-action="open-palette"]');
    const input = doc.querySelector('#fc-palette-hex');
    input.value = color;
    input.dispatchEvent(new x.w.Event('input', { bubbles: true }));
    assert.equal(doc.querySelector('[data-palette-recommendation] code').textContent, '#828282');
    x.click('[data-c-action="use-palette"]');
    const preview = doc.querySelector('.fc-image-theme-previews').style;
    assert.equal(preview.getPropertyValue('--image-accent').toUpperCase(), color);
    const ink = x.w.FresnicaFlow.customThemeForeground(color);
    assert.equal(ink, '#101312');
    assert.equal(preview.getPropertyValue('--image-on-accent'), ink);
    x.click('[data-c-action="apply-image-theme"]');
    assert.equal(x.w.FresnicaPreviewState.settings().imagePalette.primary.toUpperCase(), color);
    x.close();
});
await test('DS19 59 language choices and English fallback retain selected locale', () => {
    const x = boot('mobile-settings-detail.html', '?view=language');
    const doc = x.w.document;
    assert.equal(doc.querySelectorAll('[data-c-action^="language:"]').length, 59);
    const english = doc.querySelector('[data-c-action="language:en"]');
    assert.equal(english.querySelector('.fc-row-copy small').textContent, 'English · en');
    assert.equal(english.querySelector('.fc-language-current.fc-check').textContent, '✓');
    assert.ok(!x.text().includes('Fresnica translation available'));
    const afrikaans = doc.querySelector('[data-c-action="language:af"]');
    assert.equal(afrikaans.querySelector('.fc-language-status small'), null);
    assert.equal(doc.querySelectorAll('.fc-language-status small').length, 0);
    assert.equal(doc.querySelectorAll('.fc-language-current.fc-check').length, 1);
    x.click('[data-c-action="language:af"]');
    assert.equal(x.w.FresnicaI18n.chosenLocale(), 'af');
    assert.equal(x.w.FresnicaI18n.locale(), 'en');
    assert.equal(doc.querySelectorAll('.fc-language-row[aria-pressed="true"]').length, 1);
    assert.ok(doc.querySelector('[data-c-action="language:af"] .fc-language-current.fc-check'));
    assert.ok(x.text().includes('Fresnica-specific copy will use English until its translation is migrated.'));
    const selected = doc.querySelector('[data-c-action="language:af"]');
    assert.equal(selected.querySelector('.fc-language-status small'), null);
    assert.equal(doc.querySelectorAll('.fc-language-current.fc-check').length, 1);
    x.click('[data-c-action="language:zh"]');
    assert.equal(x.w.FresnicaI18n.locale(), 'zh');
    x.close();
});
await test('DS20 logs hidden before developer; DS21 enable auth then disable verifies Mainnet', async () => {
    const x = boot('mobile-settings-detail.html', '?view=advanced');
    const panel = x.w.document.querySelector('.fc-advanced-settings');
    assert.ok(panel);
    assert.ok(panel.querySelector('[data-c-action="open:network"]'));
    assert.equal(panel.querySelector('[data-c-action="open:about"]'), null);
    assert.equal(panel.querySelectorAll('.fc-card').length, 3);
    assert.equal(panel.querySelector('[data-c-action="toggle:developerMode"]').getAttribute('role'), 'switch');
    assert.equal(panel.querySelector('[data-c-action="toggle:developerMode"] small'), null);
    assert.ok(panel.textContent.includes('—'));
    assert.equal(x.w.document.querySelector('[data-c-action="open:logs"]'), null);
    x.click('[data-c-action="toggle:developerMode"]');
    const dialog = x.w.document.querySelector('.fc-developer-confirm-overlay');
    assert.ok(dialog);
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    assert.ok(dialog.textContent.includes('Only add nodes you trust.'));
    x.click('.fc-developer-confirm-overlay [data-c-action="cancel"]');
    assert.equal(x.w.FresnicaPreviewState.settings().developerMode, false);
    x.click('[data-c-action="toggle:developerMode"]');
    x.click('.fc-overlay [data-c-action="confirm"]');
    assert.ok(x.w.document.querySelector('#flow-auth-passphrase'));
    assert.equal(x.w.document.querySelector('#flow-auth-title').textContent, 'Enter App Passphrase');
    assert.ok(x.w.document.querySelector('.flow-sheet-heading [data-auth-close]'));
    assert.equal(x.w.document.querySelector('.flow-form-actions [data-auth-close]'), null);
    assert.equal(x.w.document.querySelector('.flow-overlay .flow-copy'), null);
    assert.equal(x.w.document.querySelector('.flow-overlay .flow-label'), null);
    assert.ok(x.w.document.querySelector('.flow-auth-toggle'));
    x.click('.flow-auth-toggle');
    assert.equal(x.w.document.querySelector('#flow-auth-passphrase').type, 'text');
    x.click('.flow-sheet-heading [data-auth-close]');
    assert.equal(x.w.document.querySelector('#flow-auth-passphrase'), null);
    assert.ok(x.w.document.querySelector('.fc-developer-confirm-overlay'));
    assert.equal(x.w.FresnicaPreviewState.settings().developerMode, false);
    x.click('.fc-overlay [data-c-action="confirm"]');
    x.w.document.querySelector('#flow-auth-passphrase').value = 'fixture passphrase';
    x.w.document
        .querySelector('[data-auth-form]')
        .dispatchEvent(new x.w.Event('submit', { bubbles: true, cancelable: true }));
    await sleep(450);
    assert.equal(x.w.FresnicaPreviewState.settings().developerMode, true);
    assert.ok(x.w.document.querySelector('[data-c-action="open:logs"]'));
    x.click('[data-c-action="toggle:developerMode"]');
    assert.ok(x.w.document.querySelector('.fc-developer-confirm-overlay').textContent.includes('built-in Mainnet'));
    x.click('.fc-overlay [data-c-action="confirm"]');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.settings().developerMode, false);
    assert.equal(x.w.FresnicaPreviewState.network(), 'mainnet');
    x.close();
});
await test('DS22/24 Mainnet custom node saves without developer and does not switch', async () => {
    const x = boot('mobile-network-nodes.html');
    assert.equal(x.w.document.querySelectorAll('.fc-network-group').length, 1);
    const group = x.w.document.querySelector('.fc-network-page-group');
    assert.ok(group.querySelector('header [data-network-action="add"]'));
    assert.ok(group.querySelector('.fc-network-page-node.is-current .fc-network-health'));
    assert.ok(group.querySelector('[role="radio"][aria-checked="true"]'));
    assert.equal(x.w.document.querySelector('.fc-network-page > .fc-card:not(.fc-network-group)'), null);
    x.click('[data-network-action="add"]');
    x.w.document.querySelector('#fc-node-url').value = 'https://custom.example/horizon';
    x.click('.fc-overlay [data-c-action="add"]');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.get('networkNodes').mainnet.length, 1);
    assert.equal(x.w.FresnicaNetworkSheet.selected('mainnet'), 'https://horizon.stellar.org');
    const label = (endpoint) =>
        x.w.document.querySelector(`.fc-node-identity[data-endpoint="${endpoint}"] small`)?.textContent;
    assert.equal(label('https://horizon.stellar.org'), 'Default node · Current node');
    assert.equal(label('https://custom.example/horizon'), 'Custom node');
    x.click('.fc-node-identity[data-endpoint="https://custom.example/horizon"]');
    x.click('.fc-node-confirm-overlay [data-c-action="confirm"]');
    await sleep();
    assert.equal(label('https://horizon.stellar.org'), 'Default node');
    assert.equal(label('https://custom.example/horizon'), 'Custom node · Current node');
    x.click('[data-network-action="remove"][data-endpoint="https://custom.example/horizon"]');
    x.click('.fc-node-confirm-overlay [data-c-action="confirm"]');
    await sleep();
    assert.equal(label('https://horizon.stellar.org'), 'Default node · Current node');
    assert.equal(label('https://custom.example/horizon'), undefined);
    x.close();
});
await test('DS23 quick switch uses network radios and shared node rows', async () => {
    const x = boot('mobile-settings-detail.html', '?view=general', {
        settings: { developerMode: true },
    });
    const doc = x.w.document;
    x.w.FresnicaNetworkSheet.open({ source: 'home' });
    assert.equal(doc.querySelectorAll('.fc-network-switch-group').length, 2);
    assert.equal(doc.querySelectorAll('.fc-network-switch-nodes').length, 1);
    assert.ok(doc.querySelector('.fc-network-switch-nodes .fc-network-page-node.is-current .fc-network-health'));
    x.click('[data-network-action="expand"][data-network="testnet"]');
    assert.equal(x.w.FresnicaPreviewState.network(), 'mainnet');
    assert.ok(doc.querySelector('.fc-network-switch-nodes [data-network="testnet"][data-network-action="add"]'));
    x.click('[data-network-action="use-network"][data-network="testnet"]');
    assert.equal(x.w.FresnicaPreviewState.network(), 'mainnet');
    x.click('.fc-overlay:last-child [data-c-action="confirm"]');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.network(), 'testnet');
    x.close();
});
await test('DS23 sheet add offers Use now and changes only after confirmation', async () => {
    const x = boot('mobile-settings-detail.html', '?view=general');
    x.w.FresnicaNetworkSheet.open({ source: 'home' });
    x.click('[data-network-action="add"]');
    x.w.document.querySelector('#fc-node-url').value = 'https://new.example';
    x.click('.fc-overlay:last-child [data-c-action="add"]');
    await sleep();
    assert.ok(x.text().includes('Node added. Use it now?'));
    assert.equal(x.w.FresnicaI18n.t('networkSwitch.addEndpoint'), x.w.FresnicaI18n.t('networkManage.add'));
    assert.equal(x.w.FresnicaNetworkSheet.selected('mainnet'), 'https://horizon.stellar.org');
    x.click('.fc-overlay:last-child [data-c-action="use"]');
    await sleep();
    assert.equal(x.w.FresnicaNetworkSheet.selected('mainnet'), 'https://new.example');
    x.w.FresnicaNetworkSheet.open({ source: 'home' });
    const label = (endpoint) =>
        x.w.document.querySelector(`.fc-network-switch-nodes .fc-node-identity[data-endpoint="${endpoint}"] small`)
            ?.textContent;
    assert.equal(label('https://horizon.stellar.org'), 'Default node');
    assert.equal(label('https://new.example'), 'Custom node · Current node');
    x.close();
});
await test('DS24 confirmations identify network and node without applying on cancel', () => {
    const x = boot('mobile-network-nodes.html', '', {
        networkNodes: { mainnet: ['https://custom.example'] },
    });
    const doc = x.w.document;
    x.click('[data-network-action="add"]');
    let dialog = doc.querySelector('.fc-node-confirm-overlay');
    assert.ok(dialog.querySelector('.fc-node-confirm-target').textContent.includes('Stellar Mainnet'));
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    assert.ok(dialog.querySelector('#fc-node-url'));
    x.click('.fc-node-confirm-overlay [data-c-action="cancel"]');
    x.click('[data-network-action="select"][data-endpoint="https://custom.example"]');
    dialog = doc.querySelector('.fc-node-confirm-overlay');
    assert.ok(dialog.querySelector('.fc-node-confirm-target').textContent.includes('https://custom.example'));
    x.click('.fc-node-confirm-overlay [data-c-action="cancel"]');
    assert.equal(x.w.FresnicaNetworkSheet.selected('mainnet'), 'https://horizon.stellar.org');
    x.click('[data-network-action="remove"][data-endpoint="https://custom.example"]');
    dialog = doc.querySelector('.fc-node-confirm-overlay');
    assert.ok(dialog.querySelector('[data-c-action="confirm"].danger'));
    x.click('.fc-node-confirm-overlay [data-c-action="cancel"]');
    assert.equal(x.w.FresnicaPreviewState.get('networkNodes').mainnet.length, 1);
    x.close();
});
await test('DS24 invalid, duplicate and built-in protection', async () => {
    const x = boot('mobile-network-nodes.html');
    assert.equal(x.w.document.querySelector('[data-network-action="remove"]'), null);
    x.click('[data-network-action="add"]');
    x.w.document.querySelector('#fc-node-url').value = 'http://example.org';
    x.click('.fc-overlay [data-c-action="add"]');
    assert.ok(x.text().includes('HTTPS URL'));
    x.w.document.querySelector('#fc-node-url').value = 'https://horizon.stellar.org';
    x.click('.fc-overlay [data-c-action="add"]');
    assert.ok(x.text().includes('already saved'));
    x.close();
});
await test('DS25 privacy switches retain their associated native disclosures', () => {
    const x = boot('mobile-settings-detail.html', '?view=privacy');
    const doc = x.w.document;
    const sections = [...doc.querySelectorAll('.fc-privacy-section')];
    assert.equal(sections.length, 3);
    assert.deepEqual(
        sections.map((section) => section.querySelector('[role="switch"]').dataset.cAction),
        ['toggle:tokenImages', 'toggle:accountAvatars', 'toggle:dappLogos']
    );
    const t = x.w.FresnicaI18n.t;
    assert.deepEqual(
        sections.map((section) => section.querySelector('[role="switch"] .fc-row-copy strong + small').textContent),
        [
            [t('settings.privacy.tokenImagesInfo'), t('settings.privacy.tokenImagesNetworkInfo')].join('\n\n'),
            t('settings.privacy.accountAvatarsInfo'),
            t('settings.privacy.dappLogosInfo'),
        ]
    );
    assert.equal(sections[1].querySelector('.fc-row-copy small').textContent.split('\n\n').length, 3);
    assert.equal(doc.querySelectorAll('.fc-privacy-copy').length, 0);
    x.close();
    const y = boot('mobile-settings-detail.html', '?view=privacy&scenario=dapp-logos-unavailable');
    assert.equal(y.w.document.querySelectorAll('.fc-privacy-section').length, 2);
    y.close();
});
await test('DS25/26 avatar consent separate, version2 saved and not repeated', () => {
    const x = boot('mobile-settings-detail.html', '?view=privacy');
    x.click('[data-c-action="toggle:accountAvatars"]');
    const dialog = x.w.document.querySelector('.fc-avatar-consent-overlay');
    assert.ok(dialog);
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    assert.equal(dialog.querySelectorAll('.fc-sheet-content > .fc-note').length, 1);
    assert.equal(
        dialog.querySelector('.flow-disclosure-note').textContent,
        x.w.FresnicaFlow.t('settings.privacy.avatarConsentDetail')
    );
    assert.equal(dialog.querySelector('.fc-actions [data-c-action="accept"]').textContent, 'Enable avatars');
    assert.ok(dialog.querySelector('.fc-actions [data-c-action="cancel"]'));
    assert.ok(dialog.textContent.includes('horizon.stellarcn.org'));
    x.click('.fc-overlay [data-c-action="cancel"]');
    assert.equal(x.w.FresnicaPreviewState.settings().accountAvatars, false);
    x.click('[data-c-action="toggle:accountAvatars"]');
    x.click('.fc-overlay [data-c-action="accept"]');
    assert.equal(x.w.FresnicaPreviewState.settings().avatarConsentVersion, 2);
    x.click('[data-c-action="toggle:accountAvatars"]');
    x.click('[data-c-action="toggle:accountAvatars"]');
    assert.equal(x.w.document.querySelector('.fc-overlay'), null);
    assert.equal(x.w.FresnicaPreviewState.settings().accountAvatars, true);
    x.close();
});
await test('DS27 logs clear immediate; redacted log fields', () => {
    const x = boot('mobile-settings-detail.html', '?view=logs', { settings: { developerMode: true } });
    const panel = x.w.document.querySelector('.fc-logs-settings');
    assert.ok(panel);
    assert.ok(panel.querySelector('.fc-card .fc-row-copy small'));
    const log = panel.querySelector('.fc-code[aria-live="polite"]');
    assert.ok(log);
    assert.equal(log.textContent.split('\n').length, 15);
    assert.ok(log.textContent.includes('screen=logs'));
    const refresh = x.w.document.querySelector('.secondary-header-end [data-c-action="logs-refresh"]');
    assert.ok(refresh);
    assert.equal(refresh.getAttribute('aria-label'), 'Refresh');
    assert.equal(panel.querySelector('[data-c-action="logs-refresh"]'), null);
    assert.equal(panel.querySelector('.fc-logs-actions [data-c-action="logs-export"]').textContent, 'Export logs');
    assert.ok(panel.querySelector('.fc-logs-actions [data-c-action="logs-export"] svg'));
    assert.equal(panel.querySelector('.fc-logs-actions [data-c-action="logs-clear"].danger').textContent, 'Clear logs');
    assert.ok(panel.querySelector('.fc-logs-actions [data-c-action="logs-clear"] svg'));
    x.click('.secondary-header-end [data-c-action="logs-refresh"]');
    assert.equal(panel.querySelector('.fc-code').textContent.split('\n').length, 15);
    assert.ok(x.text().includes('session.started'));
    assert.ok(!x.text().includes('GA52'));
    x.click('[data-c-action="logs-clear"]');
    assert.equal(panel.querySelector('.fc-code').textContent, '');
    assert.ok(!x.text().includes('session.started'));
    x.close();
    const y = boot('mobile-settings-detail.html', '?view=logs', { settings: { developerMode: false } });
    assert.equal(y.w.document.querySelector('.fc-code'), null);
    assert.equal(y.w.document.querySelector('[data-c-action="logs-export"]'), null);
    assert.equal(y.w.document.querySelector('[data-c-action="logs-refresh"]'), null);
    y.close();
});
await test('DS28 pending terms do not accept; DS30 About version', () => {
    const x = boot('mobile-settings-detail.html', '?view=terms');
    const panel = x.w.document.querySelector('.fc-terms-settings');
    assert.ok(panel);
    assert.ok(panel.querySelector('.fc-settings-empty'));
    assert.ok(x.text().includes('Terms unavailable'));
    assert.ok(!x.text().includes('20260713'));
    assert.equal(x.w.document.querySelector('#settings-detail-content button'), null);
    x.close();
    const valid = boot('mobile-settings-detail.html', '?view=terms&scenario=terms-ready', {
        termsDocument: { title: 'Terms', version: 'fixture-version', paragraphs: ['Agreement content'] },
    });
    assert.ok(valid.text().includes('fixture-version'));
    assert.ok(valid.text().includes('Agreement content'));
    assert.ok(valid.text().includes('does not record acceptance'));
    assert.equal(valid.w.document.querySelector('#settings-detail-content button'), null);
    valid.close();
    const invalid = boot('mobile-settings-detail.html', '?view=terms&scenario=terms-invalid');
    assert.ok(invalid.text().includes('supplied document is invalid'));
    assert.equal(invalid.w.document.querySelector('#settings-detail-content button'), null);
    invalid.close();
    const y = boot('mobile-settings-detail.html', '?view=about');
    const about = y.w.document.querySelector('.fc-about-settings');
    assert.ok(about);
    const logo = about.querySelector('img.fc-about-mark');
    assert.ok(logo);
    assert.equal(logo.getAttribute('src'), './fresnica-app-logo.svg');
    assert.ok(fs.existsSync(path.join(root, 'fresnica-app-logo.svg')));
    assert.equal(about.querySelectorAll('.fc-card .fc-row-copy small').length, 1);
    assert.equal(about.querySelector('.fc-card .fc-row-copy small').textContent, '—');
    assert.ok(!about.textContent.includes('fresnica-mobile'));
    assert.ok(!about.textContent.includes('Current network'));
    assert.ok(about.textContent.includes('App version'));
    assert.ok(y.text().includes('Stellar wallet'));
    y.close();
    const versioned = boot('mobile-settings-detail.html', '?view=about', { appVersion: '1.2.3' });
    assert.equal(versioned.w.document.querySelector('.fc-about-settings .fc-row-copy small').textContent, '1.2.3');
    versioned.close();
});
await test('DS02 directory separates popular apps, saved apps and recent history', () => {
    const x = boot('mobile-dapps.html', '', {
        recent: [
            { origin: 'https://orbit.example', url: 'https://orbit.example/swap', networkId: 'mainnet', openedAt: 2 },
            { origin: 'https://nova.example', url: 'https://nova.example/pay', networkId: 'mainnet', openedAt: 1 },
            { origin: 'https://atlas.example', url: 'https://atlas.example/pools', networkId: 'mainnet', openedAt: 0 },
            { origin: 'https://a.example', url: 'https://a.example/', networkId: 'mainnet', openedAt: -1 },
            { origin: 'https://b.example', url: 'https://b.example/', networkId: 'mainnet', openedAt: -2 },
            { origin: 'https://test.example', url: 'https://test.example/', networkId: 'testnet', openedAt: 3 },
        ],
    });
    const doc = x.w.document;
    assert(!doc.querySelector('.fc-dapps [role="tablist"]'));
    assert(!doc.querySelector('[data-c-action="tab:recent"]'));
    const headings = [...doc.querySelectorAll('.fc-dapps h2')].map((node) => node.textContent);
    assert.deepEqual(headings, ['Popular apps', 'My apps', 'Recent']);
    assert(!doc.querySelector('[data-c-open-connections]'));
    assert(doc.querySelector('[data-c-open-url]'));
    assert(doc.querySelector('[data-c-action="manage-apps"]'));
    assert(!doc.querySelector('.fc-dapps .fc-dapp-row'));
    const featured = doc.querySelector('.fc-featured-grid');
    assert.equal(featured.querySelectorAll('.fc-featured-app').length, 4);
    x.click('[data-c-action="more-apps"]');
    assert.equal(doc.querySelectorAll('.fc-overlay .fc-dapp-row').length, 4);
    const moreSearch = doc.querySelector('#fc-more-search');
    moreSearch.value = 'atlas';
    moreSearch.dispatchEvent(new x.w.Event('input', { bubbles: true }));
    assert.equal(doc.querySelectorAll('.fc-overlay .fc-dapp-row:not([hidden])').length, 1);
    x.click('.fc-overlay [data-c-close]');
    assert(!featured.classList.contains('is-short'));
    const recent = [...doc.querySelectorAll('.fc-recent-strip [data-c-action^="recent:"]')];
    assert.equal(recent.length, 5);
    assert.equal(recent[0].querySelector('strong').textContent, 'Orbit Swap');
    assert.equal(recent[1].querySelector('strong').textContent, 'Nova Payments');
    const css = fs.readFileSync(path.join(root, 'mobile-dapps-features.css'), 'utf8');
    assert.match(css, /\.fc-featured-grid\s*\{[^}]*overflow-x: auto/);
    assert.match(css, /\.fc-featured-app\s*\{[^}]*flex: 0 0 calc\(40% - 8px\)/);
    assert.match(css, /\.fc-recent-strip\s*\{[^}]*overflow-x: auto/);
    assert.match(css, /\.fc-recent-app\s*\{[^}]*flex: 0 0 calc\(25% - 6px\)/);
    assert.match(css, /\.fc-recent-app\s*\{[^}]*min-width: 0/);
    x.click('[data-c-action="category:payments"]');
    assert.equal(doc.querySelectorAll('[data-c-action="app:atlas"]').length, 0);
    assert.equal(doc.querySelectorAll('.fc-featured-grid.is-short .fc-featured-app').length, 1);
    assert.equal(doc.querySelectorAll('.fc-recent-strip [data-c-action^="recent:"]').length, 5);
    const input = doc.querySelector('#fc-search');
    input.value = 'no-such-app';
    input.dispatchEvent(new x.w.Event('input', { bubbles: true }));
    assert.equal(doc.querySelectorAll('[data-c-action^="app:"]').length, 0);
    assert.equal(doc.querySelectorAll('.fc-recent-strip [data-c-action^="recent:"]').length, 5);
    x.click('.fc-recent-strip [data-c-action="recent:0"]');
    assert.ok(doc.querySelector('.fc-overlay'));
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.close();
    const saved = boot('mobile-dapps.html');
    const savedDoc = saved.w.document;
    saved.click('[data-c-action="add-app"]');
    savedDoc.querySelector('#fc-saved-url').value = 'https://custom.example/app';
    saved.click('.fc-overlay [data-c-action="save-app"]');
    assert.equal(savedDoc.querySelectorAll('.fc-my-apps [data-c-action^="saved:"]').length, 1);
    const state = saved.w.FresnicaPreviewState;
    assert.equal(state.get('my-dapps')[0].url, 'https://custom.example/app');
    assert.equal(state.recent().length, 0);
    assert.equal(state.permissions().length, 0);
    saved.click('.fc-my-apps [data-c-action="saved:0"]');
    assert.ok(saved.text().includes('Unverified website'));
    saved.click('.fc-overlay [data-c-close]');
    saved.click('[data-c-action="manage-apps"]');
    const target = new URL(saved.w.__lastNavigation);
    assert(target.pathname.endsWith('/mobile-settings-detail.html'));
    assert.equal(target.searchParams.get('view'), 'connected-dapps');
    assert.equal(target.searchParams.get('from'), 'dapps');
    assert(!savedDoc.querySelector('.fc-overlay'));
    assert.equal(state.get('my-dapps').length, 1);
    assert.equal(state.permissions().length, 0);
    saved.close();
    const empty = boot('mobile-dapps.html');
    assert.ok(empty.text().includes('No websites opened'));
    assert.equal(empty.w.document.querySelectorAll('.fc-recent-strip [data-c-action^="recent:"]').length, 0);
    empty.click('[data-c-action="manage-apps"]');
    assert.equal(new URL(empty.w.__lastNavigation).searchParams.get('from'), 'dapps');
    empty.close();
    const fromApps = boot('mobile-settings-detail.html', '?view=connected-dapps&from=dapps');
    assert(fromApps.w.document.querySelector('.secondary-back').href.endsWith('/mobile-dapps.html'));
    fromApps.close();
    const fromSettings = boot('mobile-settings-detail.html', '?view=connected-dapps');
    assert(fromSettings.w.document.querySelector('.secondary-back').href.endsWith('/mobile-settings.html'));
    fromSettings.close();
});
await test('DS04 website entry and review copy in all three locales', () => {
    for (const [lang, label, title, notice] of [
        [
            'en',
            'Open inside Fresnica',
            'Unverified website',
            'Check the website address. Connecting your wallet requires separate approval.',
        ],
        ['zh', '在 Fresnica 内打开', '未经审核的网站', '请核对网站地址，连接钱包需要另行授权。'],
        ['zh-TW', '在 Fresnica 內開啟', '未經審核的網站', '請核對網站位址，連接錢包需要另行授權。'],
    ]) {
        const x = boot('mobile-dapps.html', `?lang=${lang}`);
        x.click('[data-c-open-url]');
        const doc = x.w.document;
        assert.equal(doc.querySelector('.fc-overlay [data-c-action="review"]').textContent.trim(), label);
        assert(!doc.querySelector('.fc-overlay [data-c-action="cancel"]'));
        assert(doc.querySelector('.fc-overlay [data-c-close]'));
        assert(doc.querySelector('.fc-website-entry [data-c-action="paste-url"] svg'));
        doc.querySelector('#fc-website').value = 'https://public.example/path';
        x.click('.fc-overlay [data-c-action="review"]');
        assert.equal(doc.querySelector('.fc-overlay .fc-sheet-head h2').textContent, title);
        assert.equal(doc.querySelector('.fc-overlay [data-c-action="inside"]').textContent.trim(), label);
        assert(!doc.querySelector('.fc-overlay [data-c-action="cancel"]'));
        assert(doc.querySelector('.fc-overlay [data-c-close]'));
        assert.ok(x.text().includes(notice));
        assert.equal(doc.querySelector('.fc-website-review-url').textContent, 'https://public.example/path');
        assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
        assert.equal(x.w.FresnicaPreviewState.recent().length, 0);
        x.close();
    }
});
await test('DS04 URL rejection and review is not a persistent grant', () => {
    const x = boot('mobile-dapps.html');
    x.click('[data-c-open-url]');
    x.w.document.querySelector('#fc-website').value = 'http://127.0.0.1';
    x.click('.fc-overlay [data-c-action="review"]');
    assert.ok(x.text().includes('public HTTPS hostname'));
    x.w.document.querySelector('#fc-website').value = 'https://public.example/path';
    x.click('.fc-overlay [data-c-action="review"]');
    assert.ok(x.text().includes('Unverified website'));
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.click('.fc-overlay [data-c-action="inside"]');
    assert.ok(x.w.__lastNavigation.includes('mobile-dapp-browser.html'));
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    assert.equal(x.w.FresnicaPreviewState.recent()[0].origin, 'https://public.example');
    x.close();
});
await test('DS03 delete and clear current network only', () => {
    const x = boot('mobile-dapps.html', '', {
        recent: [
            { origin: 'https://a.example', url: 'https://a.example/', networkId: 'mainnet', openedAt: 2 },
            { origin: 'https://c.example', url: 'https://c.example/', networkId: 'mainnet', openedAt: 1 },
            { origin: 'https://b.example', url: 'https://b.example/', networkId: 'testnet', openedAt: 3 },
        ],
    });
    const savedApps = [{ origin: 'https://a.example', url: 'https://a.example/', networkId: 'mainnet' }];
    x.w.FresnicaPreviewState.set('my-dapps', savedApps);
    const permissionsBefore = JSON.stringify(x.w.FresnicaPreviewState.permissions());
    x.click('[data-c-action="manage-recent"]');
    assert(x.w.document.querySelector('.fc-recent-row .fc-app-icon'));
    x.click('.fc-overlay [data-c-action="remove:0"]');
    assert.equal(x.w.document.querySelectorAll('.fc-recent-strip [data-c-action^="recent:"]').length, 1);
    assert(!x.w.FresnicaPreviewState.recent().some((item) => item.origin === 'https://a.example'));
    x.click('.fc-overlay [data-c-action="clear-recent"]');
    assert.equal(x.w.document.querySelectorAll('.fc-history-confirm-actions button').length, 2);
    assert(!x.w.document.querySelector('.fc-overlay [data-c-close]'));
    x.click('.fc-overlay [data-c-action="clear"]');
    assert.equal(x.w.FresnicaPreviewState.recent().length, 1);
    assert.equal(JSON.stringify(x.w.FresnicaPreviewState.get('my-dapps')), JSON.stringify(savedApps));
    assert.equal(JSON.stringify(x.w.FresnicaPreviewState.permissions()), permissionsBefore);
    assert.equal(x.w.FresnicaPreviewState.recent()[0].networkId, 'testnet');
    x.close();
});
await test('DS08 connects using native layout and dismisses without a grant', () => {
    const x = boot('mobile-dapp-browser.html');
    x.click('[data-browser-action="connect"]');
    const doc = x.w.document;
    const dialog = doc.querySelector('.fc-dapp-connect-overlay');
    assert.ok(dialog);
    const fullAddress = x.w.FresnicaPreviewState.activeAccount().address;
    const addressDetails = dialog.querySelector('details.fc-connect-address');
    assert(addressDetails);
    assert.equal(addressDetails.open, false);
    assert.equal(
        addressDetails.querySelector('summary span').textContent,
        fullAddress.slice(0, 7) + '…' + fullAddress.slice(-7)
    );
    assert.equal(addressDetails.querySelector('code').textContent, fullAddress);
    addressDetails.querySelector('summary').click();
    assert.equal(addressDetails.open, true);
    assert.ok(dialog.querySelector('.fc-connect-hint').textContent.includes('revoked in Connected dApps'));
    assert.equal(dialog.querySelector('.fc-connect-origin').textContent, 'https://orbit.example');
    assert(dialog.querySelector('.fc-connect-account .fc-connect-address'));
    assert.equal(
        dialog.querySelector('.fc-connect-account .fc-row-copy strong').textContent,
        x.w.FresnicaPreviewState.activeAccount().name
    );
    assert(dialog.querySelector('.fc-connect-account-card .fc-connect-account'));
    assert.equal(dialog.querySelectorAll('.fc-connect-account-card .fc-pair').length, 0);
    assert.ok(dialog.querySelector('.fc-connect-actions [data-c-action="once"].quiet'));
    assert.ok(dialog.querySelector('.fc-connect-actions [data-c-action="always"]:not(.quiet)'));
    assert.equal(dialog.querySelector('[data-c-action="cancel"]'), null);
    assert.equal(dialog.querySelector('[data-c-close]').getAttribute('aria-label'), 'Cancel');
    x.click('.fc-dapp-connect-overlay [data-c-close]');
    assert.equal(doc.querySelector('.fc-dapp-connect-overlay'), null);
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    assert.ok(x.text().includes('Wallet not connected'));
    x.close();
});
await test('DS08 allow once is ephemeral, always saves origin/account/network triple', () => {
    const x = boot('mobile-dapp-browser.html');
    x.click('[data-browser-action="connect"]');
    x.click('.fc-overlay [data-c-action="once"]');
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    assert.ok(x.text().includes('Connected for public'));
    x.click('[data-browser-action="menu"]');
    x.click('.fc-browser-menu-nav [data-browser-action="reload"]');
    assert.ok(x.text().includes('Wallet not connected'));
    x.click('[data-browser-action="connect"]');
    x.click('.fc-overlay [data-c-action="always"]');
    assert.equal(x.w.FresnicaPreviewState.permissions()[0].origin, 'https://orbit.example');
    assert.equal(x.w.FresnicaPreviewState.permissions()[0].accountId, 'demo-1');
    assert.equal(x.w.FresnicaPreviewState.permissions()[0].networkId, 'mainnet');
    x.close();
});
function connectedBrowser(params = '') {
    return boot('mobile-dapp-browser.html', params, {
        permissions: [{ origin: 'https://orbit.example', accountId: 'demo-1', networkId: 'mainnet' }],
    });
}
await test('Review markers show the actual dApp connection, transaction review and passphrase in order', async () => {
    const x = boot('mobile-dapp-browser.html', '?request=transaction&audit=DS12');
    const doc = x.w.document;
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert(doc.querySelector('[data-review-surface="DS08"]'));
    assert(!doc.querySelector('[data-review-surface="DS09"], [data-review-surface="DS12"]'));
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.click('[data-review-surface="DS08"] [data-c-action="once"]');
    assert(!doc.querySelector('[data-review-surface="DS08"]'));
    assert(doc.querySelector('[data-review-surface="DS09"]'));
    assert(!doc.querySelector('[data-review-surface="DS12"]'));
    x.click('[data-review-surface="DS09"] [data-c-action="sign"]');
    assert(doc.querySelector('[data-review-surface="DS12"] #flow-auth-passphrase'));
    assert(!doc.querySelector('[data-sign-review-network]'));
    x.click('[data-review-surface="DS12"] [data-auth-close]');
    assert(!doc.querySelector('[data-review-surface="DS12"]'));
    assert(doc.querySelector('[data-review-surface="DS09"]'));
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    assert.equal(x.w.FresnicaPreviewState.get('lastDappResult'), null);
    x.close();

    const directory = boot('mobile-dapps.html', '?tab=recent&audit=DS03');
    assert(directory.w.document.querySelector('[data-review-surface="DS03"] [role="dialog"]'));
    directory.click('[data-review-surface="DS03"] [data-c-close]');
    assert(!directory.w.document.querySelector('[data-review-surface="DS03"]'));
    directory.close();

    const menu = boot('mobile-dapp-browser.html', '?catalog=orbit&audit=DS06');
    assert(menu.w.document.querySelector('[data-review-surface="DS06"] [role="dialog"]'));
    assert.equal(menu.w.FresnicaPreviewState.permissions().length, 0);
    menu.close();
});
await test('DS09/10/11 distinct reviews; DS12 passphrase follows review and is not stored', async () => {
    for (const kind of ['transaction', 'message', 'authorization']) {
        const x = connectedBrowser();
        x.click(`[data-browser-action="${kind}"]`);
        assert.equal(x.w.document.querySelector('#flow-auth-passphrase'), null);
        if (kind === 'transaction') {
            assert.ok(x.text().includes('0.00001 XLM'));
            assert.ok(x.text().includes('Sequence'));
        }
        if (kind === 'message') {
            assert.ok(x.text().includes('Message (quoted text)'));
            assert.equal(x.w.document.querySelector('.fc-overlay').textContent.includes('100 stroops'), false);
        }
        if (kind === 'authorization') {
            assert.ok(x.text().includes('Authorization nonce'));
            assert.ok(x.text().includes('supply_collateral'));
        }
        x.click('.fc-overlay [data-c-action="sign"]');
        assert.ok(x.w.document.querySelector('#flow-auth-passphrase'));
        x.w.document.querySelector('#flow-auth-passphrase').value = 'fixture passphrase';
        x.w.document
            .querySelector('[data-auth-form]')
            .dispatchEvent(new x.w.Event('submit', { bubbles: true, cancelable: true }));
        await sleep(500);
        assert.ok(x.text().includes('Signature returned to the website.'));
        assert.equal(x.w.document.querySelector('#flow-auth-passphrase'), null);
        for (let i = 0; i < x.w.localStorage.length; i++)
            assert.ok(!x.w.localStorage.getItem(x.w.localStorage.key(i)).includes('fixture passphrase'));
        x.close();
    }
});
await test('DS09 Memo gate and DS12 back clears input without signing', () => {
    const x = connectedBrowser('?scenario=memo-unchecked');
    x.click('[data-browser-action="transaction"]');
    assert.equal(x.w.document.querySelector('.fc-overlay [data-c-action="sign"]').disabled, true);
    const ack = x.w.document.querySelector('[data-memo-ack]');
    ack.checked = true;
    ack.dispatchEvent(new x.w.Event('change', { bubbles: true }));
    x.click('.fc-overlay [data-c-action="sign"]');
    x.w.document.querySelector('#flow-auth-passphrase').value = 'must disappear';
    x.click('.flow-overlay [data-auth-close]');
    assert.equal(x.w.document.querySelector('#flow-auth-passphrase'), null);
    assert.ok(x.w.document.querySelector('.fc-overlay'));
    x.close();
});
await test('DS12 uses shared password prompt and returns to the original signing review', () => {
    const x = connectedBrowser('?catalog=orbit');
    x.click('[data-browser-action="transaction"]');
    const doc = x.w.document;
    const review = doc.querySelector('.fc-sign-review-overlay');
    assert(review.querySelector('[data-sign-review-network]').textContent.includes('Stellar Mainnet'));
    x.click('.fc-sign-review-actions [data-c-action="sign"]');
    const prompt = doc.querySelector('.flow-overlay');
    const input = prompt.querySelector('#flow-auth-passphrase');
    assert.equal(prompt.querySelector('#flow-auth-title').textContent, 'Enter App Passphrase');
    assert(prompt.querySelector('.flow-sheet-heading [data-auth-close]'));
    assert.equal(prompt.querySelector('button[type="submit"]').textContent, 'Confirm and sign');
    assert.equal(prompt.querySelector('.flow-form-actions [data-auth-close]'), null);
    assert(!prompt.querySelector('.flow-label'));
    assert(!prompt.querySelector('.flow-copy'));
    assert.equal(input.type, 'password');
    assert.equal(input.value, '');
    assert.equal(doc.activeElement, input);
    input.value = 'temporary fixture';
    x.click('.flow-auth-toggle');
    assert.equal(input.type, 'text');
    assert.equal(prompt.querySelector('.flow-auth-toggle').getAttribute('aria-pressed'), 'true');
    x.click('.flow-auth-toggle');
    assert.equal(input.type, 'password');
    x.click('.flow-overlay [data-auth-close]');
    assert.equal(doc.querySelector('.flow-overlay'), null);
    assert.equal(input.value, '');
    assert.equal(doc.querySelector('.fc-sign-review-overlay'), review);
    assert.equal(doc.querySelector('.fc-sign-payment-amount').textContent, '2.5 XLM');
    x.click('.fc-sign-review-actions [data-c-action="sign"]');
    assert.equal(doc.querySelector('#flow-auth-passphrase').value, '');
    x.close();
});
await test('DS12 signing failure stays on passphrase; changing account expires request', async () => {
    const x = connectedBrowser('?scenario=signing-failed');
    x.click('[data-browser-action="message"]');
    x.click('.fc-overlay [data-c-action="sign"]');
    x.w.document.querySelector('#flow-auth-passphrase').value = 'fixture';
    x.w.document
        .querySelector('[data-auth-form]')
        .dispatchEvent(new x.w.Event('submit', { bubbles: true, cancelable: true }));
    await sleep(500);
    assert.ok(x.w.document.querySelector('#flow-auth-passphrase'));
    assert.equal(x.w.document.querySelector('#flow-auth-passphrase').value, '');
    assert.ok(x.text().includes('Signing failed'));
    x.w.FresnicaPreviewState.setActiveAccount('demo-2');
    assert.equal(x.w.document.querySelector('#flow-auth-passphrase'), null);
    assert.ok(x.text().includes('expired'));
    x.close();
});
await test('DS13 review retains contract identity, privacy notice and read-only confirmation', () => {
    const x = connectedBrowser('?catalog=orbit');
    x.click('[data-browser-action="track"]');
    const doc = x.w.document;
    const dialog = doc.querySelector('.fc-sign-review-overlay');
    assert.ok(dialog);
    const content = dialog.querySelector('.fc-sheet-content');
    assert.ok(content.children[0].matches('.fc-review-message-identity'));
    assert.equal(content.children[0].querySelector('strong').textContent, 'Orbit Swap');
    assert.ok(content.children[1].matches('.fc-sign-review-meta'));
    assert.ok(content.children[2].matches('.flow-disclosure-note'));
    assert.ok(content.children[2].textContent.includes('No transaction is sent or signed.'));
    const rows = [...content.children[1].querySelectorAll('.fc-pair')];
    assert.equal(rows.length, 2);
    const contract = rows[0].querySelector('code').textContent;
    assert.equal(contract, 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM');
    assert.equal(rows[0].querySelector('summary span').textContent, contract.slice(0, 7) + '…' + contract.slice(-7));
    assert(!rows[0].querySelector('details').open);
    assert.equal(rows[1].querySelector('code').textContent, x.w.FresnicaPreviewState.activeAccount().address);
    assert.ok(dialog.querySelector('.fc-sign-review-actions [data-c-action="cancel"].quiet'));
    const track = dialog.querySelector('.fc-sign-review-actions [data-c-action="track"]');
    assert.equal(track.textContent, 'Track token');
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    assert.equal(doc.querySelector('#flow-auth-passphrase'), null);
    x.click('.fc-sign-review-actions [data-c-action="cancel"]');
    assert.equal(doc.querySelector('.fc-sign-review-overlay'), null);
    assert.equal(x.w.FresnicaPreviewState.trackedAssets().length, 0);
    x.close();
});
await test('DS13 tracks same three-key W23 record, no duplicate', async () => {
    const x = connectedBrowser();
    x.click('[data-browser-action="track"]');
    x.click('.fc-overlay [data-c-action="track"]');
    await sleep(500);
    assert.equal(x.w.FresnicaPreviewState.trackedAssets().length, 1);
    assert.equal(x.w.FresnicaPreviewState.trackedAssets()[0].status, 'unknown');
    x.click('[data-browser-action="track"]');
    x.click('.fc-overlay [data-c-action="track"]');
    await sleep(500);
    assert.equal(x.w.FresnicaPreviewState.trackedAssets().length, 1);
    x.close();
});
await test('DS14 notification is Android-only and one inline request', () => {
    const x = connectedBrowser();
    assert.equal(x.w.document.querySelector('[data-browser-action="notification"]'), null);
    assert.equal(x.w.document.querySelector('.fc-notification-panel').hidden, true);
    x.close();
    const y = connectedBrowser('?platform=android');
    const doc = y.w.document;
    y.click('[data-browser-action="notification"]');
    const panel = doc.querySelector('.fc-notification-panel');
    assert.equal(panel.hidden, false);
    assert.ok(panel.previousElementSibling.matches('.phone-header'));
    assert.ok(panel.nextElementSibling.matches('.home11-scroll'));
    assert.equal(panel.querySelector('.fc-notification-origin').textContent, 'https://orbit.example');
    assert(panel.querySelector('.fc-notification-icon svg'));
    assert.equal(panel.querySelector('.fc-notification-identity small').textContent, 'orbit.example');
    assert.equal(panel.querySelector('[data-browser-action="notification-allow"]').textContent, 'Allow once');
    assert.equal(doc.querySelector('.fc-overlay'), null);
    assert.equal(doc.querySelector('[data-browser-action="notification"]').disabled, true);
    y.click('[data-browser-action="notification-cancel"]');
    assert.equal(panel.hidden, true);
    assert.equal(y.w.FresnicaPreviewState.get('lastDappResult').status, 'cancelled');
    y.click('[data-browser-action="notification"]');
    y.click('[data-browser-action="notification-allow"]');
    assert.equal(y.w.FresnicaPreviewState.get('lastDappResult').status, 'displayed');
    assert.equal(panel.hidden, true);
    assert.equal(doc.querySelector('[data-browser-action="notification-allow"]'), null);
    y.close();
});
await test('DS14 stale notification is not displayed', () => {
    const x = connectedBrowser('?platform=android&scenario=notification-expired');
    x.click('[data-browser-action="notification"]');
    x.click('[data-browser-action="notification-allow"]');
    assert.equal(x.w.FresnicaPreviewState.get('lastDappResult').status, 'expired');
    assert.equal(x.w.document.querySelector('.fc-notification-panel').hidden, true);
    x.close();
});

await test('DS02 unavailable sample is read-only and can clear; no fabricated catalog rows', () => {
    const x = boot('mobile-dapps.html', '?scenario=catalog-unavailable-dev');
    assert.ok(x.text().includes('Layout sample for review'));
    assert.equal(x.w.document.querySelector('[data-c-action^="app:"]'), null);
    x.click('[data-c-action="clear-sample"]');
    assert.ok(!x.text().includes('Sample directory row'));
    x.close();
});
await test('DS04 native URL policy: bare public host, fragments, reserved hosts, credentials and controls', () => {
    const x = boot('mobile-dapps.html');
    const valid = x.w.FresnicaC.publicWebsite;
    assert.equal(valid('example.org', { promoteBareDomain: true, allowHash: false }).href, 'https://example.org/');
    for (const value of [
        'https://example.org/#secret',
        'https://user:pass@example.org',
        'https://localhost.example.org',
        'https://public.example.',
        'https://foo.onion',
        'https://127.0.0.1',
        'https://2130706433',
        'https://[::1]',
        'https://x.test',
        'https://a_b.example',
        'https://foo.example/ bad',
    ])
        assert.equal(valid(value, { promoteBareDomain: true, allowHash: false }), null, value);
    assert.ok(valid('https://example.org/#public', { allowHash: true }));
    x.close();
});
await test('DS04 scanned URL always reviewed; fixed FEX shortcut never gets directory auto-read', () => {
    const x = boot('mobile-dapps.html', '?scannedUrl=https%3A%2F%2Forbit.example');
    assert.ok(x.w.document.querySelector('.fc-overlay'));
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.close();
    const y = boot('mobile-dapps.html', '?openFex=1');
    assert.ok(y.w.__lastNavigation.includes('mobile-dapp-browser.html'));
    assert.equal(y.w.FresnicaPreviewState.get('dappLaunch').origin, 'https://fex.fresnica.com');
    assert.equal(y.w.FresnicaPreviewState.get('dappLaunch').autoRead, false);
    y.close();
    const z = boot('mobile-dapps.html', '?openFex=1&scenario=fex-browser-unavailable');
    assert.ok(z.w.document.querySelector('.fc-overlay'));
    assert.equal(z.w.document.querySelector('[data-c-action="inside"]'), null);
    z.close();
});
await test('DS04 external browser failure retains review and does not record a visit', () => {
    const x = boot('mobile-dapps.html', '?scannedUrl=https%3A%2F%2Fpublic.example&scenario=external-open-failed');
    x.click('.fc-overlay [data-c-action="outside"]');
    assert.ok(x.text().includes('Could not open the browser'));
    assert.equal(x.w.FresnicaPreviewState.recent().length, 0);
    assert.ok(x.w.document.querySelector('.fc-overlay'));
    x.close();
});
await test('Android browser fallback is shared and only offers a direct external handoff', () => {
    for (const route of [
        '?scannedUrl=https%3A%2F%2Fpublic.example&scenario=browser-unavailable',
        '?openFex=1&scenario=fex-browser-unavailable',
    ]) {
        const x = boot('mobile-dapps.html', route);
        assert(x.w.document.querySelector('.fc-website-fallback-note[role="status"]'));
        assert(!x.w.document.querySelector('.fc-overlay [data-c-action="inside"]'));
        assert(
            !x.w.document.querySelector('.fc-website-fallback [data-c-action="outside"]').classList.contains('quiet')
        );
        assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
        x.close();
    }
    const own = boot('mobile-dapp-browser.html', '?platform=android&scenario=android-unavailable');
    const doc = own.w.document;
    assert(doc.querySelector('.fc-browser-fallback .fc-website-fallback-note'));
    assert.equal(doc.querySelector('.fc-browser-fallback-origin small').textContent, 'orbit.example/swap');
    assert(!doc.querySelector('.fc-website'));
    assert(!doc.querySelector('[data-browser-action="connect"]'));
    assert(!doc.querySelector('[data-browser-action="transaction"]'));
    let target;
    const newWindow = {
        opener: own.w,
        location: {
            replace(value) {
                target = value;
            },
        },
    };
    own.w.open = () => null;
    own.click('[data-c-action="android-outside"]');
    assert(doc.querySelector('.fc-browser-fallback-error [role="alert"]'));
    own.w.open = () => newWindow;
    own.click('[data-c-action="android-outside"]');
    assert.equal(newWindow.opener, null);
    assert.equal(target, 'https://orbit.example/swap');
    assert.equal(own.w.FresnicaPreviewState.permissions().length, 0);
    own.close();
    const invalid = boot(
        'mobile-dapp-browser.html',
        '?platform=android&scenario=android-unavailable&url=http%3A%2F%2Flocalhost'
    );
    assert(!invalid.w.document.querySelector('[data-c-action="android-outside"]'));
    invalid.close();
});
await test('DS05 compact header shows origin and exposes navigation in the DS06 menu', () => {
    const x = boot('mobile-dapp-browser.html', '?catalog=orbit');
    const doc = x.w.document;
    const header = doc.querySelector('.phone-header');
    assert.deepEqual(
        [...header.querySelectorAll('[data-browser-action]')].map((node) => node.dataset.browserAction),
        ['menu', 'close']
    );
    assert.equal(header.querySelector('.fc-browser-tools').children.length, 2);
    assert.equal(header.querySelector('.fc-browser-tools').lastElementChild.dataset.browserAction, 'close');
    assert.equal(header.firstElementChild.className, 'fc-browser-identity');
    assert.equal(header.querySelector('.fc-browser-heading strong').textContent, 'Orbit Swap');
    assert.equal(header.querySelector('.fc-browser-heading small').textContent, 'orbit.example');
    assert(header.querySelector('.fc-browser-app-icon'));
    assert(header.querySelector('.fc-browser-network-dot:not(.is-testnet)'));
    assert(!doc.querySelector('.fc-browser-toolbar'));
    const menuButton = () => header.querySelector('[data-browser-action="menu"]');
    assert.equal(menuButton().getAttribute('aria-expanded'), 'false');
    x.click('[data-browser-action="menu"]');
    assert.equal(menuButton().getAttribute('aria-expanded'), 'true');
    const nav = () => doc.querySelector('.fc-browser-menu-nav');
    assert.deepEqual(
        [...nav().querySelectorAll('[data-browser-action]')].map((item) => item.dataset.browserAction),
        ['back', 'forward', 'reload']
    );
    assert(nav().querySelector('[data-browser-action="back"]').disabled);
    assert(nav().querySelector('[data-browser-action="forward"]').disabled);
    x.click('[data-browser-action="menu"]');
    x.click('[data-browser-action="site-next"]');
    x.click('[data-browser-action="menu"]');
    assert(!nav().querySelector('[data-browser-action="back"]').disabled);
    x.click('.fc-browser-menu-nav [data-browser-action="back"]');
    assert.equal(menuButton().getAttribute('aria-expanded'), 'false');
    assert.equal(doc.activeElement, menuButton());
    x.click('[data-browser-action="close"]');
    assert.ok(x.w.__lastNavigation.includes('mobile-dapps.html'));
    x.close();
    const manual = boot('mobile-dapp-browser.html', '?url=https://public.example/path', { network: 'testnet' });
    const manualHeader = manual.w.document.querySelector('.phone-header');
    assert.equal(manualHeader.querySelector('.fc-browser-heading strong').textContent, 'public.example');
    assert(!manualHeader.querySelector('.fc-browser-app-icon'));
    assert(manualHeader.querySelector('.fc-browser-network-dot.is-testnet'));
    manual.close();
    const unavailable = boot('mobile-dapp-browser.html', '?scenario=browser-unavailable');
    const unavailableHeader = unavailable.w.document.querySelector('.phone-header');
    assert.equal(unavailableHeader.querySelectorAll('[data-browser-action]').length, 1);
    assert(unavailableHeader.querySelector('[data-browser-action="close"]'));
    assert(!unavailable.w.document.querySelector('.fc-website'));
    unavailable.close();
});
await test('DS05 browser history is functional and origin change clears one-document read access', () => {
    const x = connectedBrowser('?scenario=browser-origin-change');
    x.click('[data-browser-action="site-next"]');
    assert.equal(x.w.document.querySelector('.fc-browser-heading strong').textContent, 'atlas.example');
    assert.ok(x.text().includes('Wallet not connected'));
    x.click('[data-browser-action="menu"]');
    x.click('.fc-browser-menu-nav [data-browser-action="back"]');
    assert.equal(x.w.document.querySelector('.fc-browser-heading strong').textContent, 'orbit.example');
    x.click('[data-browser-action="menu"]');
    x.click('.fc-browser-menu-nav [data-browser-action="forward"]');
    assert.equal(x.w.document.querySelector('.fc-browser-heading strong').textContent, 'atlas.example');
    x.close();
});
await test('DS06 connection menu has no close icon and reuses the Home account picker', async () => {
    const x = boot('mobile-dapp-browser.html', '?catalog=orbit');
    const doc = x.w.document;
    x.click('[data-browser-action="menu"]');
    const menu = doc.querySelector('.fc-browser-menu-overlay');
    assert.ok(menu);
    assert.equal(menu.querySelector('.fc-browser-menu-identity small').textContent, 'orbit.example');
    assert.equal(menu.querySelector('[data-c-close]'), null);
    assert.equal(menu.querySelector('[data-c-action="disconnect"]'), null);
    assert.ok(menu.querySelector('[data-c-action="accounts"]'));
    assert.equal(menu.querySelectorAll('.fc-browser-menu-group').length, 2);
    assert.equal(menu.querySelector('.fc-browser-menu-identity strong').textContent, 'Orbit Swap');
    assert(!menu.querySelector('.fc-browser-menu-row .fc-mono'));
    x.click('.fc-browser-menu-overlay');
    assert.equal(doc.querySelector('.fc-browser-menu-overlay'), null);
    x.click('[data-browser-action="menu"]');
    x.click('[data-browser-action="menu"]');
    assert.equal(doc.querySelector('.fc-browser-menu-overlay'), null);
    x.click('[data-browser-action="menu"]');
    x.click('.fc-overlay [data-c-action="accounts"]');
    assert.equal(doc.querySelector('.fc-browser-menu-overlay'), null);
    assert.ok(doc.querySelector('.accounts-picker-sheet'));
    assert.equal(doc.querySelector('[data-picker-add]'), null);
    assert.equal(doc.querySelectorAll('[data-pick-account]').length, 2);
    assert.equal(doc.querySelector('[data-pick-account="demo-1"]').getAttribute('aria-checked'), 'true');
    assert.equal(doc.querySelector('[data-pick-account="demo-2"]').getAttribute('aria-checked'), 'false');
    x.click('[data-pick-account="demo-2"]');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.activeAccount().id, 'demo-2');
    assert.equal(doc.querySelector('.accounts-picker-overlay'), null);
    assert.ok(x.text().includes('Wallet not connected'));
    x.close();
});
await test('DS06 account picker retains a current connection when choosing the same account', async () => {
    const x = connectedBrowser('?catalog=orbit');
    x.click('[data-browser-action="menu"]');
    x.click('.fc-overlay [data-c-action="accounts"]');
    x.click('[data-pick-account="demo-1"]');
    await sleep();
    x.click('[data-browser-action="menu"]');
    assert.ok(x.w.document.querySelector('[data-c-action="disconnect"]'));
    const fullAddress = x.w.FresnicaPreviewState.activeAccount().address;
    const shortAddress = x.w.document.querySelector('.fc-browser-menu-row .fc-mono');
    assert.equal(shortAddress.title, fullAddress);
    assert.equal(shortAddress.textContent, fullAddress.slice(0, 7) + '…' + fullAddress.slice(-7));
    x.close();
});
await test('DS06 account switching retains the existing failure fixture', async () => {
    const x = boot('mobile-dapp-browser.html', '?catalog=orbit&scenario=account-switch-failed');
    x.click('[data-browser-action="menu"]');
    x.click('.fc-overlay [data-c-action="accounts"]');
    x.click('[data-pick-account="demo-2"]');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.activeAccount().id, 'demo-1');
    assert.equal(x.w.document.querySelector('.accounts-picker-overlay'), null);
    assert.equal(x.w.document.querySelector('[data-browser-action="menu"]'), null);
    x.close();
});
await test('DS06 disconnect affects only current origin/account/network grant', () => {
    const perms = [
        { origin: 'https://orbit.example', accountId: 'demo-1', networkId: 'mainnet' },
        { origin: 'https://orbit.example', accountId: 'demo-2', networkId: 'mainnet' },
        { origin: 'https://orbit.example', accountId: 'demo-1', networkId: 'testnet' },
    ];
    const x = boot('mobile-dapp-browser.html', '', { permissions: perms });
    x.click('[data-browser-action="menu"]');
    x.click('.fc-overlay [data-c-action="disconnect"]');
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 2);
    assert.ok(x.w.__lastNavigation.includes('mobile-dapps.html'));
    x.close();
});
await test('DS07 details appear only for matching catalog origin and have no launch action', async () => {
    const x = connectedBrowser('?catalog=orbit&scenario=details-cached');
    x.click('[data-browser-action="menu"]');
    x.click('.fc-overlay [data-c-action="about"]');
    assert.ok(x.text().includes('Saved details'));
    assert.ok(x.text().includes('not an endorsement'));
    const detail = x.w.document.querySelector('.fc-dapp-detail-overlay');
    assert.ok(detail);
    assert.equal(detail.querySelector('.fc-sheet-head h2').textContent, 'App details');
    assert.equal(detail.querySelector('.fc-detail-identity strong').textContent, 'Orbit Swap');
    assert(detail.querySelector('.fc-sheet-head [data-c-action="refresh"] + [data-c-close]'));
    assert.equal(detail.querySelectorAll('.fc-detail-group .fc-pair').length, 2);
    assert.ok(detail.querySelector('.fc-detail-icon'));
    assert.equal(detail.querySelectorAll('.fc-detail-intro-copy').length, 1);
    assert(detail.querySelector('.fc-detail-intro-copy').textContent.startsWith('Explore public Stellar assets'));
    assert(!detail.querySelector('.fc-detail-cached-footer .fc-detail-intro-copy'));
    assert.equal(detail.querySelectorAll('.fc-detail-link').length, 4);
    assert.equal(detail.querySelector('a'), null);
    const cachedFooter = detail.querySelector('.fc-detail-cached-footer');
    assert(cachedFooter);
    assert.equal(cachedFooter.previousElementSibling.classList.contains('fc-detail-links'), true);
    assert.equal(
        cachedFooter.querySelector('[role="status"] strong').textContent,
        'Saved details — may be out of date'
    );
    assert(cachedFooter.querySelector('[role="status"] p').textContent.includes('not an endorsement'));
    assert(cachedFooter.querySelector('[data-c-action="share-details"].quiet'));
    assert.ok(detail.querySelector('[data-c-action="share-details"].quiet'));
    assert.equal(detail.querySelector('[data-c-action="inside"]'), null);
    x.click('.fc-overlay [data-c-action="refresh"]');
    await sleep();
    assert.ok(!x.w.document.querySelector('.fc-overlay').textContent.includes('Saved details'));
    assert.equal(x.w.document.querySelector('.fc-detail-cached-footer'), null);
    x.close();
    const y = connectedBrowser();
    y.click('[data-browser-action="menu"]');
    assert.equal(y.w.document.querySelector('.fc-overlay [data-c-action="about"]'), null);
    y.close();
});
await test('DS07 offline details retain origin, trust notice and share without refresh', () => {
    const x = boot('mobile-dapp-browser.html', '?catalog=orbit&scenario=details-offline');
    x.click('[data-browser-action="menu"]');
    x.click('.fc-overlay [data-c-action="about"]');
    const detail = x.w.document.querySelector('.fc-dapp-detail-overlay');
    assert.ok(detail.textContent.includes('https://orbit.example'));
    assert.ok(detail.textContent.includes('not an endorsement'));
    assert.ok(detail.querySelector('[data-c-action="share-details"]'));
    assert.equal(detail.querySelectorAll('.fc-detail-intro-copy').length, 2);
    assert.equal(detail.querySelector('[data-c-action="refresh"]'), null);
    assert.equal(detail.querySelectorAll('.fc-detail-link').length, 0);
    x.close();
});
await test('DS08 context change closes obsolete connection request', () => {
    const x = boot('mobile-dapp-browser.html');
    x.click('[data-browser-action="connect"]');
    assert.ok(x.w.document.querySelector('.fc-overlay'));
    x.w.FresnicaPreviewState.setActiveAccount('demo-2');
    assert.equal(x.w.document.querySelector('.fc-overlay'), null);
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.close();
});
await test('DS09 review retains matching app identity, complete metadata and paired actions', () => {
    const x = connectedBrowser('?catalog=orbit&operation=payment');
    x.click('[data-browser-action="transaction"]');
    const doc = x.w.document;
    const dialog = doc.querySelector('.fc-sign-review-overlay');
    assert.ok(dialog);
    const identity = dialog.querySelector('.fc-sign-review-identity');
    assert.ok(identity.querySelector('.fc-browser-app-icon'));
    assert.equal(identity.querySelector('strong').textContent, 'Orbit Swap');
    assert.equal(identity.querySelector('small').textContent, 'https://orbit.example');
    assert.equal(dialog.querySelectorAll('.fc-sign-review-meta .fc-pair').length, 8);
    assert.equal(dialog.querySelector('.fc-sign-review-operation .fc-operation-title').textContent, 'Payment 1');
    const content = dialog.querySelector('.fc-sheet-content');
    assert.ok(content.children[0].matches('.fc-sign-review-operation'));
    assert.ok(content.children[1].matches('.fc-sign-review-identity'));
    assert.ok(content.children[2].matches('.fc-sign-review-meta'));
    assert.ok(content.children[3].matches('.flow-disclosure-note'));
    assert.equal(dialog.querySelector('.fc-sign-payment-amount').textContent, '2.5 XLM');
    assert(dialog.querySelector('.fc-review-asset-icon'));
    assert.equal(dialog.querySelector('.fc-review-asset-issuer').textContent, 'stellar.org');
    const recipient = dialog.querySelectorAll('.fc-sign-review-meta > .fc-pair')[1];
    assert.equal(recipient.querySelector('span').textContent, 'Destination');
    const destination = recipient.querySelector('code').textContent;
    assert.equal(destination, 'GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C');
    assert.equal(
        recipient.querySelector('summary span').textContent,
        destination.slice(0, 7) + '…' + destination.slice(-7)
    );
    assert(!recipient.querySelector('details').open);
    assert(!dialog.querySelector('.fc-review-technical').open);
    assert.equal(dialog.querySelectorAll('.fc-review-technical .fc-pair').length, 3);
    assert(dialog.querySelector('.fc-sign-review-meta').textContent.includes('0.00001 XLM'));
    assert.ok(!dialog.querySelector('.fc-sign-review-operation').textContent.includes(destination));
    const metadata = dialog.querySelector('.fc-sign-review-meta').textContent;
    assert.ok(metadata.includes(x.w.FresnicaPreviewState.activeAccount().address));
    assert.ok(dialog.querySelector('.fc-sign-review-actions [data-c-action="reject"].quiet'));
    assert.equal(dialog.querySelector('.fc-sign-review-actions [data-c-action="sign"]').textContent, 'Continue');
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    x.click('.fc-sign-review-actions [data-c-action="reject"]');
    assert.equal(doc.querySelector('.fc-sign-review-overlay'), null);
    assert.equal(doc.querySelector('#flow-auth-passphrase'), null);
    x.close();
});
await test('Signing reviews show only the matching catalog identity or the website hostname', () => {
    for (const kind of ['transaction', 'message', 'authorization']) {
        const x = connectedBrowser('?catalog=orbit');
        x.click('[data-browser-action="' + kind + '"]');
        const identity = x.w.document.querySelector('.fc-sign-review-identity');
        assert.ok(identity.querySelector('.fc-browser-app-icon'));
        assert.equal(identity.querySelector('strong').textContent, 'Orbit Swap');
        assert.equal(identity.querySelector('small').textContent, 'https://orbit.example');
        x.close();
    }
    const x = connectedBrowser('?catalog=atlas');
    x.click('[data-browser-action="transaction"]');
    const identity = x.w.document.querySelector('.fc-sign-review-identity');
    assert.ok(identity.querySelector('svg'));
    assert.equal(identity.querySelector('.fc-browser-app-icon'), null);
    assert.equal(identity.querySelector('strong').textContent, 'orbit.example');
    assert.equal(identity.querySelector('small').textContent, 'https://orbit.example');
    x.close();
});
await test('DS10 message review prioritizes exact quoted payload and preserves app identity', () => {
    const message = 'Sign in to Orbit Swap\nAccount: public address\tNonce: 753901 <test>';
    const x = connectedBrowser('?catalog=orbit&message=' + encodeURIComponent(message));
    x.click('[data-browser-action="message"]');
    const doc = x.w.document;
    const dialog = doc.querySelector('.fc-sign-review-overlay');
    assert.ok(dialog);
    const content = dialog.querySelector('.fc-sheet-content');
    assert.ok(content.children[0].matches('.fc-review-message-identity'));
    assert.ok(content.children[1].matches('.fc-sign-review-operation'));
    assert.ok(content.children[2].matches('.fc-sign-review-meta'));
    assert.ok(content.children[3].matches('.flow-disclosure-note'));
    assert.equal(dialog.querySelector('.fc-message-payload').textContent, JSON.stringify(message));
    assert.equal(
        dialog.querySelector('.fc-review-address code').textContent,
        x.w.FresnicaPreviewState.activeAccount().address
    );
    assert.equal(dialog.querySelector('.fc-message-payload test'), null);
    assert.equal(dialog.querySelectorAll('.fc-sign-review-meta .fc-pair').length, 1);
    assert.equal(dialog.querySelector('.fc-sign-review-identity strong').textContent, 'Orbit Swap');
    assert.ok(dialog.querySelector('.fc-sign-review-actions [data-c-action="reject"].quiet'));
    assert.equal(dialog.querySelector('.fc-sign-review-actions [data-c-action="sign"]').textContent, 'Continue');
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    x.click('.fc-sign-review-actions [data-c-action="sign"]');
    assert.ok(doc.querySelector('#flow-auth-passphrase'));
    x.click('.flow-overlay [data-auth-close]');
    assert.equal(doc.querySelector('.fc-message-payload').textContent, JSON.stringify(message));
    x.click('.fc-sign-review-actions [data-c-action="reject"]');
    assert.equal(doc.querySelector('.fc-sign-review-overlay'), null);
    x.close();
});
await test('DS11 contract review emphasizes amount and retains all authorization fields', () => {
    const x = connectedBrowser('?catalog=orbit');
    x.click('[data-browser-action="authorization"]');
    const doc = x.w.document;
    const dialog = doc.querySelector('.fc-sign-review-overlay');
    assert.ok(dialog);
    const content = dialog.querySelector('.fc-sheet-content');
    assert.ok(content.children[0].matches('.fc-sign-review-operation'));
    assert.ok(content.children[1].matches('.fc-sign-review-identity'));
    assert.ok(content.children[2].matches('.fc-sign-review-meta'));
    assert.ok(content.children[3].matches('.fc-sign-auth-notice'));
    assert.equal(dialog.querySelector('.fc-sign-payment-amount').textContent, '2.5 USDC');
    assert(dialog.querySelector('.fc-review-asset-icon'));
    assert.equal(dialog.querySelector('.fc-sign-review-identity strong').textContent, 'Orbit Swap');
    const rows = [...dialog.querySelectorAll('.fc-sign-review-meta .fc-pair')];
    assert.equal(rows.length, 7);
    assert.equal(rows[1].querySelector('span').textContent, 'Destination');
    assert.equal(rows[0].querySelector('code').textContent, x.w.FresnicaPreviewState.activeAccount().address);
    assert.equal(rows[2].querySelector('strong').textContent, 'supply_collateral');
    assert.equal(rows[3].querySelector('strong').textContent, '920841387055');
    assert.equal(rows[4].querySelector('strong').textContent, '65791234');
    const technical = dialog.querySelector('.fc-review-technical');
    assert.equal(dialog.querySelectorAll('.fc-sign-review-meta > .fc-pair').length, 3);
    assert.deepEqual([...technical.querySelectorAll('.fc-pair')], rows.slice(3));
    const contract = rows[5].querySelector('code').textContent;
    assert.equal(contract, 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM');
    assert.equal(dialog.querySelector('.fc-review-asset-issuer').title, contract);
    assert(!dialog.querySelector('.fc-review-technical').open);
    const hash = rows[6].querySelector('strong').textContent;
    assert.equal(hash, 'a42c90c25fb61d8e712c6c12c98f920ef1e6c4d35d9a1a0895eef5bd9f4279a0');
    assert.ok(dialog.querySelector('.fc-sign-review-actions [data-c-action="reject"].quiet'));
    assert.equal(dialog.querySelector('.fc-sign-review-actions [data-c-action="sign"]').textContent, 'Continue');
    assert.equal(dialog.querySelector('[data-c-close]'), null);
    const notice = dialog.querySelector('.fc-sign-auth-notice');
    assert(notice?.classList.contains('flow-disclosure-note'));
    assert.equal(notice.textContent, x.w.FresnicaFlow.t('dapps.signAuth.notice'));
    assert(!notice.classList.contains('warning'));
    x.click('.fc-sign-review-actions [data-c-action="reject"]');
    assert.equal(doc.querySelector('.fc-sign-review-overlay'), null);
    assert.equal(doc.querySelector('#flow-auth-passphrase'), null);
    x.close();
});
await test('DS09 all supported operation schemas have specific fields', () => {
    for (const [op, label] of [
        ['create-account', 'Create account'],
        ['path-payment', 'Maximum send amount'],
        ['path-payment-send', 'Minimum received'],
        ['trustline', 'Trustline limit'],
        ['contract-transfer', 'Contract transfer'],
        ['collateral', 'Supply collateral'],
    ]) {
        const x = connectedBrowser('?operation=' + op);
        x.click('[data-browser-action="transaction"]');
        assert.ok(x.w.document.querySelector('.fc-overlay').textContent.includes(label), op);
        if (op === 'path-payment' || op === 'path-payment-send') {
            const issuers = [...x.w.document.querySelectorAll('.fc-review-asset-issuer')];
            assert.equal(issuers[0].title, 'stellar.org');
            const issuer = issuers[1];
            assert.equal(issuer.title, 'GBHWA4MCSOSLLRWX5D4QUGZMHVHF64EBSKR3JROW474ASGRLHRGV4VA6');
            assert(issuer.previousElementSibling.textContent.includes('USDC'));
        }
        x.close();
    }
});
await test('DS09 uncertain trustline retains original hash across locale, dismissal and context', async () => {
    const x = connectedBrowser('?operation=trustline&scenario=trustline-uncertain');
    x.click('[data-browser-action="transaction"]');
    x.click('.fc-overlay [data-c-action="sign"]');
    x.w.document.querySelector('#flow-auth-passphrase').value = 'fixture';
    x.w.document
        .querySelector('[data-auth-form]')
        .dispatchEvent(new x.w.Event('submit', { bubbles: true, cancelable: true }));
    await sleep(500);
    assert.ok(x.text().includes('submission is unconfirmed'));
    const records = x.w.FresnicaPreviewState.get('dappUncertainTransactions');
    assert.equal(records.length, 1);
    const hash = records[0].hash;
    x.w.FresnicaI18n.setLocale('zh');
    assert.ok(x.text().includes(hash));
    assert.equal(x.w.document.querySelector('.fc-overlay [data-c-action="sign"]'), null);
    x.click('.fc-overlay [data-c-action="close-result"]');
    assert.equal(x.w.FresnicaPreviewState.get('lastDappResult').status, 'uncertain');
    assert.ok(x.text().includes(hash));
    x.w.FresnicaPreviewState.setActiveAccount('demo-2');
    assert.equal(x.w.FresnicaPreviewState.get('dappUncertainTransactions')[0].accountId, 'demo-1');
    x.close();
});
await test('DS12 changed Memo revision discards passphrase and requires new acknowledgement', () => {
    const x = connectedBrowser();
    x.click('[data-browser-action="transaction"]');
    x.click('.fc-overlay [data-c-action="sign"]');
    x.w.document.querySelector('#flow-auth-passphrase').value = 'old input';
    x.w.FresnicaDappFixture.reviseMemo('New invoice');
    assert.equal(x.w.document.querySelector('#flow-auth-passphrase'), null);
    assert.ok(x.text().includes('New invoice'));
    assert.equal(x.w.document.querySelector('.fc-overlay [data-c-action="sign"]').disabled, true);
    x.close();
});
await test('DS15 current-network list and revocation preserve same origin on another account', () => {
    const permissions = [
        { origin: 'https://a.example', accountId: 'demo-1', networkId: 'mainnet' },
        { origin: 'https://a.example', accountId: 'demo-2', networkId: 'mainnet' },
        { origin: 'https://b.example', accountId: 'demo-1', networkId: 'testnet' },
    ];
    const x = boot('mobile-settings-detail.html', '?view=connected-dapps', { permissions });
    assert.equal(x.w.document.querySelectorAll('[data-disconnect]').length, 2);
    const list = x.w.document.querySelector('.fc-connected-list');
    const rows = [...list.querySelectorAll('.fc-connected-record')];
    assert.equal(rows.length, 2);
    assert.equal(rows[0].querySelector('.fc-connected-origin').textContent, 'https://a.example');
    assert.equal(rows[0].querySelector('.fc-connected-icon').textContent, 'A');
    assert.equal(rows[0].querySelector('.fc-connected-details p').textContent, 'GA52TU…C6ZD');
    assert.equal(rows[1].querySelector('.fc-connected-details p').textContent, 'GDY2YN…QU3C');
    assert.ok(!list.textContent.includes('SuperWallet'));
    assert.ok(!list.textContent.includes('Wallet 2'));
    assert.ok(rows[0].querySelector('.fc-connected-details + [data-disconnect].quiet'));
    assert.equal(x.w.document.querySelector('.fc-connected-dapps .fc-tag'), null);
    x.click('[data-disconnect="0"]');
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 3);
    const prompt = x.w.document.querySelector('.fc-disconnect-confirm-overlay');
    assert.ok(prompt.textContent.includes('https://a.example'));
    assert.ok(prompt.textContent.includes('GA52TU…C6ZD'));
    x.click('.fc-disconnect-confirm-overlay [data-c-action="cancel"]');
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 3);
    x.click('[data-disconnect="0"]');
    x.click('.fc-disconnect-confirm-overlay [data-c-action="confirm"]');
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 2);
    assert.equal(x.w.document.querySelectorAll('[data-disconnect]').length, 1);
    assert.equal(list.isConnected, false);
    assert.equal(x.w.document.querySelector('.fc-connected-details p'), null);
    x.w.FresnicaPreviewState.setNetwork('testnet');
    assert.equal(x.w.document.querySelectorAll('[data-disconnect]').length, 1);
    assert.ok(x.text().includes('https://b.example'));
    x.close();
    const y = boot('mobile-settings-detail.html', '?view=connected&scenario=connected-revoke-failed', { permissions });
    y.click('[data-disconnect="0"]');
    y.click('.fc-disconnect-confirm-overlay [data-c-action="confirm"]');
    assert.equal(y.w.FresnicaPreviewState.permissions().length, 3);
    assert.ok(y.text().includes('Could not disconnect'));
    y.close();
});
await test('DS15 review grants are isolated from normal permissions', () => {
    const x = boot('mobile-settings-detail.html', '?view=connected-dapps&review=connected');
    const doc = x.w.document;
    assert.equal(doc.querySelectorAll('.fc-connected-record').length, 3);
    assert.equal(doc.querySelectorAll('.fc-connected-icon').length, 3);
    assert.equal(doc.querySelectorAll('.fc-connected-details p').length, 0);
    for (const site of ['orbit', 'atlas', 'nova']) {
        assert.ok(x.text().includes(`https://${site}.example`));
    }
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.click('[data-disconnect="0"]');
    assert.equal(doc.querySelectorAll('.fc-connected-record').length, 3);
    x.click('.fc-disconnect-confirm-overlay [data-c-action="confirm"]');
    assert.equal(doc.querySelectorAll('.fc-connected-record').length, 2);
    assert.equal(x.w.FresnicaPreviewState.permissions().length, 0);
    x.close();
});
await test('DS15 loading, load failure and empty remain distinct', () => {
    for (const [scenario, copy] of [
        ['permissions-loading', 'Loading permissions'],
        ['connected-load-failed', 'Unable to load website permissions'],
        ['', 'No websites have persistent access'],
    ]) {
        const x = boot('mobile-settings-detail.html', '?view=connected-dapps&scenario=' + scenario);
        assert.ok(x.text().includes(copy));
        x.close();
    }
});
await test('DS22 retained Testnet exposes only built-in node without developer mode', () => {
    const x = boot('mobile-network-nodes.html', '', {
        retainedTestnet: true,
        networkNodes: { testnet: ['https://custom.example'] },
        selectedNodes: { testnet: 'https://custom.example' },
    });
    assert.equal(x.w.document.querySelectorAll('.fc-network-group').length, 2);
    assert.equal(x.w.document.querySelector('[data-endpoint="https://custom.example"]'), null);
    assert.equal(x.w.FresnicaNetworkSheet.selected('testnet'), 'https://horizon-testnet.stellar.org');
    x.close();
});
await test('DS24 pending submission permits same-network recovery node but blocks cross-network switch', async () => {
    const x = boot('mobile-network-nodes.html', '?scenario=pending-submission', {
        settings: { developerMode: true },
        networkNodes: { mainnet: ['https://recovery.example'] },
    });
    x.click('[data-network-action="select"][data-endpoint="https://recovery.example"]');
    x.click('.fc-overlay [data-c-action="confirm"]');
    await sleep();
    assert.equal(x.w.FresnicaNetworkSheet.selected('mainnet'), 'https://recovery.example');
    x.click('[data-network-action="select"][data-network="testnet"]');
    x.click('.fc-overlay [data-c-action="confirm"]');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.network(), 'mainnet');
    assert.ok(x.text().includes('Resolve pending transactions'));
    x.close();
});
await test('DS24 context change during verification does not save a new node', async () => {
    const x = boot('mobile-network-nodes.html');
    x.click('[data-network-action="add"]');
    x.w.document.querySelector('#fc-node-url').value = 'https://stale.example';
    x.click('.fc-overlay [data-c-action="add"]');
    x.w.FresnicaPreviewState.setActiveAccount('demo-2');
    await sleep();
    assert.equal(x.w.FresnicaPreviewState.get('networkNodes', {}).mainnet, undefined);
    assert.ok(x.text().includes('Wallet security changed'));
    x.close();
});
await test('DS29 failure page links only to official support site', () => {
    const x = boot('mobile-settings-detail.html', '?view=support');
    assert.ok(x.text().includes('Unable to open support website'));
    const link = x.w.document.querySelector('#settings-detail-content .fc-settings-empty a.fc-support-open');
    assert.ok(link);
    assert.equal(link.href, 'https://fchain.io/');
    assert.equal(link.textContent, 'Open again');
    assert.ok(x.text().includes('fchain.io'));
    assert.ok(link.querySelector('svg[aria-hidden="true"]'));
    assert.equal(link.target, '_blank');
    assert.equal(link.rel, 'noopener noreferrer');
    x.close();
});
await test('C modal content switches to native Chinese without losing an entered URL', () => {
    const x = boot('mobile-dapps.html');
    x.click('[data-c-open-url]');
    x.w.document.querySelector('#fc-website').value = 'https://public.example/keep';
    x.w.FresnicaI18n.setLocale('zh');
    assert.equal(x.w.document.querySelector('#fc-website').value, 'https://public.example/keep');
    assert.equal(x.w.document.querySelector('.fc-sheet-head h2').textContent, '打开网站');
    x.close();
    const y = boot('mobile-settings-detail.html', '?view=privacy');
    y.click('[data-c-action="toggle:accountAvatars"]');
    y.w.FresnicaI18n.setLocale('zh-TW');
    assert.equal(
        y.w.document.querySelector('.fc-sheet-head h2').textContent,
        y.w.FresnicaI18n.t('settings.privacy.avatarConsentTitle')
    );
    y.close();
});

fs.writeFileSync(
    'execution/verification-C.json',
    JSON.stringify(
        {
            generatedAt: new Date().toISOString(),
            checks: reports,
            passed: reports.filter((x) => x.status === 'passed').length,
            total: reports.length,
        },
        null,
        2
    )
);
console.log(
    JSON.stringify(
        reports.map(({ name, status, error }) => ({
            name,
            status,
            ...(error ? { error: error.split('\n').slice(0, 3).join('\n') } : {}),
        })),
        null,
        2
    )
);
process.exitCode = reports.some((x) => x.status === 'failed') ? 1 : 0;
