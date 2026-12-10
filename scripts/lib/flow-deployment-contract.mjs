import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    WEBSITE_INDEX_PATH,
    WEBSITE_PREVIEW_FILES,
    websitePreviewPath,
    websiteWithWalletHome,
    websiteAsset,
} from './website-wallet-preview.mjs';
import { WEBSITE_LANGUAGE_PATH, websiteReviewed } from './website-reviewed.mjs';

export const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const FLOW_DIRECTORY = 'fresnica-flow-preview-20261130';
export const MANIFEST_PATH = `${FLOW_DIRECTORY}/deployment-manifest.json`;
export const BASELINE_DIRECTORY = path.join(REPO_ROOT, 'deployment/frozen-baseline');
export const BASELINE_MANIFEST_SHA256 = '9bc66c67514ef769f0ebf0c0e598b9c52a87b4fcd1c7587d5d8e53205e46e504';
export const BASELINE_SOURCE_SHA = '8fd936dd25f3593583698c514ddb893c8adab23a';
export const OLD_GALLERY_PATH = 'fresnica-v3-motion-preview/mobile-gallery-system.js';
export const BASELINE_COUNT = 109;
export const BASELINE_BYTES = 9966020;
export const VERSION_LINK_MARKER = 'fresnica-flow-version-entry-20261130';
export const V3_BRANCH = 'design/website-vision-motion-concept-2026-10-27';

// Only this append-only outer-shell link is allowed in the old gallery.
// It does not read or write any wallet or gallery storage.
export const VERSION_LINK_APPEND = Buffer.from(
    `
/* ${VERSION_LINK_MARKER}: outer-shell link only; legacy code above is byte-preserved. */
(function () {
    'use strict';
    var sidebar = document.querySelector('.preview-sidebar');
    if (!sidebar || document.getElementById('${VERSION_LINK_MARKER}')) return;
    var heading = sidebar.querySelector('.preview-sidebar-title strong');
    if (heading) {
        heading.setAttribute('data-gallery-en', 'Interface Flow 1.0');
        heading.setAttribute('data-gallery-zh', '界面流程1.0');
        heading.textContent = document.documentElement.lang.indexOf('zh') === 0
            ? '界面流程1.0' : 'Interface Flow 1.0';
    }
    var link = document.createElement('a');
    link.id = '${VERSION_LINK_MARKER}';
    link.href = '../${FLOW_DIRECTORY}/mobile-demo-1-1.html?quick=1';
    link.setAttribute('data-gallery-en', 'Switch to Interface Flow 1.1');
    link.setAttribute('data-gallery-zh', '切换至界面流程1.1');
    link.textContent = document.documentElement.lang.indexOf('zh') === 0
        ? '切换至界面流程1.1' : 'Switch to Interface Flow 1.1';
    link.style.cssText = 'display:block;margin:12px 0;padding:12px 14px;border:1px solid currentColor;border-radius:12px;color:inherit;text-decoration:none;font:inherit;';
    var title = sidebar.querySelector('.preview-sidebar-title');
    if (title) title.after(link);
    else sidebar.prepend(link);
    function updateVersionTitle() {
        var version = document.documentElement.lang.indexOf('zh') === 0 ? '界面流程1.0' : 'Interface Flow 1.0';
        var page = document.title.replace(/^Fresnica — /, '').replace(/^(?:界面流程1\\.0|Interface Flow 1\\.0)(?: — |$)/, '');
        var next = 'Fresnica — ' + version + (page ? ' — ' + page : '');
        if (document.title !== next) document.title = next;
    }
    updateVersionTitle();
    new MutationObserver(updateVersionTitle).observe(document.querySelector('title'), {
        childList: true, characterData: true, subtree: true
    });
})();
`,
    'utf8'
);

export function assert(condition, message) {
    if (!condition) throw new Error(message);
}

export function sha256(value) {
    return createHash('sha256').update(value).digest('hex');
}

