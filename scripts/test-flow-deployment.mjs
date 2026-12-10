import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import nodeAssert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { compose } from './compose-flow-preview.mjs';
import { verifyPublisher } from './verify-flow-deployment.mjs';
import { WEBSITE_INDEX_PATH, WEBSITE_PREVIEW_FILES, websitePreviewPath } from './lib/website-wallet-preview.mjs';
import { WEBSITE_LANGUAGE_PATH } from './lib/website-reviewed.mjs';
import {
    BASELINE_DIRECTORY,
    FLOW_DIRECTORY,
    MANIFEST_PATH,
    OLD_GALLERY_PATH,
    REPO_ROOT,
    VERSION_LINK_APPEND,
    VERSION_LINK_MARKER,
    sha256,
    verifyArtifact,
} from './lib/flow-deployment-contract.mjs';

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'fresnica-deploy-guard-'));
const output = path.join(temporary, 'site');
const source = path.join(REPO_ROOT, 'public', FLOW_DIRECTORY);
const results = [];
function test(name, run) {
    run();
    results.push({ name, passed: true });
}
function mutate(name, change, check) {
    const file = path.join(output, name);
    const original = fs.readFileSync(file);
    const originalManifest = fs.readFileSync(path.join(output, MANIFEST_PATH));
    try {
        change(file);
        check();
    } finally {
        fs.writeFileSync(file, original);
        fs.writeFileSync(path.join(output, MANIFEST_PATH), originalManifest);
    }
}
function updateInventory(name) {
    const file = path.join(output, MANIFEST_PATH);
    const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
    const row = manifest.files.find((item) => item.path === name);
    const bytes = fs.readFileSync(path.join(output, name));
    row.sha256 = sha256(bytes);
    row.bytes = bytes.length;
    fs.writeFileSync(file, JSON.stringify(manifest));
}
function verify() {
    return verifyArtifact({ outputDirectory: output });
}

