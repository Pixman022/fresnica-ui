# NSH adapter extensions proposal (RFC)

Status: Proposed for design-system review (does not modify the frozen Web 1.0.0 or `@fresnica/ui-native` `1.1.0-rc.1` surfaces).

Reference implementations:

- Adapter: [`Fresnica/fresnica-ui-nsh`](https://github.com/Fresnica/fresnica-ui-nsh) (`v1.3.0`)
- Consumer: [`Fresnica/fresnica-nsh`](https://github.com/Fresnica/fresnica-nsh) (`0.20.0`, build `27`, NSH `0.10.1` + pure Rust)

## Context

Per `docs/design-system/platform-adapter-contract.md` Rule #6, new shared primitives are promoted only after real, stable reuse is demonstrated. While keeping a strict 1:1 mirror of `@fresnica/ui-native`'s 15 core primitives (`Button`, `Divider`, `Field`, `Header`, `IconButton`, `InlineMessage`, `ListRow`, `Modal`, `Progress`, `Screen`, `SegmentedControl`, `Skeleton`, `StateView`, `StatusBadge`, `Typography`), `Fresnica/fresnica-nsh` still had to maintain hand-rolled UI wrappers in its app shell for six general-purpose controls.

Measured reuse inside `Fresnica/fresnica-nsh`:

| Local wrapper | Reuse count | Scope | Proposed primitive |
| --- | --- | --- | --- |
| `GroupedCard` + `FresnicaCard` | 61 + 24 (85 total) | 16 + 8 files | `Card` (`variant: "default" \| "grouped"`) |
| `SelectableChip` + `SelectPill` | 32 + 2 (34 total) | 5 + 1 files | `Chip` (`variant: "selectable" \| "select"`) |
| `AppSwitchRow` | 12 | Settings (General, Security, Privacy, Advanced, Developer) | `SwitchRow` |
| `SearchBar` | 5 | 5 screens/pickers | `SearchField` |
| `StatusToast` | 1 (global shell host) | App-wide transient feedback banner | `Toast` |
| Confirmation overlay need | Shell/action confirmations | Distinct from bottom-sheet `Modal` | `Dialog` |

To stop duplicating UI primitives in the host app while keeping wallet logic and permissions out of the UI library, `fresnica-ui-nsh v1.3.0` consolidated all six as **proposed pure-UI extensions** backed by NSH `nsh/base` semantic primitives, and upgraded three core primitives internally without breaking `@fresnica/ui-native` contracts.

## Cross-platform primitive mapping

| Component | Tier | Web `fresnica-ui` | `@fresnica/ui-native` | `fresnica-ui-nsh` (`v1.3.0`) | NSH `nsh/base` backing |
| --- | --- | --- | --- | --- | --- |
| `Progress` | Core (15) | `Progress` | `Progress` | `Progress` | `Progress` (adds optional `indeterminate`) |
| `SegmentedControl` | Core (15) | `Tabs` (related) | `SegmentedControl` | `SegmentedControl` | `Tabs` + `Tab` (`selectedStyle`, native indicator) |
| `Modal` | Core (15) | `Modal` / `Drawer` | `Modal` | `Modal` | `Sheet` (optional `detents`, `detent`, `footer`) |
| `Card` | Proposed | `Card` | — | `Card` | `View` surface container |
| `Chip` | Proposed | `Tag` (related) | — | `Chip` | `Toggle` (`selectable`) / `Button` (`select`) |
| `Dialog` | Proposed | `Modal` | — | `Dialog` | `Dialog` (`role: "dialog" \| "alertdialog"`) |
| `SearchField` | Proposed | `Input` (related) | — | `SearchField` | `Input` + clear `Button` (`focusWithinStyle`) |
| `SwitchRow` | Proposed | `Switch` (related) | — | `SwitchRow` | `Switch` |
| `Toast` | Proposed | `Notification` (related) | — | `Toast` | `Toast` (swipe-to-dismiss + `role`) |

Note on interactive states: `fresnica-ui-nsh` uses NSH native `activeStyle` (`primaryPressed` / `surfaceRaised`) and `focusWithinStyle` on interactive controls so pressed and focus feedback runs natively with zero JS frame overhead.

## Proposed platform-neutral Props contracts

All props avoid platform-specific types and wallet domain concepts:

### `Card`

- `variant?: "default" | "grouped"` (default `"default"`; `"grouped"` removes inner padding and enables `overflow: "hidden"` for stacked `ListRow` / `SwitchRow` lists)
- `padding?: number`, `gap?: number`, `borderRadius?: number`, `borderColor?: string`
- `children: ReactNode / JSX.Element`

### `Chip`

- `label: string`
- `variant?: "selectable" | "select"` (default `"selectable"`)
- `selected?: boolean`, `disabled?: boolean`
- `onPress: () => void`
- `trailing?: Element`, `accessibilityLabel?: string`

### `Dialog`

- `visible: boolean`, `title: string`, `description?: string`
- `role?: "dialog" | "alertdialog"` (default `"dialog"`)
- `actions?: Element`, `children?: Element`
- `onRequestClose: () => void`, `closeOnBackdropPress?: boolean`, `closeOnEscape?: boolean`
- `closeAccessibilityLabel?: string`, `closeIcon?: Element`

### `SearchField`

- `value: string`, `placeholder: string`, `onChange: (value: string) => void`
- `disabled?: boolean`, `leading?: Element`, `clearIcon?: Element`
- `clearAccessibilityLabel?: string`, `accessibilityLabel?: string`

### `SwitchRow`

- `title: string`, `description?: string`
- `checked: boolean`, `onChange: (checked: boolean) => void`
- `disabled?: boolean`, `last?: boolean`, `accessibilityLabel?: string`

### `Toast`

- `message: string`, `tone?: "default" | "positive" | "warning" | "negative"`
- `role?: "status" | "alert"` (default `"status"`)
- `onDismiss?: () => void`, `dismissAccessibilityLabel?: string`, `dismissIcon?: Element`
- Optional surface overrides (`surfaceColor`, `textColor`, `dismissIconColor`) until a shared inverted-surface token is formalized

## Token & WCAG AA contrast notes

- `fresnica-ui-nsh v1.3.0` passes the verbatim `@fresnica/ui-native` contrast audit script with **0 required failures** (6 known review-only gaps unchanged from `@fresnica/ui-native`).
- **Open token questions**:
  1. `Toast` currently needs an inverted high-contrast surface pair (`surfaceStrong` / `onSurfaceStrong` in `fresnica-nsh`). Should `nativeThemeColors` add a canonical inverted surface role rather than relying on `contentPrimary` / `surface` or consumer overrides?
  2. `SwitchRow` thumb uses `#FFFFFF` for high contrast over both checked (`primary`) and unchecked (`border`) tracks in light and dark modes. Should a semantic `switchThumb` token be added if promoted?
  3. `Card` defaults to `separator` (or subtle border in the app) rather than `border` so stacked cards remain visually restrained; confirm whether the existing 1.28:1 / 1.46:1 review-only border gap applies only to interactive controls (`Field`, `Chip`, `SearchField`) and not decorative card dividers.

## Explicit non-goals

- **Host-only capabilities stay in app shells**: navigation (`NavStack`), `WebView`, biometrics, secure storage, QR/camera scanner, share sheet, URL schemes, and screen-capture protection (`FLAG_SECURE`) must never enter `fresnica-ui-nsh` or core UI packages.
- **Unverified NSH primitives are not proposed**: `Plot`, `Calendar`, `Tree`, `RichEditor`, `Carousel`, and `Menu` from `nsh/base` are intentionally excluded until at least two product features demonstrate real shared reuse.
- No changes are made to Web `fresnica-ui` runtime components or `design-system/tokens.json` in this PR.

## Discussion questions for maintainers

1. Which of the 6 proposed components (`Card`, `Chip`, `Dialog`, `SearchField`, `SwitchRow`, `Toast`) should graduate into the shared cross-platform contract alongside the 15 core primitives?
2. Should `Modal` officially support optional `detents` and `footer` slots across mobile adapters, or keep bottom-sheet detents platform-specific?
3. For inverted `Toast` surfaces and `SwitchRow` thumbs, should we add explicit semantic roles in `platform-token-source.json`?