export function assertRelativePath(value) {
    assert(typeof value === 'string' && value.length > 0, 'Empty file path');
    assert(!value.includes('\\') && !/[\u0000-\u001f\u007f]/.test(value), `Unsafe path: ${value}`);
    assert(!path.posix.isAbsolute(value), `Absolute path: ${value}`);
    assert(
        value.split('/').every((part) => part && part !== '.' && part !== '..'),
        `Traversal path: ${value}`
    );
    return value;
}

export function walkFiles(directory) {
    assert(fs.existsSync(directory), `Directory is missing: ${directory}`);
    const root = fs.lstatSync(directory);
    assert(root.isDirectory() && !root.isSymbolicLink(), `Not a regular directory: ${directory}`);
    const result = [];
    const caseNames = new Set();
    function walk(relative) {
        for (const entry of fs.readdirSync(path.join(directory, relative), { withFileTypes: true })) {
            const name = assertRelativePath(relative ? `${relative}/${entry.name}` : entry.name);
            const identity = name.toLowerCase();
            assert(!caseNames.has(identity), `Case-colliding file path: ${name}`);
            caseNames.add(identity);
            const stat = fs.lstatSync(path.join(directory, name));
            assert(!stat.isSymbolicLink(), `Symbolic link is forbidden: ${name}`);
            if (stat.isDirectory()) walk(name);
            else {
                assert(stat.isFile(), `Non-regular file is forbidden: ${name}`);
                assert(stat.nlink === 1, `Hard link is forbidden: ${name}`);
                result.push(name);
            }
        }
    }
    walk('');
    return result.sort();
}

export function baselineContract(baselineDirectory = BASELINE_DIRECTORY) {
    const manifest = fs.readFileSync(path.join(baselineDirectory, 'files.sha256'));
    assert(sha256(manifest) === BASELINE_MANIFEST_SHA256, 'The pinned baseline SHA-256 manifest changed');
    const expected = new Map();
    for (const line of manifest.toString('utf8').trimEnd().split('\n')) {
        const match = /^([a-f0-9]{64}) {2}(.+)$/.exec(line);
        assert(match, `Invalid baseline manifest line: ${line}`);
        const name = assertRelativePath(match[2]);
        assert(!expected.has(name), `Duplicate baseline path: ${name}`);
        expected.set(name, match[1]);
    }
    assert(expected.size === BASELINE_COUNT, 'Unexpected frozen baseline file count');
    const site = path.join(baselineDirectory, 'site');
    const names = walkFiles(site);
    assert(names.length === BASELINE_COUNT, 'Frozen baseline contains missing or extra files');
    let bytes = 0;
    for (const name of names) {
        const content = fs.readFileSync(path.join(site, name));
        bytes += content.length;
        assert(expected.get(name) === sha256(content), `Frozen baseline differs: ${name}`);
    }
    assert(bytes === BASELINE_BYTES, 'Unexpected frozen baseline byte count');
    return { site, expected };
}

export function gitSource(sourceSha, requireClean = false) {
    const actualSha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' }).trim();
    const sha = sourceSha || actualSha;
    assert(/^[a-f0-9]{40}$/.test(sha), 'Source SHA must be a complete 40-character Git SHA');
    assert(actualSha === sha, 'Requested source SHA does not match the checked-out source');
    const status = execFileSync(
        'git',
        [
            'status',
            '--porcelain',
            '--untracked-files=all',
            '--',
            `public/${FLOW_DIRECTORY}`,
            'scripts',
            'deployment',
            'execution/workflows',
            '.github/workflows',
        ],
        { cwd: REPO_ROOT, encoding: 'utf8' }
    );
    assert(!requireClean || status.trim() === '', 'Publication source has uncommitted deployment changes');
    return { sha, dirty: status.trim() !== '' };
}

