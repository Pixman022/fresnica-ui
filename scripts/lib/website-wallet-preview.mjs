import fs from 'node:fs';
import path from 'node:path';

export const WEBSITE_INDEX_PATH = 'fresnica-v3-motion-preview/index.html';
export const WEBSITE_PREVIEW_DIRECTORY = 'deployment/website-w01';
export const WEBSITE_PREVIEW_FILES = ['en-light', 'en-dark', 'zh-light', 'zh-dark'].map(
    (variant) => 'w01-' + variant + '.webp'
);
export const websitePreviewPath = (file) => 'fresnica-v3-motion-preview/' + file;

// The only authorized V3 website edit: replace the download section's specimen.
// Artwork is a static capture of the documented Flow 1.1 W01 funded demo, not a wallet embed.
const startMarker = '    <div class="download-phone">\n';
const endMarker = '    <span class="download-art-caption">';
const styles = `<style id="w01-website-preview">
#v3-availability .download-phone.w01-preview{padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
#v3-availability .w01-preview img{display:none;width:100%;height:100%;position:absolute;inset:0;object-fit:contain}
html:not(.v3-theme-dark):not(:lang(zh)) #v3-availability .w01-preview .w01-en-light,
html.v3-theme-dark:not(:lang(zh)) #v3-availability .w01-preview .w01-en-dark,
html:not(.v3-theme-dark):lang(zh) #v3-availability .w01-preview .w01-zh-light,
html.v3-theme-dark:lang(zh) #v3-availability .w01-preview .w01-zh-dark{display:block}
</style>
`;
const specimen = `    <div class="download-phone w01-preview">
${WEBSITE_PREVIEW_FILES.map((file) => {
    const variant = file.slice(0, -5);
    const alt = variant.startsWith('w01-zh')
        ? 'Fresnica 钱包首页：转账、兑换、收款和资产列表'
        : 'Fresnica wallet home with Send, Swap, Receive, and assets';
    return `      <img class="${variant}" src="./${file}" width="680" height="1482" alt="${alt}" loading="lazy" decoding="async">`;
}).join('\n')}
    </div>
`;

export function websiteWithWalletHome(baseline) {
    const html = baseline.toString('utf8');
    const start = html.indexOf(startMarker);
    const end = html.indexOf(endMarker, start + startMarker.length);
    const head = html.indexOf('</head>');
    if (
        head < 0 ||
        start < head ||
        end < start ||
        html.indexOf(startMarker, start + startMarker.length) !== -1 ||
        !html.slice(start, end).includes('WALLET / OVERVIEW')
    )
        throw new Error('Frozen website mobile specimen markers changed');
    return Buffer.from(html.slice(0, head) + styles + html.slice(head, start) + specimen + html.slice(end));
}

export function websiteAsset(repoRoot, file) {
    const filename = path.join(repoRoot, WEBSITE_PREVIEW_DIRECTORY, file);
    if (!fs.lstatSync(filename).isFile()) throw new Error('Website specimen asset is not a regular file');
    return fs.readFileSync(filename);
}
