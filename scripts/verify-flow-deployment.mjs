import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    REPO_ROOT,
    MANIFEST_PATH,
    V3_BRANCH,
    assert,
    sha256,
    walkFiles,
    verifyArtifact,
    parseOptions,
} from './lib/flow-deployment-contract.mjs';

export async function verifyPublisher({
    sourceSha,
    token = process.env.GITHUB_TOKEN,
    repository = process.env.GITHUB_REPOSITORY || 'Pixman022/fresnica-ui',
} = {}) {
    assert(/^[a-f0-9]{40}$/.test(sourceSha || ''), 'Live publisher verification requires an exact source SHA');
    assert(token, 'Live publisher verification requires the workflow GitHub token');
    assert(repository === 'Pixman022/fresnica-ui', 'Unexpected publication repository');
    async function api(route) {
        const response = await fetch(`https://api.github.com/repos/${repository}/${route}`, {
            headers: {
                Accept: 'application/vnd.github+json',
                Authorization: `Bearer ${token}`,
                'X-GitHub-Api-Version': '2022-11-28',
            },
            signal: AbortSignal.timeout(30000),
        });
        assert(response.ok, `Publisher verification API request failed (${response.status})`);
        return response.json();
    }
    const main = await api('git/ref/heads/main');
    assert(main.object.sha === sourceSha, 'A newer main commit exists; do not deploy an obsolete artifact');
    const retired = await api(`contents/.github/workflows/pages.yml?ref=${encodeURIComponent(V3_BRANCH)}`);
    assert(
        retired.encoding === 'base64' && typeof retired.content === 'string',
        'Cannot inspect V3 publisher workflow'
    );
    const actual = Buffer.from(retired.content, 'base64');
    const expected = fs.readFileSync(path.join(REPO_ROOT, 'execution/workflows/pages-v3-validation.yml'));
    assert(
        sha256(actual) === sha256(expected),
        'The live V3 branch has not installed the reviewed validation-only workflow'
    );
    for (const status of ['requested', 'waiting', 'pending', 'queued', 'in_progress']) {
        const runs = await api(
            `actions/workflows/pages.yml/runs?branch=${encodeURIComponent(V3_BRANCH)}&status=${status}&per_page=100`
        );
        assert(
            Array.isArray(runs?.workflow_runs),
            `Cannot inspect V3 Pages ${status} runs: workflow_runs must be an array`
        );
        assert(
            runs.workflow_runs.length === 0,
            `V3 Pages workflow still has ${status} runs; drain these before the main publisher runs: ${JSON.stringify(
                runs.workflow_runs.map((run) => ({
                    id: run?.id ?? null,
                    status: run?.status ?? status,
                    head_branch: run?.head_branch ?? null,
                }))
            )}`
        );
    }
    return { solePublisher: 'main', retiredWorkflowSha256: sha256(actual), sourceSha, v3ActiveRuns: 0 };
}

export async function verifyPublicFiles({ outputDirectory, url }) {
    const base = new URL(url);
    assert(
        base.protocol === 'https:' && !base.username && !base.password,
        'Live verification requires an HTTPS site URL without credentials'
    );
    if (!base.pathname.endsWith('/')) base.pathname += '/';
    base.search = '';
    base.hash = '';
    const names = walkFiles(outputDirectory);
    let cursor = 0;
    async function worker() {
        while (cursor < names.length) {
            const name = names[cursor++];
            const expected = sha256(fs.readFileSync(path.join(outputDirectory, name)));
            let failure;
            for (let attempt = 0; attempt < 5; attempt++) {
                const target = new URL(name.split('/').map(encodeURIComponent).join('/'), base);
                target.searchParams.set('flow_verify', `${expected.slice(0, 12)}-${attempt}-${Date.now()}`);
                try {
                    const response = await fetch(target, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
                    assert(response.ok, `HTTP ${response.status}`);
                    assert(sha256(Buffer.from(await response.arrayBuffer())) === expected, 'SHA-256 mismatch');
                    failure = undefined;
                    break;
                } catch (error) {
                    failure = error;
                    if (attempt < 4) await new Promise((resolve) => setTimeout(resolve, 3000 * (attempt + 1)));
                }
            }
            assert(!failure, `Live file failed verification: ${name} (${failure?.message})`);
        }
    }
    await Promise.all(Array.from({ length: 6 }, worker));
    return { publicUrl: base.href, verifiedFiles: names.length, releaseManifest: MANIFEST_PATH };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        const options = parseOptions(process.argv.slice(2), {
            '--output': 'value',
            '--source-sha': 'value',
            '--require-clean': 'boolean',
            '--publisher': 'boolean',
            '--url': 'value',
        });
        const outputDirectory = path.resolve(options['--output'] || path.join(REPO_ROOT, 'flow-pages-dist'));
        const report = verifyArtifact({
            outputDirectory,
            sourceSha: options['--source-sha'],
            requireClean: !!options['--require-clean'],
        });
        if (options['--publisher']) report.publisher = await verifyPublisher({ sourceSha: options['--source-sha'] });
        if (options['--url']) report.live = await verifyPublicFiles({ outputDirectory, url: options['--url'] });
        console.log(JSON.stringify(report, null, 2));
    } catch (error) {
        console.error(`Deployment verification failed: ${error.message}`);
        process.exitCode = 1;
    }
}
