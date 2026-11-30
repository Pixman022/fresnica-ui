# ADR 0006: Isolated Document Flow Preview

## Status

Accepted — 2026-11-30

## Context

The document-driven wallet preview must keep the existing published examples intact while adding complete, testable flows. Receive and Request need machine-readable QR codes that encode the displayed public address or payment URI. A decorative QR pattern would misrepresent the product behavior.

## Decision

Keep the new static application under `public/fresnica-flow-preview-20261130/`, with independent browser storage and transient authorization state. It uses controlled public fixtures and does not contain a wallet SDK, signer, real chain submission or stored secret material. The existing component library and its dependency graph remain unchanged.

Vendor `qrcode-generator` 2.0.4, MIT, solely inside this static preview. Load its encoder only on Receive, Request and their host pages. Retain upstream copyright and license text. Source archive: `https://registry.npmjs.org/qrcode-generator/-/qrcode-generator-2.0.4.tgz`. Upstream repository: `https://github.com/kazuhikoarase/qrcode-generator`.

The original encoder SHA-256 is `79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c`; the UTF-8 adapter SHA-256 is `e522d64003b332e29271fdce4993ed3ae2934c8947f41654bd324ddcfa2de301`. Formatting may change published source bytes; provenance records refer to the upstream archive contents.

Publish by composing the complete captured live-site artifact with the new directory. Allow only a documented outer-shell version-switch patch in the prior gallery. Hash checks must protect every other old file, and later Pages deployments must preserve this composition contract.

## Consequences

- The package still has only the runtime dependency approved in ADR 0005; the preview encoder is not bundled or exported by the library. The library build sets `copyPublicDir: false` so static preview files do not enter the npm `dist` package; the demo build and local preview keep serving them.
- Old and new preview state cannot overwrite one another.
- QR data is usable; scanner, device, authorization and network outcomes remain explicit controlled preview scenarios.
- A publication must fail if legacy files disappear or differ outside the version-switch allowlist.