export function sourceContract(sourceDirectory = path.join(REPO_ROOT, 'public', FLOW_DIRECTORY)) {
    const names = walkFiles(sourceDirectory);
    assert(
        !names.includes('deployment-manifest.json'),
        'Generated release manifest must not be checked into preview source'
    );
    for (const required of [
        'index.html',
        'mobile-demo-1-1.html',
        'mobile-settings.html',
        'mobile-dapps.html',
        'mobile-dapp-browser.html',
        'mobile-network-nodes.html',
        'mobile-flow-core.js',
        'mobile-flow-i18n.js',
        'mobile-preview-state.js',
        'mobile-wallet-flow.js',
        'mobile-session-flow.js',
    ]) {
        assert(names.includes(required), `Required preview entry is missing: ${required}`);
    }
    for (const name of names) {
        if (!/\.(?:js|html|css)$/.test(name)) continue;
        const content = fs.readFileSync(path.join(sourceDirectory, name), 'utf8');
        assert(
            !/fresnica-gallery-|fresnica-settings-demo|fresnica-preview-horizon/.test(content),
            `Legacy storage namespace leaked into new preview: ${name}`
        );
        if (name.endsWith('.js'))
            execFileSync(process.execPath, ['--check', path.join(sourceDirectory, name)], { stdio: 'pipe' });
    }
    assert(
        fs
            .readFileSync(path.join(sourceDirectory, 'mobile-preview-state.js'), 'utf8')
            .includes('fresnica-flow-20261130:'),
        'New preview storage namespace is missing'
    );
    return { directory: sourceDirectory, names };
}

function verifyLocalReferences(root, names) {
    const available = new Set(names);
    for (const name of names.filter((item) => item.startsWith(`${FLOW_DIRECTORY}/`) && /\.(?:html|css)$/.test(item))) {
        const content = fs.readFileSync(path.join(root, name), 'utf8');
        const refs = name.endsWith('.html')
            ? Array.from(content.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/g), (match) => match[1])
            : Array.from(content.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g), (match) => match[1].trim());
        for (const ref of refs) {
            if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref)) continue;
            const target = new URL(ref, `https://artifact.invalid/${name}`);
            let resolved = decodeURIComponent(target.pathname.slice(1));
            if (resolved.endsWith('/')) resolved += 'index.html';
            assert(available.has(resolved), `Missing local reference from ${name}: ${ref}`);
        }
    }
}