try {
    test('Complete composition preserves all 109 old paths and adds the actual new source', () => {
        const report = compose({ outputDirectory: output });
        nodeAssert.equal(report.legacyFiles, 109);
        nodeAssert.equal(report.legacyUnchanged, 106);
        nodeAssert.equal(report.updatedWebsiteSpecimen, WEBSITE_INDEX_PATH);
        nodeAssert.equal(report.updatedWebsiteLanguage, WEBSITE_LANGUAGE_PATH);
        nodeAssert.equal(report.legacyAppendOnly, OLD_GALLERY_PATH);
        nodeAssert.ok(report.newFiles >= 70);
        nodeAssert.equal(verify().totalFiles, report.totalFiles);
    });
    test('The V3 website shows only the four static W01 variants inside the download specimen', () => {
        const doc = new JSDOM(fs.readFileSync(path.join(output, WEBSITE_INDEX_PATH), 'utf8')).window.document;
        const preview = doc.querySelector('#v3-availability .download-phone.w01-preview');
        nodeAssert.ok(preview);
        nodeAssert.equal(preview.querySelectorAll('iframe, button, a, input').length, 0);
        nodeAssert.deepEqual(
            [...preview.querySelectorAll('img')].map((img) => img.getAttribute('src')),
            WEBSITE_PREVIEW_FILES.map((file) => './' + file)
        );
        nodeAssert.ok(!doc.querySelector('#v3-availability .phone-overview'));
    });
    test('The reviewed website retains approved scene structure and Chinese ecosystem titles', () => {
        const doc = new JSDOM(fs.readFileSync(path.join(output, WEBSITE_INDEX_PATH), 'utf8')).window.document;
        const heroAlignment = doc.querySelector('#hero-desktop-visual-alignment').textContent;
        nodeAssert.ok(heroAlignment.includes('@media(min-width:991px)'));
        nodeAssert.ok(heroAlignment.includes('#overview.stage .hero{grid-template-rows:max-content;}'));
        nodeAssert.ok(heroAlignment.includes('#overview .hero-copy{align-self:center;}'));
        nodeAssert.equal(doc.querySelectorAll('#v3-features .feature-card').length, 5);
        nodeAssert.equal(doc.querySelectorAll('#v3-workspace .desktop-panel').length, 1);
        nodeAssert.equal(doc.querySelectorAll('#v3-workspace .desktop-tabs').length, 0);
        nodeAssert.equal(doc.querySelectorAll('#v3-security .security-principle').length, 3);
        nodeAssert.equal(doc.querySelectorAll('.faq-line button').length, 6);
        nodeAssert.equal(
            doc.querySelector('#desktop-panel-assets .dp-balance-summary strong').textContent,
            '$1,248.76'
        );
        const language = fs.readFileSync(path.join(output, WEBSITE_LANGUAGE_PATH), 'utf8');
        nodeAssert.ok(language.includes('"Start with your assets.": "从资产出发"'));
        nodeAssert.ok(language.includes('"Explore what’s next.": "连接更多可能"'));
        nodeAssert.ok(language.includes('"Everything you need.": "日常所需"'));
        nodeAssert.ok(language.includes('"In one wallet.": "尽在一处"'));
    });
    test('Website copy outside the exact reviewed release and artwork cannot be laundered by inventory edits', () => {
        mutate(
            WEBSITE_INDEX_PATH,
            (file) => {
                fs.appendFileSync(file, '\n<!-- unauthorized mutation -->');
                updateInventory(WEBSITE_INDEX_PATH);
            },
            () => nodeAssert.throws(verify, /exact reviewed release/)
        );
        mutate(
            WEBSITE_LANGUAGE_PATH,
            (file) => {
                fs.appendFileSync(file, '\n// unauthorized language mutation');
                updateInventory(WEBSITE_LANGUAGE_PATH);
            },
            () => nodeAssert.throws(verify, /exact reviewed release/)
        );
        const image = websitePreviewPath(WEBSITE_PREVIEW_FILES[0]);
        mutate(
            image,
            (file) => {
                fs.appendFileSync(file, 'unauthorized artwork change');
                updateInventory(image);
            },
            () => nodeAssert.throws(verify, /artwork differs from source/)
        );
    });
    test('A forged inventory cannot permit changed protected legacy content', () => {
        mutate(
            'index.html',
            (file) => {
                fs.appendFileSync(file, '\n<!-- unauthorized mutation -->');
                updateInventory('index.html');
            },
            () => nodeAssert.throws(verify, /Protected legacy file differs/)
        );
    });
    test('Deleting an old path is rejected', () => {
        mutate(
            'index.html',
            (file) => fs.unlinkSync(file),
            () => nodeAssert.throws(verify, /missing, or deleted paths/)
        );
    });
    test('The allowlisted old file accepts only the exact append-only shell entry', () => {
        mutate(
            OLD_GALLERY_PATH,
            (file) => {
                fs.appendFileSync(file, '\nwindow.unauthorizedLegacyChange = true;');
                updateInventory(OLD_GALLERY_PATH);
            },
            () => nodeAssert.throws(verify, /exact append-only version link/)
        );
    });
    test('New content must match checked-out source even if its inventory is forged', () => {
        const name = `${FLOW_DIRECTORY}/index.html`;
        mutate(
            name,
            (file) => {
                fs.appendFileSync(file, '\n<!-- unreviewed source -->');
                updateInventory(name);
            },
            () => nodeAssert.throws(verify, /differs from checked-out source/)
        );
    });
    test('Unexpected output outside the new directory is rejected', () => {
        const file = path.join(output, 'unexpected.txt');
        fs.writeFileSync(file, 'unexpected');
        try {
            nodeAssert.throws(verify, /unexpected, missing, or deleted paths/);
        } finally {
            fs.unlinkSync(file);
        }
    });
    test('Symbolic links cannot enter a Pages artifact', () => {
        const file = path.join(output, 'symlink');
        fs.symlinkSync(path.join(output, 'index.html'), file);
        try {
            nodeAssert.throws(verify, /Symbolic link is forbidden/);
        } finally {
            fs.unlinkSync(file);
        }
    });
    test('Hard links cannot enter a Pages artifact', () => {
        const file = path.join(output, 'hardlink');
        fs.linkSync(path.join(output, 'index.html'), file);
        try {
            nodeAssert.throws(verify, /Hard link is forbidden/);
        } finally {
            fs.unlinkSync(file);
        }
    });
    test('Dirty-source manifests cannot pass a production publication check', () => {
        mutate(
            MANIFEST_PATH,
            (file) => {
                const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
                manifest.dirtySource = true;
                fs.writeFileSync(file, JSON.stringify(manifest));
            },
            () =>
                nodeAssert.throws(
                    () => verifyArtifact({ outputDirectory: output, requireClean: true }),
                    /uncommitted source composition/
                )
        );
    });
    test('A source SHA mismatch is rejected', () => {
        nodeAssert.throws(
            () => verifyArtifact({ outputDirectory: output, sourceSha: '0'.repeat(40) }),
            /source SHA mismatch/
        );
    });
    test('Composer refuses to delete an unrelated output directory', () => {
        const unrelated = path.join(temporary, 'unrelated');
        fs.mkdirSync(unrelated);
        fs.writeFileSync(path.join(unrelated, 'keep.txt'), 'keep');
        nodeAssert.throws(() => compose({ outputDirectory: unrelated }), /without a generated release manifest/);
        nodeAssert.equal(fs.readFileSync(path.join(unrelated, 'keep.txt'), 'utf8'), 'keep');
    });
    test('Broken local asset references block composition', () => {
        const fixture = path.join(temporary, 'broken-source');
        fs.cpSync(source, fixture, { recursive: true });
        fs.appendFileSync(path.join(fixture, 'index.html'), '<script src="missing-file.js"></script>');
        nodeAssert.throws(
            () => compose({ outputDirectory: path.join(temporary, 'broken-site'), sourceDirectory: fixture }),
            /Missing local reference/
        );
    });
    test('A legacy storage key in new JavaScript blocks composition', () => {
        const fixture = path.join(temporary, 'storage-source');
        fs.cpSync(source, fixture, { recursive: true });
        fs.appendFileSync(path.join(fixture, 'mobile-preview-state.js'), '\n/* fresnica-gallery-language */');
        nodeAssert.throws(
            () => compose({ outputDirectory: path.join(temporary, 'storage-site'), sourceDirectory: fixture }),
            /Legacy storage namespace/
        );
    });
    test('A corrupted frozen baseline cannot be laundered through composition', () => {
        const fixture = path.join(temporary, 'corrupt-baseline');
        fs.cpSync(BASELINE_DIRECTORY, fixture, { recursive: true });
        fs.appendFileSync(path.join(fixture, 'site/index.html'), 'corrupted');
        nodeAssert.throws(
            () => compose({ outputDirectory: path.join(temporary, 'corrupt-site'), baselineDirectory: fixture }),
            /Frozen baseline differs/
        );
    });
    test('Version entry changes only the outer sidebar and writes no old or new storage', () => {
        const dom = new JSDOM(
            '<html lang="zh"><head><title>Fresnica — 首页</title></head><aside class="preview-sidebar"><div class="preview-sidebar-title"><strong>界面示例</strong></div><nav class="preview-nav"></nav><footer class="preview-sidebar-foot">Old footer</footer></aside><main id="wallet">Old content</main></html>',
            {
                url: 'https://preview.example/fresnica-v3-motion-preview/mobile-demo-1-1.html',
                runScripts: 'outside-only',
            }
        );
        try {
            const before = dom.window.document.querySelector('main').outerHTML;
            dom.window.localStorage.setItem('fresnica-gallery-language', 'zh');
            dom.window.eval(VERSION_LINK_APPEND.toString('utf8'));
            dom.window.eval(VERSION_LINK_APPEND.toString('utf8'));
            const links = dom.window.document.querySelectorAll(`#${VERSION_LINK_MARKER}`);
            nodeAssert.equal(links.length, 1);
            nodeAssert.equal(links[0].textContent, '切换至界面流程1.1');
            nodeAssert.equal(new URL(links[0].href).pathname, `/${FLOW_DIRECTORY}/mobile-demo-1-1.html`);
            nodeAssert.equal(dom.window.document.title, 'Fresnica — 界面流程1.0 — 首页');
            nodeAssert.equal(
                dom.window.document.querySelector('.preview-sidebar-title strong').textContent,
                '界面流程1.0'
            );
            nodeAssert.equal(links[0].nextElementSibling.className, 'preview-nav');
            nodeAssert.equal(new URL(links[0].href).searchParams.get('quick'), '1');
            nodeAssert.equal(dom.window.document.querySelector('main').outerHTML, before);
            nodeAssert.equal(dom.window.localStorage.length, 1);
            nodeAssert.equal(dom.window.localStorage.getItem('fresnica-gallery-language'), 'zh');
            nodeAssert.equal(dom.window.sessionStorage.length, 0);
        } finally {
            dom.window.close();
        }
    });
    const realFetch = globalThis.fetch;
    const currentSha = JSON.parse(fs.readFileSync(path.join(output, MANIFEST_PATH), 'utf8')).sourceSha;
    const retiredWorkflow = fs.readFileSync(path.join(REPO_ROOT, 'execution/workflows/pages-v3-validation.yml'));
    async function publisherTest(name, responseFor, expectedFailure, additionalChecks = []) {
        for (const scenario of [{ responseFor, expectedFailure }, ...additionalChecks]) {
            globalThis.fetch = async (url) => {
                const route = new URL(url);
                const special = scenario.responseFor(route);
                const body =
                    special ??
                    (route.pathname.endsWith('/git/ref/heads/main')
                        ? { object: { sha: currentSha } }
                        : route.pathname.includes('/contents/')
                          ? { encoding: 'base64', content: retiredWorkflow.toString('base64') }
                          : { total_count: 0, workflow_runs: [] });
                return { ok: true, status: 200, json: async () => body };
            };
            try {
                const operation = verifyPublisher({ sourceSha: currentSha, token: 'local-test-placeholder' });
                if (scenario.expectedFailure) await nodeAssert.rejects(operation, scenario.expectedFailure);
                else nodeAssert.equal((await operation).solePublisher, 'main');
            } finally {
                globalThis.fetch = realFetch;
            }
        }
        results.push({ name, passed: true });
    }
    await publisherTest(
        'Live publisher guard validates run arrays and accepts latest main with the retired V3 workflow and no actual runs',
        () => undefined,
        undefined,
        [
            {
                responseFor: (url) =>
                    url.searchParams.has('status') ? { total_count: 8, workflow_runs: [] } : undefined,
            },
            ...[undefined, null, {}, 'invalid'].map((workflowRuns) => ({
                responseFor: (url) =>
                    url.searchParams.has('status') ? { total_count: 0, workflow_runs: workflowRuns } : undefined,
                expectedFailure: /workflow_runs must be an array/,
            })),
        ]
    );
    await publisherTest(
        'An obsolete main run cannot pass the publisher guard',
        (url) => (url.pathname.endsWith('/git/ref/heads/main') ? { object: { sha: '0'.repeat(40) } } : undefined),
        /newer main commit/
    );
    await publisherTest(
        'A V3 workflow that still publishes cannot pass the publisher guard',
        (url) =>
            url.pathname.includes('/contents/')
                ? { encoding: 'base64', content: Buffer.from('permissions: { pages: write }').toString('base64') }
                : undefined,
        /has not installed/
    );
    await publisherTest(
        'Actual old V3 runs block every active status even when total_count is zero',
        (url) =>
            url.searchParams.get('status') === 'queued' ? { total_count: 1, workflow_runs: [{ id: 1 }] } : undefined,
        /still has queued runs/,
        ['requested', 'waiting', 'pending', 'queued', 'in_progress'].map((status) => ({
            responseFor: (url) =>
                url.searchParams.get('status') === status
                    ? {
                          total_count: 0,
                          workflow_runs: [{ id: 7, status, head_branch: 'old-v3-fixture' }],
                      }
                    : undefined,
            expectedFailure: new RegExp(
                `still has ${status} runs.*"id":7.*"status":"${status}".*"head_branch":"old-v3-fixture"`
            ),
        }))
    );
    await publisherTest(
        'An old V3 run awaiting environment review also blocks publishing',
        (url) =>
            url.searchParams.get('status') === 'waiting' ? { total_count: 1, workflow_runs: [{ id: 1 }] } : undefined,
        /still has waiting runs/
    );
    const report = { passed: results.length, total: results.length, results };
    fs.writeFileSync(
        path.join(REPO_ROOT, 'execution/verification-deployment.json'),
        `${JSON.stringify(report, null, 2)}\n`
    );
    console.log(JSON.stringify(report, null, 2));
} finally {
    fs.rmSync(temporary, { recursive: true, force: true });
}
