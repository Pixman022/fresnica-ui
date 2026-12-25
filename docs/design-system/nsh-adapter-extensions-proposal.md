# NSH adapter extensions proposal (RFC)

Status: Proposed RFC only. Merging this document records the proposal for discussion; it does not approve any extension, authorize implementation, change the existing 15-core-primitive baseline, or reopen frozen Web/Native APIs or token values. Promotion requires a separately reviewed contract change with evidence and compatibility checks.

Reference implementations (pinned revisions):

- Adapter: [`Fresnica/fresnica-ui-nsh`](https://github.com/Fresnica/fresnica-ui-nsh/tree/c987110) (`v1.3.0`, commit `c987110`)
- Consumer: [`Fresnica/fresnica-nsh`](https://github.com/Fresnica/fresnica-nsh/tree/d6369a5) (`0.20.0`, build `27`, commit `d6369a5`, NSH `0.10.1` + pure Rust)

## Context

Per `docs/design-system/platform-adapter-contract.md` Rule #6, new shared primitives are promoted only after real, stable reuse is demonstrated across at least two distinct product features. While keeping a strict 1:1 mirror of `@fresnica/ui-native`'s 15 core primitives (`Button`, `Divider`, `Field`, `Header`, `IconButton`, `InlineMessage`, `ListRow`, `Modal`, `Progress`, `Screen`, `SegmentedControl`, `Skeleton`, `StateView`, `StatusBadge`, `Typography`), `Fresnica/fresnica-nsh` maintained local UI wrappers in its app shell for the six general-purpose controls listed below.

### Reproducible measurement method and reuse matrix

Counts below were measured directly against pinned consumer commit `d6369a5` by scanning `App.tsx` and `src/**/*.{ts,tsx}`, excluding `__tests__/`, `*.test.ts`, `*.test.tsx`, and wrapper function definitions, and counting JSX invocations matching `<WrapperName\b`. For `Toast`, host producers (`statusBanner.set(`) are reported separately from the single shell host element.

| Local wrapper at `d6369a5` | JSX call sites (excl. tests/defs) | Distinct product features (≥ 2 required for shared candidate) | Proposed candidate |
| --- | --- | --- | --- |
| `GroupedCard` | 61 across 16 files (60 in 15 screens/sheets + 1 in `components.tsx` `ReviewDetails`) | `Home`, `Activity`, `Send`, `Swap`, `Markets`, `Claimable`, `dApps`, `Settings` | `Card` (`variant: "default" \| "grouped"`) |
| `FresnicaCard` | 24 across 8 files (23 in 7 screens + 1 in `components.tsx` `TransactionResult`) | `Onboarding`, `Receive`, `Send`, `Swap`, `Markets`, `Settings` | `Card` (`variant: "default" \| "grouped"`) |
| `SelectableChip` | 32 across 5 files | `Activity`, `dApps`, `Markets`, `Send`, `Swap` | `Chip` (`variant: "selectable"`) |
| `SelectPill` | 2 across 1 file (`SettingsScreen.tsx`) | `Settings` (picker trigger) | `Chip` (`variant: "select"`, action trigger) |
| `AppSwitchRow` | 12 across 4 pages inside `SettingsScreen.tsx` | `GeneralSettingsPage` (4), `AdvancedSettingsPage` (1), `SecuritySettingsPage` (3), `PrivacySettingsPage` (4) | `SwitchRow` |
| `SearchBar` | 5 across 5 files | `Activity`, `dApps`, `Settings`, `Swap`, `AddAssetSheet` | `SearchField` |
| `StatusToast` | 1 shell host (`App.tsx`); 62 `statusBanner.set(` producers across 13 files | Shell-level transient feedback (`wallet.ts` 35, `DappScreen` 5, `HomeScreen` 5, others) | `Toast` (NSH extension) |
| `AppDialog` | 0 consumer call sites (wrapper exported in `src/ui/components.tsx`) | Pending concrete consumer adoption | `Dialog` (NSH extension) |

Note on evidence levels: source/pattern checks (`scripts/test-component-contracts.mjs`), headless behavioral tests (`nsh test`), Android 35 emulator E2E, and physical-device/assistive-technology verification are distinct evidence tiers and must not be conflated.

## Cross-platform primitive mapping

| Component | Tier | Web `fresnica-ui` | `@fresnica/ui-native` | `fresnica-ui-nsh` (`c987110`) | NSH `nsh/base` backing |
| --- | --- | --- | --- | --- | --- |
| `Progress` | Core (15) | `Progress` | `Progress` | `Progress` | `Progress` (adds optional `indeterminate`) |
| `SegmentedControl` | Core (15) | `Tabs` (related) | `SegmentedControl` | `SegmentedControl` | `Tabs` + `Tab` (`selectedStyle`, native indicator) |
| `Modal` | Core (15) | `Modal` / `Drawer` | `Modal` | `Modal` | `Sheet` (optional NSH-only `detents`/`detent`, `footer`) |
| `Card` | Priority candidate | `Card` | — | `Card` | `View` surface container |
| `Chip` | Priority candidate | `Tag` (related; not equivalent for `select`) | — | `Chip` | `Toggle` (`selectable`) / `Button` (`select`) |
| `SwitchRow` | Priority candidate | `Switch` (related) | — | `SwitchRow` | `Switch` |
| `SearchField` | Candidate after a11y/behavior spec | `Input` (related) | — | `SearchField` | `Input` + clear `Button` (`focusWithinStyle`) |
| `Dialog` | NSH extension | `Modal` | — | `Dialog` | `Dialog` (`role: "dialog" \| "alertdialog"`) |
| `Toast` | NSH extension | `Notification` (related) | — | `Toast` | `Toast` (swipe-to-dismiss + `role`) |

Note on core upgrades: export and pattern checks in `fresnica-ui-nsh` do not prove behavioral identity with `@fresnica/ui-native`. `SheetDetent`, `onDetentChange`, and NSH-specific styling remain platform-specific; `footer` slot semantics should be evaluated separately without altering existing `Modal` behavior. Interactive pressed/focus styles (`activeStyle`, `focusWithinStyle`) are NSH adapter implementation details.

## Proposed behavioral contracts and illustrative APIs

The shared contract specifies behavior, semantic roles, state and accessibility. The Props below are illustrative NSH/React-style API sketches, not mandatory identical types or names across platforms. Content slots are platform-native; dimensions and colors should prefer reviewed semantic tokens. Document any adapter-specific overrides and defaults. Wallet logic, data fetching, permissions and persistence remain with the host.

### `Card`

- `variant?: "default" | "grouped"` (default `"default"`; in `c987110`, `"grouped"` ignores supplied `padding`/`gap` and enables `overflow: "hidden"` for stacked `ListRow`/`SwitchRow` lists — that precedence must be formally specified before promotion)
- `padding?: number`, `gap?: number`, `borderRadius?: number`, `borderColor?: string`
- `children: ReactNode / JSX.Element` (platform-native slot)

### `Chip`

- `label: string`
- `variant?: "selectable" | "select"` (default `"selectable"`)
- `selectable` conveys controlled toggle state (`Toggle`); `select` acts as an action/picker trigger (`Button`) with no toggle state and is not equivalent to Web `Tag`
- `selected?: boolean`, `disabled?: boolean`, `onPress: () => void`
- `trailing?: Element` (platform-native slot; decoration must not introduce nested controls), `accessibilityLabel?: string`

### `SwitchRow`

- `title: string`, `description?: string`
- `checked: boolean`, `onChange: (checked: boolean) => void`
- `disabled?: boolean`, `last?: boolean`, `accessibilityLabel?: string`

### `SearchField`

- `value: string`, `placeholder: string`, `onChange: (value: string) => void`
- `disabled?: boolean`, `leading?: Element`, `clearIcon?: Element` (platform-native slots)
- `clearAccessibilityLabel?: string`, `accessibilityLabel?: string`
- Known gap at `c987110`: omitting `clearAccessibilityLabel` falls back to `locale().close`; a dedicated localized `"Clear search"` label must be specified and tested before promotion

### `Dialog`

- `visible: boolean`, `title: string`, `description?: string`
- `role?: "dialog" | "alertdialog"` (default `"dialog"`)
- `actions?: Element`, `children?: Element` (platform-native slots)
- `onRequestClose: () => void`, `closeOnBackdropPress?: boolean`, `closeOnEscape?: boolean`
- `closeAccessibilityLabel?: string`, `closeIcon?: Element`
- Known constraint at `c987110`: defaults to closing on backdrop/Escape and includes a close button; every dismiss path must cancel without confirming, and confirmation requires an explicit action

### `Toast`

- `message: string`, `tone?: "default" | "positive" | "warning" | "negative"`
- `role?: "status" | "alert"` (default `"status"`)
- `onDismiss?: () => void`, `dismissAccessibilityLabel?: string`, `dismissIcon?: Element`
- Optional surface overrides (`surfaceColor`, `textColor`, `dismissIconColor`) are NSH compatibility mechanisms, not a promoted cross-platform color API.

### Minimum behavior to specify before promotion

- Card: non-interactive by default; grouped mode defines padding/gap precedence, separator ownership and overflow behavior. Preserve child focus indicators and support wrapping/large text.
- Chip: selectable is controlled toggle state; select is an action trigger, not a toggle. Specify activation/disabled semantics, non-color selection cues, accessible names and touch/focus targets; trailing decoration must not introduce ambiguous nested controls.
- SwitchRow: controlled checked state; specify whether only the switch or the entire row activates it and prevent double toggles. Expose one logical accessible switch, its state and description. Host handles confirmation, persistence and sensitive actions.
- SearchField: controlled text, explicit clear behavior and localized “Clear search” name; test default label, disabled/empty states, focus retention, keyboard submit and IME composition. The host owns search/debounce/data fetching and async results; test result states at integration level.
- Dialog: distinguish informational vs. confirmation use. Every dismiss path (close button, backdrop, Escape, system Back) must cancel without confirming; confirmation requires an explicit action, with safe initial focus, focus containment/restoration and an accessible cancel path. Role alone does not enforce the policy. Document behavior for destructive actions and pending operations.
- Toast: visual primitive provides status/alert announcement and optional dismiss request; define host-owned duration, queuing/replacement, deduplication, accessibility announcement and background/unmount behavior. Do not use transient feedback as the only record of critical results.
- Existing core upgrades: verify determinate/indeterminate Progress, controlled SegmentedControl selection/focus behavior, Modal dismissal/footer/scroll/safe-area behavior and backward compatibility; document NSH-only options separately.

## Token & WCAG AA contrast notes

- The author reports 0 required failures and 6 review-only gaps in the existing Native audit. That script does not establish conformance of the six proposed components or every interactive state; component-specific contrast, focus and touch-target tests remain required before promotion.
- **Open token questions (separate review; no frozen token changes here)**:
  1. Web already defines `surface-inverse` and `content-on-inverse` semantic roles. Evaluate an additive Native mapping for those roles before inventing new names or relying on consumer color overrides. Validate Toast text, dismissal affordance, and tone treatments in all supported themes.
  2. `SwitchRow` currently uses a hard-coded white thumb. Against the pinned palette, white versus the unchecked light track (`#e3e3e5`) is 1.28:1 and versus the checked dark track (`#00ca8a`) is 2.14:1. Do not claim high contrast in all states. Review state-aware thumb/track roles and required non-text contrast; verify the actual rendered switch and its accessible state before promotion.
  3. The existing `border`/surface ratios (1.28:1 light, 1.46:1 dark) do not automatically apply to `separator` (1.16:1 light, 1.22:1 dark). Decorative card dividers need not convey control boundaries; essential interactive boundaries, selected/focus indicators and visible placeholder text require their own audit (light muted placeholder on surface is 3.13:1).

## Component acceptance matrix (as of `c987110` / `d6369a5`)

| Component | Source/contract check | Headless behavior tests (`nsh test`) | EN & zh-CN copy | Light & Dark contrast audit | Long text / wrapping | Disabled / Selected / Focused states | Keyboard / IME / Back | Assistive tech (TalkBack/VoiceOver) | Physical device verification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Card` | Pass (pattern) | Pass (render only) | N/A | Pending (`separator` audit) | Pending | N/A (container) | N/A | Pending | Pending |
| `Chip` | Pass (pattern) | Pass (toggle & press) | Pending (consumer) | Pending (border/selected) | Pending | Pending (non-color cue & focus) | Pending | Pending | Pending |
| `SwitchRow` | Pass (pattern) | Pass (toggle & disabled) | Pending (consumer) | Pending (thumb 1.28:1 / 2.14:1) | Pending | Pending (focus & row-tap rule) | Pending | Pending | Pending |
| `SearchField` | Pass (pattern) | Pass (type & clear) | Pending (`Clear search` default) | Pending (`separator` & placeholder 3.13:1) | Pending | Pending (focus retention) | Pending (IME/submit) | Pending | Pending |
| `Dialog` | Pass (pattern) | Pass (open/close button) | Pending (cancel labels) | Pending (overlay/border) | Pending | Pending (initial focus/trap) | Pending (Escape/Back) | Pending | Pending |
| `Toast` | Pass (pattern) | Pass (render & dismiss) | Pending (dismiss label) | Pending (inverse roles & tones) | Pending | Pending (host queue/dedupe) | N/A | Pending (live region) | Pending |
| Core: `Progress` | Pass (pattern) | Pass (clamping & render) | N/A | Pending (track/indicator) | N/A | Pending (`indeterminate`) | N/A | Pending | Pending |
| Core: `SegmentedControl` | Pass (pattern) | Pass (tab switch) | Pending (consumer) | Pending (indicator/text) | Pending | Pending (focus indicator) | Pending (arrow keys) | Pending | Pending |
| Core: `Modal` | Pass (pattern) | Pass (header/footer/close) | Pass (`Close`/`关闭`/`關閉`) | Pending (overlay/border) | Pending (scroll) | Pending (focus restoration) | Pending (Escape/Back) | Pending | Pending |

## Proposed staged disposition and acceptance gates

- Keep the delivered core at 15. Evaluate `Card`, `Chip` and `SwitchRow` as priority shared candidates; evaluate `SearchField` after its behavior and accessibility requirements are defined. Keep `Dialog` and `Toast` as NSH extensions pending further evidence. This is a proposed evaluation order, not an API approval.
- Each promotion requires reproducible reuse in at least two distinct product features, pinned implementation and consumer revisions, a comparison with existing components, a documented behavioral/state contract, adapter compatibility and migration impact, and accessible visual/runtime evidence in supported locales and themes. File counts alone are insufficient.
- Keep NSH-specific sheet detents, detent callbacks and styles platform-specific. Evaluate a portable footer/content-slot behavior separately; verify existing Modal behavior is unchanged.
- Treat semantic token mappings/aliases as a separate additive change reviewed in Web first, followed by explicit adapter source-lock updates and regenerated outputs.
- Maintain a bilingual evidence and acceptance matrix. Distinguish source/export checks, headless behavior tests, CI and physical-device/assistive-technology verification; unverified items must remain marked pending.

### RFC merge vs. promotion gates

- **Merging this RFC PR requires only**: accurate non-normative wording, reproducible pinned evidence, bilingual doc parity, and green repository CI.
- **Promoting any component requires a separate PR** with: finalized cross-platform behavioral/API contract, Web/Native compatibility check, updated contrast/a11y tests, and verified physical-device & assistive-technology evidence for all applicable cells in the matrix above.

## Explicit non-goals

- **Host-only capabilities stay in app shells**: navigation (`NavStack`), `WebView`, biometrics, secure storage, QR/camera scanner, share sheet, URL schemes, and screen-capture protection (`FLAG_SECURE`) must never enter `fresnica-ui-nsh` or core UI packages.
- **Unverified NSH primitives are not proposed**: `Plot`, `Calendar`, `Tree`, `RichEditor`, `Carousel`, and `Menu` from `nsh/base` are intentionally excluded until at least two product features demonstrate real shared reuse.
- No runtime Web components, `@fresnica/ui-native` sources, or `design-system/tokens.json` are modified by this PR.
