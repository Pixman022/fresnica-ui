import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { WEBSITE_INDEX_PATH } from './website-wallet-preview.mjs';

export const WEBSITE_LANGUAGE_PATH = 'fresnica-v3-motion-preview/m12-experience.js';

// Exact, reviewed release snapshots. The pinned frozen baseline and W01 artwork stay intact.
// The index input is the existing W01-patched website; the language input is the frozen file.
const approved = {
    [WEBSITE_INDEX_PATH]: {
        file: 'index.html.snapshot',
        base: '15b7276ce9b522b77d3fcb9ee3c779af2b7519bfbf04e9c62749dde0d8b076b3',
        reviewed: '31d4ceb9d2cab106d911c6cebadd5f89142ddd3b3475e80e3ee4bef26e40d46d',
    },
    [WEBSITE_LANGUAGE_PATH]: {
        file: 'm12-experience.js.snapshot',
        base: '3bb7a6c1b9b92208f7d9054e35585ac0114f8170694e7948900d84799d283ae2',
        reviewed: '37eb028262d2673ff04c0f2f4dcabffc9fc48fee3b1a1d31f2a74696b7f95b6a',
    },
};

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function websiteReviewed(repoRoot, name, previous) {
    const spec = approved[name];
    if (!Object.hasOwn(approved, name) || digest(previous) !== spec.base)
        throw new Error(`Website reviewed input differs from the approved prior artifact: ${name}`);
    const filename = path.join(repoRoot, 'deployment/website-reviewed-20261210', spec.file);
    const stat = fs.lstatSync(filename);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1)
        throw new Error(`Website reviewed snapshot is not a regular file: ${name}`);
    const bytes = fs.readFileSync(filename);
    if (digest(bytes) !== spec.reviewed) throw new Error(`Website reviewed snapshot checksum differs: ${name}`);
    return bytes;
}
