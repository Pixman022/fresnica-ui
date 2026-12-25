# NSH 适配层组件扩展提案（RFC）

状态：仅为待评审 RFC。合并本文档仅表示记录提案供讨论，不代表批准任何扩展、授权实现、变更现有 15 个核心原语基线，或重新开放已冻结的 Web/Native API 与 Token 数值。组件晋升必须通过独立的契约变更评审，附带证据及兼容性检查。

参考实现（固定版本）：

- 适配库：[`Fresnica/fresnica-ui-nsh`](https://github.com/Fresnica/fresnica-ui-nsh/tree/c987110)（`v1.3.0`，commit `c987110`）
- 消费方应用：[`Fresnica/fresnica-nsh`](https://github.com/Fresnica/fresnica-nsh/tree/d6369a5)（`0.20.0`，build `27`，commit `d6369a5`，NSH `0.10.1` + 纯 Rust）

## 背景

根据 `docs/design-system/platform-adapter-contract.md` 第 6 条规则，新增共享原语应在至少两个独立产品功能中证实真实、稳定的复用后再提升进入核心契约。`Fresnica/fresnica-nsh` 在严格 1:1 对齐 `@fresnica/ui-native` 的 15 个核心原语（`Button`、`Divider`、`Field`、`Header`、`IconButton`、`InlineMessage`、`ListRow`、`Modal`、`Progress`、`Screen`、`SegmentedControl`、`Skeleton`、`StateView`、`StatusBadge`、`Typography`）的同时，仍在其应用壳层维护了以下 6 类通用纯 UI 包装组件。

### 可复现统计口径与复用矩阵

以下计数均直接针对固定版本 `d6369a5` 扫描 `App.tsx` 与 `src/**/*.{ts,tsx}`，排除 `__tests__/`、`*.test.ts`、`*.test.tsx` 及包装组件自身定义，按 JSX 调用 `<WrapperName\b` 统计。`Toast` 的宿主消息触发点（`statusBanner.set(`）与单一壳层宿主节点分开报告。

| `d6369a5` 中的应用层包装组件 | JSX 调用点（排除测试与定义） | 覆盖的独立产品功能（共享候选须 ≥ 2 个） | 拟议候选 |
| --- | --- | --- | --- |
| `GroupedCard` | 16 个文件共 61 处（15 个页面/抽屉 60 处 + `components.tsx` `ReviewDetails` 1 处） | `Home`、`Activity`、`Send`、`Swap`、`Markets`、`Claimable`、`dApps`、`Settings` | `Card`（`variant: "default" \| "grouped"`） |
| `FresnicaCard` | 8 个文件共 24 处（7 个页面 23 处 + `components.tsx` `TransactionResult` 1 处） | `Onboarding`、`Receive`、`Send`、`Swap`、`Markets`、`Settings` | `Card`（`variant: "default" \| "grouped"`） |
| `SelectableChip` | 5 个文件共 32 处 | `Activity`、`dApps`、`Markets`、`Send`、`Swap` | `Chip`（`variant: "selectable"`） |
| `SelectPill` | 1 个文件共 2 处（`SettingsScreen.tsx`） | `Settings`（选择器触发器） | `Chip`（`variant: "select"`，动作触发器） |
| `AppSwitchRow` | `SettingsScreen.tsx` 内 4 个页面共 12 处 | `GeneralSettingsPage`（4）、`AdvancedSettingsPage`（1）、`SecuritySettingsPage`（3）、`PrivacySettingsPage`（4） | `SwitchRow` |
| `SearchBar` | 5 个文件共 5 处 | `Activity`、`dApps`、`Settings`、`Swap`、`AddAssetSheet` | `SearchField` |
| `StatusToast` | 1 个壳层宿主（`App.tsx`）；13 个文件共 62 处 `statusBanner.set(` 触发点 | 应用级瞬时反馈（`wallet.ts` 35、`DappScreen` 5、`HomeScreen` 5 等） | `Toast`（NSH 扩展） |
| `AppDialog` | 0 个消费方调用点（仅在 `src/ui/components.tsx` 导出包装） | 待真实业务接入验证 | `Dialog`（NSH 扩展） |

证据层级说明：源码/模式检查（`scripts/test-component-contracts.mjs`）、无头行为测试（`nsh test`）、Android 35 模拟器 E2E 与真机/辅助技术验收属于不同证据层级，不得混同。

## 跨平台原语映射

| 组件 | 层级 | Web `fresnica-ui` | `@fresnica/ui-native` | `fresnica-ui-nsh`（`c987110`） | NSH `nsh/base` 底层 |
| --- | --- | --- | --- | --- | --- |
| `Progress` | 核心（15） | `Progress` | `Progress` | `Progress` | `Progress`（新增可选 `indeterminate`） |
| `SegmentedControl` | 核心（15） | `Tabs`（相关） | `SegmentedControl` | `SegmentedControl` | `Tabs` + `Tab`（`selectedStyle` 与原生指示器） |
| `Modal` | 核心（15） | `Modal` / `Drawer` | `Modal` | `Modal` | `Sheet`（可选 NSH 专有 `detents`/`detent`、`footer`） |
| `Card` | 优先候选 | `Card` | — | `Card` | `View` 表面容器 |
| `Chip` | 优先候选 | `Tag`（相关；`select` 并不等价） | — | `Chip` | `Toggle`（`selectable`）/ `Button`（`select`） |
| `SwitchRow` | 优先候选 | `Switch`（相关） | — | `SwitchRow` | `Switch` |
| `SearchField` | 补齐规范后评估 | `Input`（相关） | — | `SearchField` | `Input` + 清除 `Button`（`focusWithinStyle`） |
| `Dialog` | NSH 扩展 | `Modal` | — | `Dialog` | `Dialog`（`role: "dialog" \| "alertdialog"`） |
| `Toast` | NSH 扩展 | `Notification`（相关） | — | `Toast` | `Toast`（原生侧滑关闭 + `role`） |

关于核心组件升级的说明：`fresnica-ui-nsh` 中的导出与模式检查不能证明其行为与 `@fresnica/ui-native` 完全等价。`SheetDetent`、`onDetentChange` 及 NSH 专属样式保持为平台特化能力；`footer` 插槽语义应另行评估，且不得改变现有 `Modal` 行为。`activeStyle` 与 `focusWithinStyle` 属于 NSH 适配实现细节。

## 拟议行为契约与 API 示例

共享契约规定行为、语义角色、状态及无障碍要求。下方 Props 仅为 NSH/React 风格 API 草案，不要求各平台具有完全相同的类型或命名。内容插槽采用各平台原生类型；尺寸和颜色优先使用经过审核的语义 Token。平台特化覆盖值与默认值必须有文档记录。钱包业务逻辑、数据获取、权限及持久化仍归宿主管理。

### `Card`

- `variant?: "default" | "grouped"`（默认 `"default"`；在 `c987110` 中，`"grouped"` 会忽略传入的 `padding`/`gap` 并启用 `overflow: "hidden"`，晋升前须明确该优先级规则）
- `padding?: number`、`gap?: number`、`borderRadius?: number`、`borderColor?: string`
- `children: ReactNode / JSX.Element`（平台原生插槽）

### `Chip`

- `label: string`
- `variant?: "selectable" | "select"`（默认 `"selectable"`）
- `selectable` 表达受控切换状态（`Toggle`）；`select` 作为动作/选择触发按钮（`Button`），不含切换状态，不等价于 Web `Tag`
- `selected?: boolean`、`disabled?: boolean`、`onPress: () => void`
- `trailing?: Element`（平台原生插槽；装饰内容不得引入嵌套交互控件）、`accessibilityLabel?: string`

### `SwitchRow`

- `title: string`、`description?: string`
- `checked: boolean`、`onChange: (checked: boolean) => void`
- `disabled?: boolean`、`last?: boolean`、`accessibilityLabel?: string`

### `SearchField`

- `value: string`、`placeholder: string`、`onChange: (value: string) => void`
- `disabled?: boolean`、`leading?: Element`、`clearIcon?: Element`（平台原生插槽）
- `clearAccessibilityLabel?: string`、`accessibilityLabel?: string`
- `c987110` 已知缺口：未传 `clearAccessibilityLabel` 时回退为 `locale().close`；晋升前须定义并验证本地化的“清除搜索”默认标签

### `Dialog`

- `visible: boolean`、`title: string`、`description?: string`
- `role?: "dialog" | "alertdialog"`（默认 `"dialog"`）
- `actions?: Element`、`children?: Element`（平台原生插槽）
- `onRequestClose: () => void`、`closeOnBackdropPress?: boolean`、`closeOnEscape?: boolean`
- `closeAccessibilityLabel?: string`、`closeIcon?: Element`
- `c987110` 已知约束：默认点击遮罩/Escape 可关闭且带关闭按钮；所有关闭路径必须只取消、不得确认，确认须依赖显式操作

### `Toast`

- `message: string`、`tone?: "default" | "positive" | "warning" | "negative"`
- `role?: "status" | "alert"`（默认 `"status"`）
- `onDismiss?: () => void`、`dismissAccessibilityLabel?: string`、`dismissIcon?: Element`
- 可选表面色覆盖（`surfaceColor`、`textColor`、`dismissIconColor`）属于 NSH 兼容机制，不是已晋升的跨平台颜色 API。

### 晋升前须定义的最低行为要求

- Card：默认不可交互；分组模式定义内边距/间距优先级、分割线归属及溢出行为。保留子控件焦点指示，支持换行和大字号。
- Chip：selectable 为受控切换状态；select 为动作触发器而非切换控件。规定激活/禁用语义、非仅颜色的选中提示、无障碍名称及触控/焦点区域；尾部装饰不得产生含义不明的嵌套交互控件。
- SwitchRow：受控开关状态；规定仅开关或整行触发并防止重复切换。暴露单一可访问开关、状态及描述。确认、持久化和敏感操作由宿主负责。
- SearchField：受控文本、明确清除行为及本地化“清除搜索”名称；验证默认标签、禁用/空值、焦点保持、键盘提交及输入法组合输入。搜索、防抖、数据获取和异步结果由宿主负责；结果状态在集成层验证。
- Dialog：区分普通提示与确认用途。所有关闭路径（关闭按钮、遮罩、Escape、系统返回）均只取消、不得执行确认；确认必须显式操作，具备安全初始焦点、焦点限制/恢复及可访问取消方式。role 本身不保证该策略。记录破坏性操作和处理中状态的行为。
- Toast：纯视觉控件提供 status/alert 播报及可选关闭请求；定义由宿主负责的时长、排队/替换、去重、辅助技术播报及后台/卸载行为。不可将瞬时提示作为关键结果的唯一记录。
- 现有核心升级：验证确定/不确定 Progress、受控 SegmentedControl 选择及焦点行为、Modal 关闭/底部插槽/滚动/安全区及向后兼容；NSH 特有选项独立记录。

## Token 与 WCAG AA 对比度说明

- 提交者报告既有 Native 审计结果为 0 个 required 失败、6 项 review-only 差异。该脚本不能证明六个拟议组件及全部交互状态合规；晋升前仍须针对组件补充对比度、焦点和触控区域测试。
- **待确认的 Token 问题（独立评审；本次不修改已冻结 Token）**：
  1. Web 已有 `surface-inverse` 与 `content-on-inverse` 语义角色。优先评估 Native 对既有角色的增量映射，而不是新建命名或依赖消费方覆盖颜色。验证各支持主题下 Toast 文本、关闭控件及各反馈类型。
  2. `SwitchRow` 当前硬编码白色滑块。依据固定版本色板计算，白色与浅色关闭态轨道（`#e3e3e5`）为 1.28:1，与深色开启态轨道（`#00ca8a`）为 2.14:1，不能声称所有状态高对比。评审区分状态的滑块/轨道角色和必要非文本对比度，晋升前验证实际渲染及无障碍状态。
  3. `border` 与表面色的比值（浅色 1.28:1、深色 1.46:1）并不等同于 `separator`（浅色 1.16:1、深色 1.22:1）。纯装饰卡片分隔线无需表达控件边界；具有必要交互信息的边界、选中/焦点指示及可见占位文本应单独审核（浅色 muted 占位文本与表面色为 3.13:1）。

## 组件验收矩阵（截至 `c987110` / `d6369a5`）

| 组件 | 源码/契约检查 | 无头行为测试（`nsh test`） | EN 与 zh-CN 文案 | 浅/深色对比度审计 | 长文本/换行 | 禁用/选中/聚焦态 | 键盘/IME/返回 | 辅助技术（TalkBack/VoiceOver） | 真机验收 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Card` | 通过（模式） | 通过（仅渲染） | 不适用 | 待验收（`separator` 审计） | 待验收 | 不适用（容器） | 不适用 | 待验收 | 待验收 |
| `Chip` | 通过（模式） | 通过（切换与按压） | 待验收（消费方） | 待验收（边框/选中态） | 待验收 | 待验收（非仅颜色与焦点） | 待验收 | 待验收 | 待验收 |
| `SwitchRow` | 通过（模式） | 通过（切换与禁用） | 待验收（消费方） | 待验收（滑块 1.28:1 / 2.14:1） | 待验收 | 待验收（焦点与整行点击规则） | 待验收 | 待验收 | 待验收 |
| `SearchField` | 通过（模式） | 通过（输入与清除） | 待验收（`清除搜索` 默认文案） | 待验收（`separator` 与占位符 3.13:1） | 待验收 | 待验收（焦点保持） | 待验收（IME/提交） | 待验收 | 待验收 |
| `Dialog` | 通过（模式） | 通过（开关按钮） | 待验收（取消标签） | 待验收（遮罩/边框） | 待验收 | 待验收（初始焦点/限制） | 待验收（Escape/返回） | 待验收 | 待验收 |
| `Toast` | 通过（模式） | 通过（渲染与关闭） | 待验收（关闭标签） | 待验收（反色角色与反馈态） | 待验收 | 待验收（宿主队列/去重） | 不适用 | 待验收（实时区域） | 待验收 |
| 核心：`Progress` | 通过（模式） | 通过（钳制与渲染） | 不适用 | 待验收（轨道/指示条） | 不适用 | 待验收（`indeterminate`） | 不适用 | 待验收 | 待验收 |
| 核心：`SegmentedControl` | 通过（模式） | 通过（切换标签） | 待验收（消费方） | 待验收（指示器/文字） | 待验收 | 待验收（焦点指示） | 待验收（方向键） | 待验收 | 待验收 |
| 核心：`Modal` | 通过（模式） | 通过（顶栏/底栏/关闭） | 通过（`Close`/`关闭`/`關閉`） | 待验收（遮罩/边框） | 待验收（滚动） | 待验收（焦点恢复） | 待验收（Escape/返回） | 待验收 | 待验收 |

## 拟议分阶段推进与准入门槛

- 保持已交付核心组件为 15 个。`Card`、`Chip`、`SwitchRow` 优先评估为共享候选；`SearchField` 补齐行为及无障碍定义后评估。`Dialog`、`Toast` 暂保留为 NSH 扩展，等待进一步证据。这是拟议评估顺序，而非 API 批准。
- 每个组件晋升须有至少两个独立产品功能中的可复现稳定复用、固定实现及消费方版本、与现有组件的比较、行为/状态契约、适配兼容性与迁移影响，以及所支持语言和主题的无障碍视觉与运行证据。文件数本身不足以证明准入。
- NSH 抽屉停靠档位、档位回调及样式保留为平台特化能力；底部内容插槽的通用行为另行评估，并验证已有 Modal 行为不变。
- 语义 Token 映射或别名须作为独立增量变更先在 Web 评审，再显式更新适配器源版本锁并重新生成输出。
- 维护双语证据与验收矩阵，区分源码/导出检查、无头行为测试、CI 以及真机/辅助技术验证；未验证事项必须标记待验收。

### RFC 合并门槛 vs. 组件晋升门槛

- **合并本 RFC PR 仅需**：准确的非规范性措辞、固定版本可复现证据、双语文档一致性及仓库 CI 全绿。
- **任何组件正式晋升须另提独立 PR**：定稿跨平台行为/API 契约、完成 Web/Native 兼容性检查、补充对比度与无障碍测试，并补齐上表所有适用项的真机及辅助技术验证证据。

## 明确非目标

- **宿主能力继续留在应用壳层**：路由（`NavStack`）、`WebView`、生物识别、安全存储、扫码相机、系统分享、URL Scheme 与防截屏（`FLAG_SECURE`）绝不进入 `fresnica-ui-nsh` 或核心 UI 库。
- **未验证的 NSH 高级组件暂不提案**：`nsh/base` 的 `Plot`、`Calendar`、`Tree`、`RichEditor`、`Carousel`、`Menu` 在至少两个业务特性证实稳定复用前不纳入提案。
- 本 PR 不改动 Web `fresnica-ui` 运行时组件、`@fresnica/ui-native` 源码及 `design-system/tokens.json`。
