import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    REPO_ROOT,
    FLOW_DIRECTORY,
    MANIFEST_PATH,
    BASELINE_DIRECTORY,
    BASELINE_MANIFEST_SHA256,
    BASELINE_SOURCE_SHA,
    BASELINE_COUNT,
    OLD_GALLERY_PATH,
    VERSION_LINK_APPEND,
    assert,
    sha256,
    walkFiles,
    baselineContract,
    sourceContract,
    gitSource,
    parseOptions,
    verifyArtifact,
} from './lib/flow-deployment-contract.mjs';

import {
    WEBSITE_INDEX_PATH,
    WEBSITE_PREVIEW_FILES,
    websitePreviewPath,
    websiteWithWalletHome,
    websiteAsset,
} from './lib/website-wallet-preview.mjs';
import { WEBSITE_LANGUAGE_PATH, websiteReviewed } from './lib/website-reviewed.mjs';

function isWithin(child, parent) {
    const relative = path.relative(parent, child);
    return (
        relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))
    );
}

export function compose({
    outputDirectory = path.join(REPO_ROOT, 'flow-pages-dist'),
    baselineDirectory = BASELINE_DIRECTORY,
    sourceDirectory = path.join(REPO_ROOT, 'public', FLOW_DIRECTORY),
    sourceSha,
    requireClean = false,
} = {}) {
    const output = path.resolve(outputDirectory);
    assert(output !== REPO_ROOT && output !== path.parse(output).root, 'Unsafe output directory');
    for (const protectedPath of [baselineDirectory, sourceDirectory]) {
        assert(
            !isWithin(output, protectedPath) && !isWithin(protectedPath, output),
            'Output overlaps deployment source or baseline'
        );
    }
    assert(
        !fs.existsSync(output) || (fs.lstatSync(output).isDirectory() && !fs.lstatSync(output).isSymbolicLink()),
        'Output is not a regular directory'
    );
    if (fs.existsSync(output)) {
        const marker = path.join(output, MANIFEST_PATH);
        assert(fs.existsSync(marker), 'Refuse to replace a directory without a generated release manifest');
        const oldManifest = JSON.parse(fs.readFileSync(marker, 'utf8'));
        assert(
            oldManifest.schema === 1 && oldManifest.version === FLOW_DIRECTORY,
            'Refuse to replace an unrelated generated directory'
        );
    }
    const baseline = baselineContract(baselineDirectory);
    const source = sourceContract(sourceDirectory);
    const git = gitSource(sourceSha, requireClean);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const stagingRoot = fs.mkdtempSync(path.join(path.dirname(output), '.flow-compose-'));
    const staging = path.join(stagingRoot, 'site');
    try {
        fs.cpSync(baseline.site, staging, { recursive: true, force: false, errorOnExist: true });
        fs.cpSync(source.directory, path.join(staging, FLOW_DIRECTORY), {
            recursive: true,
            force: false,
            errorOnExist: true,
        });
        fs.appendFileSync(path.join(staging, OLD_GALLERY_PATH), VERSION_LINK_APPEND);
        const website = path.join(staging, WEBSITE_INDEX_PATH);
        fs.writeFileSync(
            website,
            websiteReviewed(REPO_ROOT, WEBSITE_INDEX_PATH, websiteWithWalletHome(fs.readFileSync(website)))
        );
        const language = path.join(staging, WEBSITE_LANGUAGE_PATH);
        fs.writeFileSync(language, websiteReviewed(REPO_ROOT, WEBSITE_LANGUAGE_PATH, fs.readFileSync(language)));
        for (const file of WEBSITE_PREVIEW_FILES) {
            fs.writeFileSync(path.join(staging, websitePreviewPath(file)), websiteAsset(REPO_ROOT, file), {
                flag: 'wx',
            });
        }
        const files = walkFiles(staging).map((name) => {
            const content = fs.readFileSync(path.join(staging, name));
            return { path: name, bytes: content.length, sha256: sha256(content) };
        });
        const manifest = {
            schema: 1,
            version: FLOW_DIRECTORY,
            sourceSha: git.sha,
            dirtySource: git.dirty,
            baselineSourceSha: BASELINE_SOURCE_SHA,
            baselineManifestSha256: BASELINE_MANIFEST_SHA256,
            baselineFileCount: BASELINE_COUNT,
            legacyPreservedCount: BASELINE_COUNT - 3,
            allowedLegacyChange: OLD_GALLERY_PATH,
            allowedWebsiteChange: WEBSITE_INDEX_PATH,
            allowedWebsiteLanguageChange: WEBSITE_LANGUAGE_PATH,
            excludedFromSelfHash: MANIFEST_PATH,
            files,
        };
        fs.writeFileSync(path.join(staging, MANIFEST_PATH), `${JSON.stringify(manifest, null, 2)}\n`);
        const report = verifyArtifact({
            outputDirectory: staging,
            baselineDirectory,
            sourceDirectory,
            sourceSha: git.sha,
            requireClean,
        });
        if (fs.existsSync(output)) fs.rmSync(output, { recursive: true });
        fs.renameSync(staging, output);
        return { outputDirectory: output, ...report };
    } finally {
        if (fs.existsSync(stagingRoot)) fs.rmSync(stagingRoot, { recursive: true });
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const options = parseOptions(process.argv.slice(2), {
            '--output': 'value',
            '--source-sha': 'value',
            '--require-clean': 'boolean',
        });
        console.log(
            JSON.stringify(
                compose({
                    outputDirectory: options['--output'],
                    sourceSha: options['--source-sha'],
                    requireClean: !!options['--require-clean'],
                }),
                null,
                2
            )
        );
    } catch (error) {
        console.error(`Composition failed: ${error.message}`);
        process.exitCode = 1;
    }
}
