# NSH 适配层组件扩展提案（RFC）

状态：提交设计系统评审（不改动已冻结的 Web 1.0.0 或 `@fresnica/ui-native` `1.1.0-rc.1` 公共面）。

参考实现：

- 适配库：[`Fresnica/fresnica-ui-nsh`](https://github.com/Fresnica/fresnica-ui-nsh)（`v1.3.0`）
- 消费方应用：[`Fresnica/fresnica-nsh`](https://github.com/Fresnica/fresnica-nsh)（`0.20.0`，build `27`，NSH `0.10.1` + 纯 Rust）

## 背景

根据 `docs/design-system/platform-adapter-contract.md` 第 6 条规则，新增共享原语应在出现真实、稳定的多处复用后再提升进入核心契约。`Fresnica/fresnica-nsh` 在严格 1:1 对齐 `@fresnica/ui-native` 的 15 个核心原语（`Button`、`Divider`、`Field`、`Header`、`IconButton`、`InlineMessage`、`ListRow`、`Modal`、`Progress`、`Screen`、`SegmentedControl`、`Skeleton`、`StateView`、`StatusBadge`、`Typography`）的同时，仍不得不在应用壳层里手写 6 类通用纯 UI 包装组件。

`Fresnica/fresnica-nsh` 中的实测复用统计：

| 应用层包装组件 | 复用次数 | 覆盖范围 | 提议原语 |
| --- | --- | --- | --- |
| `GroupedCard` + `FresnicaCard` | 61 + 24（共 85 次） | 16 + 8 个文件 | `Card`（`variant: "default" \| "grouped"`） |
| `SelectableChip` + `SelectPill` | 32 + 2（共 34 次） | 5 + 1 个文件 | `Chip`（`variant: "selectable" \| "select"`） |
| `AppSwitchRow` | 12 | 设置页（通用、安全、隐私、高级、开发者） | `SwitchRow` |
| `SearchBar` | 5 | 5 个页面/选择器 | `SearchField` |
| `StatusToast` | 1（全局壳层宿主） | 应用级瞬时状态提示条 | `Toast` |
| 居中确认框需求 | 关键操作二次确认 | 与底部抽屉 `Modal` 区分 | `Dialog` |

为了把纯 UI 彻底收敛回 UI 库、同时确保钱包业务逻辑与系统权限不污染组件库，`fresnica-ui-nsh v1.3.0` 将上述 6 个组件收编为基于 `nsh/base` 语义原语的 **拟议纯 UI 扩展层**，并在不破坏既有契约的前提下升级了 3 个核心组件的底层原语。

## 跨平台原语映射

| 组件 | 层级 | Web `fresnica-ui` | `@fresnica/ui-native` | `fresnica-ui-nsh`（`v1.3.0`） | NSH `nsh/base` 底层 |
| --- | --- | --- | --- | --- | --- |
| `Progress` | 核心（15） | `Progress` | `Progress` | `Progress` | `Progress`（新增可选 `indeterminate`） |
| `SegmentedControl` | 核心（15） | `Tabs`（相关） | `SegmentedControl` | `SegmentedControl` | `Tabs` + `Tab`（`selectedStyle` 与原生指示器） |
| `Modal` | 核心（15） | `Modal` / `Drawer` | `Modal` | `Modal` | `Sheet`（新增可选 `detents`、`detent`、`footer`） |
| `Card` | 拟议扩展 | `Card` | — | `Card` | `View` 表面容器 |
| `Chip` | 拟议扩展 | `Tag`（相关） | — | `Chip` | `Toggle`（`selectable`）/ `Button`（`select`） |
| `Dialog` | 拟议扩展 | `Modal` | — | `Dialog` | `Dialog`（`role: "dialog" \| "alertdialog"`） |
| `SearchField` | 拟议扩展 | `Input`（相关） | — | `SearchField` | `Input` + 清除 `Button`（`focusWithinStyle`） |
| `SwitchRow` | 拟议扩展 | `Switch`（相关） | — | `SwitchRow` | `Switch` |
| `Toast` | 拟议扩展 | `Notification`（相关） | — | `Toast` | `Toast`（原生侧滑关闭 + `role`） |

交互态说明：`fresnica-ui-nsh` 在交互控件上全面使用 NSH 原生零 JS 开销的 `activeStyle`（`primaryPressed` / `surfaceRaised`）与 `focusWithinStyle`，避免按压与聚焦态在 JS 线程重绘。

## 拟议的平台无关 Props 契约

所有 Props 均不包含平台专有类型或钱包业务概念：

### `Card`

- `variant?: "default" | "grouped"`（默认 `"default"`；`"grouped"` 去除内边距并启用 `overflow: "hidden"`，适合包裹 `ListRow` / `SwitchRow` 分组列表）
- `padding?: number`、`gap?: number`、`borderRadius?: number`、`borderColor?: string`
- `children: ReactNode / JSX.Element`

### `Chip`

- `label: string`
- `variant?: "selectable" | "select"`（默认 `"selectable"`）
- `selected?: boolean`、`disabled?: boolean`
- `onPress: () => void`
- `trailing?: Element`、`accessibilityLabel?: string`

### `Dialog`

- `visible: boolean`、`title: string`、`description?: string`
- `role?: "dialog" | "alertdialog"`（默认 `"dialog"`）
- `actions?: Element`、`children?: Element`
- `onRequestClose: () => void`、`closeOnBackdropPress?: boolean`、`closeOnEscape?: boolean`
- `closeAccessibilityLabel?: string`、`closeIcon?: Element`

### `SearchField`

- `value: string`、`placeholder: string`、`onChange: (value: string) => void`
- `disabled?: boolean`、`leading?: Element`、`clearIcon?: Element`
- `clearAccessibilityLabel?: string`、`accessibilityLabel?: string`

### `SwitchRow`

- `title: string`、`description?: string`
- `checked: boolean`、`onChange: (checked: boolean) => void`
- `disabled?: boolean`、`last?: boolean`、`accessibilityLabel?: string`

### `Toast`

- `message: string`、`tone?: "default" | "positive" | "warning" | "negative"`
- `role?: "status" | "alert"`（默认 `"status"`）
- `onDismiss?: () => void`、`dismissAccessibilityLabel?: string`、`dismissIcon?: Element`
- 可选表面色覆盖（`surfaceColor`、`textColor`、`dismissIconColor`），待共享反色 Token 正式定稿后可收敛

## Token 与 WCAG AA 对比度说明

- `fresnica-ui-nsh v1.3.0` 原样运行 `@fresnica/ui-native` 的对比度审计脚本，结果为 **0 个 required 失败**（6 项既知 review-only 差异与 `@fresnica/ui-native` 一致）。
- **待确认的 Token 问题**：
  1. `Toast` 目前需要高对比反色表面语义（`fresnica-nsh` 中为 `surfaceStrong` / `onSurfaceStrong`）。是否在 `nativeThemeColors` 中新增标准反色表面角色，替代各应用自行传入颜色覆盖？
  2. `SwitchRow` 滑块目前固定 `#FFFFFF`，在亮/暗模式的开启（`primary`）和关闭（`border`）轨道上保持高对比。若晋升为核心原语，是否新增 `switchThumb` 语义角色？
  3. `Card` 默认使用柔和分隔线而非强调边框。请确认 1.28:1 / 1.46:1 的 review-only 边框对比提示是否仅针对交互控件（`Field`、`Chip`、`SearchField`），不包含装饰性卡片分隔线。

## 明确非目标

- **宿主能力继续留在应用壳层**：路由（`NavStack`）、`WebView`、生物识别、安全存储、扫码相机、系统分享、URL Scheme 与防截屏（`FLAG_SECURE`）绝不进入 `fresnica-ui-nsh` 或核心 UI 库。
- **未验证的 NSH 高级组件暂不提案**：`nsh/base` 的 `Plot`、`Calendar`、`Tree`、`RichEditor`、`Carousel`、`Menu` 在至少两个业务特性证实稳定复用前不纳入提案。
- 本 PR 不改动 Web `fresnica-ui` 运行时组件及 `design-system/tokens.json`。

## 待维护者讨论的问题

1. 这 6 个拟议组件（`Card`、`Chip`、`Dialog`、`SearchField`、`SwitchRow`、`Toast`）中，哪些适合晋升为与 15 个核心原语并列的跨平台共享契约？
2. `Modal` 是否在移动端适配层正式纳入可选 `detents` 与 `footer` 插槽，还是将抽屉停靠档位保留为平台特化能力？
3. 针对 `Toast` 反色表面和 `SwitchRow` 滑块，是否应在 `platform-token-source.json` 中补充语义角色？
