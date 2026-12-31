// Real Chromium geometry regression for the isolated AS17 preview (not wallet material).
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { JSDOM } from 'jsdom';

const publicRoot = fileURLToPath(new URL('../public/', import.meta.url));
const run = promisify(execFile);
const preview = '/fresnica-flow-preview-20261130/mobile-settings-detail.html';
const mime = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
};

function harness(width, lang, theme) {
    const href = preview + '?view=account-backup&context=add&audit=AS17&lang=' + lang + '&theme=' + theme;
    return `<!doctype html><html><body><pre id="result">pending</pre>
<iframe id="sample" width="${width}" height="900" style="border:0"></iframe>
<script>
const result = document.querySelector('#result'), frame = document.querySelector('#sample');
frame.addEventListener('load', () => {
    try {
        const d = frame.contentDocument;
        const root = d.querySelector('.accounts-as17-backup');
        const measure = count => {
            const grid = root.querySelector('.accounts-backup-words'), card = grid.parentElement;
            const last = grid.lastElementChild, verify = root.querySelector('[data-account-action="verify-start"]'),
                later = root.querySelector('[data-account-action="verify-later"]');
            const within = (a,b) => a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
            const cardRect = card.getBoundingClientRect();
            const fits = within(grid.firstElementChild.getBoundingClientRect(),cardRect)
                && within(last.getBoundingClientRect(),cardRect);
            root.scrollTop = 0;
            last.scrollIntoView({block:'nearest'});
            const lastReachable = within(last.getBoundingClientRect(),root.getBoundingClientRect());
            verify.scrollIntoView({block:'nearest'});
            const verifyReachable = within(verify.getBoundingClientRect(),root.getBoundingClientRect());
            later.scrollIntoView({block:'nearest'});
            const laterReachable = within(later.getBoundingClientRect(),root.getBoundingClientRect());
            const measured = {expected:count,words:grid.children.length,viewport:d.documentElement.clientWidth,
                horizontalOverflow:d.documentElement.scrollWidth-d.documentElement.clientWidth,
                cardClient:card.clientHeight,cardScroll:card.scrollHeight,pageClient:root.clientHeight,
                pageScroll:root.scrollHeight,fits,lastReachable,verifyReachable,laterReachable};
            root.scrollTop = 0;
            return measured;
        };
        const twelve = measure(12);
        root.querySelector('[data-picker-kind="length"]').click();
        d.querySelector('[data-backup-value="24"]').click();
        const twentyFour = measure(24);
        result.textContent = JSON.stringify({twelve,twentyFour});
    } catch (error) {
        result.textContent = JSON.stringify({error:String(error)});
    }
}, {once:true});
frame.src = ${JSON.stringify(href)};
</script></body></html>`;
}

function findChrome() {
    return [process.env.CHROME_BIN, 'google-chrome-stable', 'google-chrome', 'chromium-browser', 'chromium']
        .filter(Boolean)
        .find((bin) => spawnSync(bin, ['--version'], { timeout: 5000 }).status === 0);
}

export async function verifyAs17Layout() {
    const chrome = findChrome();
    if (!chrome) {
        assert.notEqual(process.env.GITHUB_ACTIONS, 'true', 'Chromium is required for AS17 geometry on GitHub Actions');
        console.warn('AS17 real layout check skipped locally: no usable Chromium executable');
        return { status: 'skipped', reason: 'No usable Chromium executable' };
    }
    const server = http.createServer(async (req, res) => {
        try {
            const url = new URL(req.url, 'http://localhost');
            if (url.pathname === '/as17-layout-test') {
                const width = Number(url.searchParams.get('width'));
                const lang = url.searchParams.get('lang');
                const theme = url.searchParams.get('theme');
                assert([320, 390, 430, 1280].includes(width));
                assert(['en', 'zh', 'zh-TW'].includes(lang));
                assert(['light', 'dark'].includes(theme));
                res.writeHead(200, { 'Content-Type': mime['.html'] });
                return res.end(harness(width, lang, theme));
            }
            const file = path.resolve(publicRoot, '.' + decodeURIComponent(url.pathname));
            assert(file.startsWith(publicRoot));
            const data = await fs.readFile(file);
            res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
            res.end(data);
        } catch {
            res.writeHead(404);
            res.end();
        }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = 'http://127.0.0.1:' + server.address().port;
    const cases = [
        [320, 'en', 'light'],
        [390, 'zh', 'light'],
        [430, 'zh', 'dark'],
        [1280, 'en', 'dark'],
        [320, 'zh-TW', 'dark'],
    ];
    const results = [];
    try {
        for (const [width, lang, theme] of cases) {
            const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'fresnica-as17-'));
            try {
                const { stdout } = await run(
                    chrome,
                    [
                        '--headless=new',
                        '--no-sandbox',
                        '--disable-gpu',
                        '--disable-dev-shm-usage',
                        '--no-first-run',
                        '--window-size=1440,1000',
                        '--virtual-time-budget=5000',
                        '--dump-dom',
                        '--user-data-dir=' + profile,
                        base + '/as17-layout-test?width=' + width + '&lang=' + lang + '&theme=' + theme,
                    ],
                    { timeout: 45000, maxBuffer: 1024 * 1024 }
                );
                const dom = new JSDOM(stdout);
                const result = JSON.parse(dom.window.document.querySelector('#result').textContent);
                dom.window.close();
                assert(!result.error, result.error);
                for (const state of [result.twelve, result.twentyFour]) {
                    const detail = JSON.stringify({ width, lang, theme, ...state });
                    assert.equal(state.words, state.expected, detail);
                    assert.equal(state.viewport, width, detail);
                    assert(state.horizontalOverflow <= 1, detail);
                    assert(state.cardScroll <= state.cardClient + 1 && state.fits, detail);
                    assert(state.lastReachable && state.verifyReachable && state.laterReachable, detail);
                }
                results.push({ width, lang, theme, ...result });
                console.log('PASS AS17 actual Chromium geometry', width, lang, theme);
            } finally {
                await fs.rm(profile, { recursive: true, force: true, maxRetries: 3 });
            }
        }
        return { status: 'passed', results };
    } finally {
        await new Promise((resolve) => server.close(resolve));
    }
}
