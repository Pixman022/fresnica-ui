import fs from 'node:fs';
import { parse } from 'acorn';
const base = 'public/fresnica-flow-preview-20261130/';
const files = [
    'mobile-c-ui.js',
    'mobile-settings-network.js',
    'mobile-settings-detail.js',
    'mobile-dapps-features.js',
    'mobile-dapp-browser.js',
    'mobile-connected-dapps.js',
];
const translations = [],
    keys = [],
    dynamic = [];
for (const name of files) {
    const file = base + name,
        source = fs.readFileSync(file, 'utf8');
    function walk(n) {
        if (!n || typeof n !== 'object') return;
        if (n.type === 'CallExpression') {
            const callee =
                n.callee.type === 'Identifier'
                    ? n.callee.name
                    : n.callee.type === 'MemberExpression'
                      ? n.callee.property.name
                      : null;
            if (callee === 'tx' && n.arguments.every((x) => x.type === 'Literal'))
                translations.push({
                    file,
                    text: n.arguments[0]?.value,
                    zh: n.arguments[1]?.value,
                    'zh-TW': n.arguments[2]?.value || n.arguments[1]?.value,
                    context: `line ${n.loc.start.line}; ${name === 'mobile-dapp-browser.js' ? 'controlled fixture website / request result' : name === 'mobile-settings-network.js' ? 'documented first-network copy correction' : 'controlled fixture interface'}`,
                });
            if (callee === 't' && n.arguments[0]?.type === 'Literal')
                keys.push({ file, key: n.arguments[0].value, line: n.loc.start.line });
            else if (callee === 't' && n.arguments[0])
                dynamic.push({
                    file,
                    prefix: source.slice(n.arguments[0].start, n.arguments[0].end),
                    context: `conditional native copy at line ${n.loc.start.line}`,
                });
        }
        for (const x of Object.values(n)) {
            if (Array.isArray(x)) x.forEach(walk);
            else if (x && typeof x === 'object') walk(x);
        }
    }
    walk(parse(source, { ecmaVersion: 'latest', locations: true }));
}
for (const [name, en, zh] of [
    ['Orbit Swap', 'Explore Stellar asset swaps.', '探索 Stellar 资产兑换。'],
    ['Atlas Pools', 'Browse liquidity pools and positions.', '查看流动性池与持仓。'],
    ['Nova Payments', 'Send and receive on Stellar.', '通过 Stellar 付款和收款。'],
])
    translations.push({
        file: base + 'mobile-dapps-features.js',
        text: en,
        zh,
        context: 'controlled catalog fixture: ' + name,
    });
fs.writeFileSync(
    'execution/c-copy-audit.json',
    JSON.stringify(
        {
            nativeSource: 'luneShaoGM/fresnica@698e55a43b886bd5896cce41efc42d502b306f74',
            hardcoded_copy: translations,
            static_keys: keys,
            dynamic_keys: dynamic,
        },
        null,
        2
    ) + '\n'
);
console.log(
    JSON.stringify({ translations: translations.length, staticKeys: keys.length, dynamicKeys: dynamic.length })
);