export function verifyArtifact({
    outputDirectory,
    baselineDirectory = BASELINE_DIRECTORY,
    sourceDirectory = path.join(REPO_ROOT, 'public', FLOW_DIRECTORY),
    sourceSha,
    requireClean = false,
}) {
    const baseline = baselineContract(baselineDirectory);
    const source = sourceContract(sourceDirectory);
    const manifest = JSON.parse(fs.readFileSync(path.join(outputDirectory, MANIFEST_PATH), 'utf8'));
    assert(manifest.schema === 1 && manifest.version === FLOW_DIRECTORY, 'Wrong release manifest version');
    assert(manifest.baselineManifestSha256 === BASELINE_MANIFEST_SHA256, 'Wrong release baseline');
    assert(manifest.baselineSourceSha === BASELINE_SOURCE_SHA, 'Wrong legacy source provenance');
    assert(manifest.legacyPreservedCount === BASELINE_COUNT - 3, 'Wrong preserved legacy count');
    assert(manifest.allowedLegacyChange === OLD_GALLERY_PATH, 'Legacy allowlist changed');
    assert(manifest.allowedWebsiteChange === WEBSITE_INDEX_PATH, 'Website specimen allowlist changed');
    assert(manifest.allowedWebsiteLanguageChange === WEBSITE_LANGUAGE_PATH, 'Website language allowlist changed');
    assert(manifest.excludedFromSelfHash === MANIFEST_PATH, 'Release manifest self-hash exclusion changed');
    if (sourceSha) assert(manifest.sourceSha === sourceSha, 'Release manifest source SHA mismatch');
    assert(/^[a-f0-9]{40}$/.test(manifest.sourceSha), 'Invalid release source SHA');
    assert(!requireClean || manifest.dirtySource === false, 'Refusing to publish an uncommitted source composition');
    if (requireClean) gitSource(sourceSha || manifest.sourceSha, true);
    const names = walkFiles(outputDirectory);
    const websiteFiles = new Map(WEBSITE_PREVIEW_FILES.map((file) => [websitePreviewPath(file), file]));
    const expectedNames = new Set([
        ...websiteFiles.keys(),
        ...baseline.expected.keys(),
        ...source.names.map((name) => `${FLOW_DIRECTORY}/${name}`),
        MANIFEST_PATH,
    ]);
    assert(
        names.length === expectedNames.size && names.every((name) => expectedNames.has(name)),
        'Published file set has unexpected, missing, or deleted paths'
    );
    assert(
        Array.isArray(manifest.files) && manifest.files.length === names.length - 1,
        'Release hash inventory count mismatch'
    );
    const hashes = new Map();
    for (const item of manifest.files) {
        assertRelativePath(item.path);
        assert(!hashes.has(item.path), `Duplicate release inventory path: ${item.path}`);
        assert(/^[a-f0-9]{64}$/.test(item.sha256), `Invalid release checksum: ${item.path}`);
        hashes.set(item.path, item);
    }
    for (const name of names) {
        const content = fs.readFileSync(path.join(outputDirectory, name));
        if (name !== MANIFEST_PATH) {
            const item = hashes.get(name);
            assert(
                item && item.sha256 === sha256(content) && item.bytes === content.length,
                `Release inventory differs: ${name}`
            );
        }
        if (name === OLD_GALLERY_PATH) {
            const expected = Buffer.concat([fs.readFileSync(path.join(baseline.site, name)), VERSION_LINK_APPEND]);
            assert(content.equals(expected), 'Legacy gallery change exceeds the exact append-only version link');
        } else if (name === WEBSITE_INDEX_PATH || name === WEBSITE_LANGUAGE_PATH) {
            const original = fs.readFileSync(path.join(baseline.site, name));
            const previous = name === WEBSITE_INDEX_PATH ? websiteWithWalletHome(original) : original;
            const expected = websiteReviewed(REPO_ROOT, name, previous);
            assert(content.equals(expected), `Website change exceeds the exact reviewed release: ${name}`);
        } else if (websiteFiles.has(name)) {
            assert(
                content.equals(websiteAsset(REPO_ROOT, websiteFiles.get(name))),
                'Website wallet artwork differs from source'
            );
        } else if (baseline.expected.has(name)) {
            assert(sha256(content) === baseline.expected.get(name), `Protected legacy file differs: ${name}`);
        } else if (name !== MANIFEST_PATH) {
            const expected = fs.readFileSync(path.join(sourceDirectory, name.slice(FLOW_DIRECTORY.length + 1)));
            assert(content.equals(expected), `Published new preview differs from checked-out source: ${name}`);
        }
    }
    verifyLocalReferences(outputDirectory, names);
    return {
        legacyFiles: BASELINE_COUNT,
        legacyUnchanged: BASELINE_COUNT - 3,
        updatedWebsiteSpecimen: WEBSITE_INDEX_PATH,
        updatedWebsiteLanguage: WEBSITE_LANGUAGE_PATH,
        legacyAppendOnly: OLD_GALLERY_PATH,
        newFiles: source.names.length,
        totalFiles: names.length,
        sourceSha: manifest.sourceSha,
        dirtySource: manifest.dirtySource,
    };
}

export function parseOptions(args, allowed) {
    const options = {};
    for (let index = 0; index < args.length; index++) {
        const flag = args[index];
        assert(Object.hasOwn(allowed, flag), `Unknown option: ${flag}`);
        assert(!Object.hasOwn(options, flag), `Duplicate option: ${flag}`);
        if (allowed[flag] === 'boolean') options[flag] = true;
        else {
            const value = args[++index];
            assert(value && !value.startsWith('--'), `Option ${flag} requires a value`);
            options[flag] = value;
        }
    }
    return options;
}
