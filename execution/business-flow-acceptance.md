# Fresnica：25条业务流验收映射（主控复核草案）

> 本文件是证据映射，不是“25条全部人工手测通过”的声明。

> 2026-12-25 口径说明：下方 107 项、300 个示例及 143 项自动检查为原始验收时的历史证据。PR #170 移除独立兑换历史 W42 后，当前目录为 106 项、302 个显式场景链接；当前统计见 [索引验证](flow-index-validation.json) 与 [索引自动检查](qa-flow-index-results.json)。不因此重写历史测试数或宣称人工签收。

**当前结论：25条原文业务流均已对应到实际UI入口及相关自动检查。四组自动报告合计 114 个记录通过；浏览器仅登记已明确通报的链路与页面状态。** 107条核验项与300条场景链接的宿主存在检查，不等于对这些条目逐项手测。

## 证据范围与计数

- 107个有效核验项已有入口，300个显式场景URL可达宿主；这些数字不代表107/300项已人工逐一浏览器验收。
- 自动报告使用DOM、受控样例状态和导航记录；没有证明真实密码学、OS认证、相机、RPC、链上签名或提交。
- 同一用例可以支持多条业务流，不能将下面的关联次数当独立测试数量。
- 浏览器观察来自主控直接通报或明确标识的协作者转述；未记录截图文件时不虚构截图路径。
- 所有尚待复核项都是证据缺口；除明确指出的行为外，不自动等同实现缺陷。

| 自动报告                                                         | 通过 / 总数 | 说明                                   |
| ---------------------------------------------------------------- | ----------: | -------------------------------------- |
| A · [qa-A-results.json](qa-A-results.json)                       |     26 / 26 | DOM / 受控样例状态；包含共享和宿主检查 |
| B · [wallet-dom-test-results.json](wallet-dom-test-results.json) |     23 / 23 | DOM / 受控样例状态；包含共享和宿主检查 |
| C · [verification-C.json](verification-C.json)                   |     37 / 37 | DOM / 受控样例状态；包含共享和宿主检查 |
| R · [verification-root.json](verification-root.json)             |     28 / 28 | DOM / 受控样例状态；包含共享和宿主检查 |

辅助检查单列：

- [A准备阶段失焦取消专项](qa-A-busy.json)：1 / 1。辅助证据单列，不计入25条业务流的浏览器通过数。本文件是一项准备阶段中断测试，含3个断言，不记成3项独立测试。
- [107项索引DOM](qa-flow-index-results.json)：5 / 5。辅助证据单列，不计入25条业务流的浏览器通过数。
- [响应式验收台DOM属性与路由](qa-responsive-review-results.json)：4 / 4。辅助证据单列，不计入25条业务流的浏览器通过数。
- [二维码独立解码](verification-qr.json)：3 / 3。辅助证据单列，不计入25条业务流的浏览器通过数。
- [旧内容保护与打包边界](verification-deployment.json)：20 / 20。辅助证据单列，不计入25条业务流的浏览器通过数。

**七套独立检查合计：** 143 / 143；包含A、B、C、root、索引、响应式台及打包边界。独立QR解码3项、A准备阶段失焦中断1项另列，不混入同一流程的重复关联。

**全量宿主加载：** [cross-module-validation.json](cross-module-validation.json)记录107项/300个示例对应的342个去重URL。运行错误、缺失资源和重复DOM ID均为0；这是自动加载证据，不是逐状态点击完成。

**响应式抽样：** [visual-qa-record.json](visual-qa-record.json)记录9个视觉状态，其中8个有实际几何读数；覆盖320、360、390、393、430、768、1280共7个宽度。360英文深色备份仅作视觉观察；该宽度的无溢出读数来自中文深色dApp取消页。同文件同步登记10条BR浏览器业务观察；BR09领取、BR10挂单成功链及BR10滚动读数单列，不充作新增响应式视口样本。

## 已通报的浏览器观察

### BR01 · 主控直接通报：first-use network→AS01四选项→创建→12词→随机5/6/8验证→Home

- 来源级别：parent_agent_message；状态：observed。
- 页面/主题：主链通报未注明。
- 实际观察：首次网络确认后显示4种方式；创建只有名称、口令、确认；固定12词后验证第5/6/8位；成功直接Home，没有旧版后置地址/安全/名称/恭喜链。
- 边界：仅这条成功主链；不包含全部导入、弱口令或错误分支。

### BR02 · 主控直接通报：Receive→Request→Scan→结果→关闭恢复草稿

- 来源级别：parent_agent_message；状态：observed。
- 页面/主题：此链通报未注明。
- 实际观察：收款进入请求，扫描后查看结果，关闭返回时金额、Memo和附言均保留。
- 边界：未由该记录证明所有复制/分享权限和解析错误分支。

### BR03 · root 前序浏览器直接观察；本轮由主控确认记录

- 来源级别：parent_agent_message；状态：observed_by_root。
- 页面/主题：中文/深色。
- 实际观察：中文深色：Actions → Swap来源资产选择 → XLM → 100 → 报价30 USDC → 交易审阅 → 滑动 → 独立App Passphrase（空确认禁用）→ 取消返回审阅 → 重新授权 → 受控口令 → 已提交与历史。
- 边界：主控在前序浏览器会话直接观察，未另存截图文件；不代表其他报价、路径或异常状态均已手测。

### BR04 · 主控直接通报：响应式台AS06 320亮色、360深色

- 来源级别：parent_agent_message；状态：observed。
- 页面/主题：EN/light 320；EN/dark 360。
- 实际观察：320实际iframe与document均320，横向溢出0；12词不拆行，Verify backup可进入随机词位。360深色备份卡/字号视觉正常。
- 边界：360未单独读取最终尺寸，不标无溢出；没有借这两张状态宣称所有A页面通过。

### BR05 · 主控直接通报：W32 中文亮色390外壳及仅手机

- 来源级别：parent_agent_message；状态：observed。
- 页面/主题：zh/light 390。
- 实际观察：实际iframe/document均390，无横向溢出；点击既有全屏按钮切到仅手机仍为390且无溢出；长公钥正常换行。
- 边界：限定W32与已描述状态，不替代所有请求条件的手测。

### BR06 · 主控直接通报：Send 393→联系人→busy→12.5XLM复核

- 来源级别：parent_agent_message；状态：observed_partial_flow。
- 页面/主题：zh/light 393。
- 实际观察：实际iframe/document均393，无横向溢出；仅手机资产Sheet完整发行方56字两行，余额/取消可见。选择Exchange联系人自动填公开地址及Memo ID 20261130；准备busy全部输入禁用；已见12.5 XLM付款复核、源/目标/费用/到期信息。
- 边界：此条仅覆盖到复核；后续授权与submitted见BR07。两条均未通报Done返回。

### BR07 · 主控直接通报：付款复核→滑动授权→App Passphrase→付款已提交

- 来源级别：parent_agent_message；状态：observed_partial_flow。
- 页面/主题：接续zh/light 393发送链；本次未另报尺寸。
- 实际观察：W28后滑动授权，进入独立App Passphrase；空输入时确认禁用。输入受控样例口令后，W30显示付款已提交、hash、ledger，Exchange已保存联系人完整可见。
- 边界：受控UI样例，不是链上提交；未单独通报Done→Home及uncertain/rejected。

### BR08 · 主控直接通报：Orbit连接→仅此一次→交易审阅→Reject→请求已取消

- 来源级别：parent_agent_message；状态：observed_partial_flow。
- 页面/主题：zh/dark；430审阅，360/768/1280取消后状态。
- 实际观察：DS09预设先要求Orbit网站连接，选择仅此一次后进入交易审阅，看到origin、network、source、sequence、fee、memo、time、hash和Payment 2.5 XLM；Reject后回到请求已取消。430审阅长公钥正常换行；取消后360、768、1280均无横向溢出，768/1280恢复原gallery侧栏。
- 边界：只观察连接、审阅与拒绝；不证明DS12签名授权或签名完成。360几何属于dApp取消页，不属于英文深色备份页。

### BR09 · 主控直接通报：Claim USDC25详情→More全字段→准备→页内授权→confirmed→Done回列表

- 来源级别：parent_agent_message；状态：observed_success_flow。
- 页面/主题：主控通报含中文锁定文案；主题与视口宽度未单独注明。
- 实际观察：查看USDC 25领取详情并展开More全部技术字段，准备后进入领取Review；在审阅页输入公开受控假口令，滑动确认后看到confirmed、hash与ledger。Done返回领取列表，已领取的USDC项移除。另实际看到锁定XLM的“3天后解锁”文案，已替换占位符。
- 边界：这是受控UI成功领取主链，不是链上领取；风险标记/恢复、全部时间条件、拒绝、不确定与后续核查分支未因此视为人工全测。

### BR10 · 主控直接通报：SDEX100 XLM@0.15→新审阅归顶→页内授权→确认→Close→列表新增31742055

- 来源级别：parent_agent_message；状态：observed_success_flow。
- 页面/主题：本次主控通报未单独注明语言、主题与视口宽度。
- 实际观察：从已滚动168的挂单表单准备100 XLM、价格0.15的新订单。进入审阅后实测.wallet-sheet-body的scrollTop=0、clientHeight=492、scrollHeight=1078，审阅说明、网络与来源账户从首屏可见。输入公开受控假口令并确认后，Close回订单列表，出现新订单31742055。
- 边界：仅覆盖这条新建订单成功链及审阅归顶复验；不是真实链上挂单，不替代修改、取消、未决核查或Claim/Pool全部布局的人工复核。滚动读数不充作新增响应式视口样本。

## 25条业务流总览

| 流程                       | 核验范围                                                         | 当前证据结论                                                         |
| -------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| F01 应用启动与导航分流     | RT01, RT02, AS01, AS08, AS09, DS22, W35                          | 浏览器已观察部分步骤；DOM证据通过                                    |
| F02 启动与首用分流         | RT01, RT02, AS01, AS08, AS09, DS22                               | 浏览器已观察部分步骤；DOM证据通过                                    |
| F03 首次创建钱包           | AS01, AS02, AS06, AS07                                           | 成功主链已观察；DOM关键分支通过，非全状态手测                        |
| F04 首次导入               | AS03, AS04                                                       | DOM证据通过；浏览器待复核                                            |
| F05 已有钱包创建与导入     | AS10, AS15, AS16, AS17, AS18, AS19, AS20, AS21, AS07, AS08       | DOM证据通过；浏览器待复核                                            |
| F06 备份中断后的恢复       | AS06, AS07, AS08, AS17                                           | 浏览器已观察部分步骤；DOM证据通过                                    |
| F07 本地账户管理           | AS10, AS11, AS12, AS13, AS14                                     | DOM证据通过；浏览器待复核                                            |
| F08 恢复材料与口令更改     | AS09, AS22, AS23, AS24, AS25                                     | DOM证据通过；浏览器待复核                                            |
| F09 从首页查看和管理资产   | W01, W02, W03, W04, W05, W06, W07, W08, W09, W10, W11, W12, AS12 | DOM证据通过；浏览器待复核                                            |
| F10 发送或支付外部请求     | W24, W25, W26, W27, W28, W29, W30, W33, W34, W35, AS12           | 联系人至submitted已观察；Done与其他结果未手测完                      |
| F11 收款和创建收款请求     | W31, W32                                                         | 浏览器已观察部分步骤；DOM证据通过                                    |
| F12 兑换                   | W36, W37, W38, W39, W40, W41, W43, W45, DS01                     | 浏览器已观察部分步骤；DOM证据通过                                    |
| F13 领取资产               | W03, W13, W14, W15, W16                                          | USDC25领取至Done回列表已观察；风险与其他结果未手测完                 |
| F14 SDEX 订单              | W17, W18, W21, W22                                               | 新建订单至列表新增已观察，审阅归顶已复验；修改/取消/未决待浏览器复核 |
| F15 退出流动性池           | W03, W19, W20, W21, W22                                          | DOM证据通过；浏览器待复核                                            |
| F16 历史与联系人           | W43, W44, W45, W46, W47, W48, W49, W50                           | DOM证据通过；浏览器待复核                                            |
| F17 合约资产只读跟踪       | W23                                                              | DOM证据通过；浏览器待复核                                            |
| F18 目录与手动网站打开     | DS01, DS02, DS03, DS04, DS05, DS06, DS07, DS08                   | 浏览器已观察部分步骤；DOM证据通过                                    |
| F19 交易与消息签名         | DS08, DS09, DS10, DS12                                           | 交易审阅与拒绝已观察；签名完成仍待浏览器复核                         |
| F20 合约授权与代币跟踪     | DS11, DS12, DS13, W23                                            | DOM证据通过；浏览器待复核                                            |
| F21 访问记录和连接权限管理 | DS03, DS15                                                       | DOM证据通过；浏览器待复核                                            |
| F22 偏好和 FEX 导航        | DS01, DS04, DS16, DS17, DS18, DS19                               | DOM证据通过；浏览器待复核                                            |
| F23 网络管理               | DS20, DS21, DS22, DS23, DS24                                     | 浏览器已观察部分步骤；DOM证据通过                                    |
| F24 隐私偏好               | DS25, DS26                                                       | DOM证据通过；浏览器待复核                                            |
| F25 条款与支持             | DS28, DS29                                                       | DOM证据通过；浏览器待复核                                            |

## 逐流程记录

### F01 应用启动与导航分流

**入口：** `mobile-demo-1-1.html?scenario=first-use&start=1`。核验范围：RT01, RT02, AS01, AS08, AS09, DS22, W35。

**文档关键步骤：**

1. 初始化服务与读取本地状态。
2. 若应用已锁定，完成会话解锁；若在后台则隐藏内容。
3. 待备份状态进入继续备份；其他状态若首次网络未确认，先选网络。
4. 无账户进入首次引导；已有账户按当前网络进入主界面。
5. 就绪状态收到付款链接时进入链接审阅，继续后使用发送流程。

**原生条件：** 根流程和条件弹层不能仅按 productRoutes.ts 的概念枚举统计。 本轮使用实际 JSX 与 Navigator 注册和回调判断可达性。

**返回/取消目标：** 启动错误无凭空添加的重试按钮；后台隐藏产品；锁屏不提供越过认证的返回。

**完成目标：** 根状态满足条件后转至待备份、首次网络、首次方式、主界面或付款链接审阅。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A17 · `RT01 lock/pending/network/first-use precedence and startup error has no retry`（[qa-A-results.json](qa-A-results.json)）。
- A18 · `RT02 empty-network sample preserves existing accounts and selects Settings first`（[qa-A-results.json](qa-A-results.json)）。
- A13 · `AS09 unlock and failure state are actionable`（[qa-A-results.json](qa-A-results.json)）。
- R17 · `First-use and empty-network fixture partitions do not erase ordinary accounts`（[verification-root.json](verification-root.json)）。
- R23 · `All external-link blocked states do not offer Continue`（[verification-root.json](verification-root.json)）。

**浏览器证据：** BR01。

**尚待复核：**

- 待在同一次浏览器会话补“就绪时外部请求→审阅→Send”完整往返；自动报告不证明真实 OS Deep Link。

### F02 启动与首用分流

**入口：** `mobile-demo-1-1.html?scenario=startup-loading`。核验范围：RT01, RT02, AS01, AS08, AS09, DS22。

**文档关键步骤：**

1. 加载运行服务；失败显示启动错误。
2. 若未完成初始网络确认且不是 pending backup，先进入 NetworkSettingsScreen。
3. 无账户进入首次引导；有一个 pending 助记词 signer 则直接进入待备份恢复；已就绪进入 MainTabs。
4. SessionGate 在锁定且前台时以真实解锁屏覆盖产品。

**原生条件：** pending backup 不能被普通网络初次确认流程抢占。 多个 pending signer 或关联账户异常是错误，不应当作正常成功进入。

**返回/取消目标：** pending 优先于首次网络；初次网络页没有普通返回。

**完成目标：** 完成必要步骤后进入 MainTabs；不会把 pending 当普通就绪。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A17 · `RT01 lock/pending/network/first-use precedence and startup error has no retry`（[qa-A-results.json](qa-A-results.json)）。
- A18 · `RT02 empty-network sample preserves existing accounts and selects Settings first`（[qa-A-results.json](qa-A-results.json)）。
- A13 · `AS09 unlock and failure state are actionable`（[qa-A-results.json](qa-A-results.json)）。
- C33 · `DS22 retained Testnet exposes only built-in node without developer mode`（[verification-C.json](verification-C.json)）。
- R17 · `First-use and empty-network fixture partitions do not erase ordinary accounts`（[verification-root.json](verification-root.json)）。

**浏览器证据：** BR01。

**尚待复核：**

- 多 pending signer 或异常账户关联的错误条件未有独立记录/断言，不能据启动通用错误页宣称该异常通过。
- 后台隐藏和自动锁定的实际浏览器前后台时序尚未有手测记录。

### F03 首次创建钱包

**入口：** `mobile-demo-1-1.html?scenario=first-use&start=1`。核验范围：AS01, AS02, AS06, AS07。

**文档关键步骤：**

1. 选择 Create new wallet。
2. 同页输入账户名称、应用口令与确认；必要时接受短口令风险。
3. 创建加密账户并显示助记词。
4. 点击验证备份并填写随机 3 个词位。
5. 全部正确则标记 confirmed 并刷新至主流程。

**原生条件：** 默认 english、128 位强度、空附加口令、索引 0；页面没有长度选项。 名称当前并非必填；没有后置命名/安全等级/完整地址成功页。

**返回/取消目标：** 创建表单返回方式选择清敏感输入；备份父屏无返回/取消；验证可显示完整短语并清答案。

**完成目标：** 三词正确后样例 backupStatus=confirmed，直接回 Home；新创建账户未激活且余额为0。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A01 · `AS01 first method screen: four direct choices, no HD/cancel`（[qa-A-results.json](qa-A-results.json)）。
- A02 · `AS02/06/07: optional name, passphrase policy, 12 words, random three positions, mismatch and completion`（[qa-A-results.json](qa-A-results.json)）。
- A26 · `AS07 Show phrase clears verification answers; network changes retire sensitive drafts`（[qa-A-results.json](qa-A-results.json)）。
- B22 · `New inactive account has zero native-only fixture and transaction gates`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。

**浏览器证据：** BR01, BR04。

**尚待复核：**

- 320英文亮色备份已实测无横向溢出；360英文深色备份仅作视觉观察，未读取该状态最终尺寸。360另有中文深色dApp取消页的几何记录，不能挪作备份页证明。
- 较短口令接受风险、错误三词及返回清空已由DOM覆盖，未另作浏览器全分支复测。

### F04 首次导入

**入口：** `mobile-demo-1-1.html?scenario=first-use&start=1`。核验范围：AS03, AS04。

**文档关键步骤：**

1. 选择助记词或 S 私钥导入。
2. 填账户名称、导入材料、应用口令与确认。
3. 校验并保存，backupState=not-required。
4. 刷新至主流程。

**原生条件：** 助记词首用导入固定空附加口令和索引 0。 不会要求导入者重新完成生成助记词的备份验证。

**返回/取消目标：** 表单返回方式选择；无效材料留在表单。

**完成目标：** 样例导入标记为 imported（对应不需新备份的界面分支），直接回主流程。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A04 · `AS03 first import omits advanced fields and completes without new backup`（[qa-A-results.json](qa-A-results.json)）。
- A05 · `AS04 and AS05 first private/public imports return directly to Home`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 两种首次导入的浏览器完整点击链尚未记录；现有证据为受控DOM。

### F05 已有钱包创建与导入

**入口：** `mobile-settings-detail.html?view=add-account&context=add`。核验范围：AS10, AS15, AS16, AS17, AS18, AS19, AS20, AS21, AS07, AS08。

**文档关键步骤：**

1. 从 Home 账户选择或 Settings 账户列表打开 Add account。
2. 选择新建/助记词导入/私钥导入/HD 派生/只读。
3. 软件账户验证当前应用口令；没有软件 signer 时创建新的保护口令。
4. 新建必须备份验证；导入与 HD 派生成功直接完成。
5. 受保护新账户完成后持久化当前/默认选择并返回原入口。

**原生条件：** 只读成功分支只刷新列表，不自动调用默认账户选择。 HD 来源仅限符合当前网络、未隐藏、备份合格和加密材料要求的助记词 signer。

**返回/取消目标：** 返回正确来源；创建后的备份父屏不新增取消；导入错误留原表单。

**完成目标：** 新建确认备份，导入/HD 直接完成；只读添加不主动切当前账户。新建/派生账户为未激活零余额样例。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A06 · `AS15/16/18/20: five methods, existing protection and HD derivation`（[qa-A-results.json](qa-A-results.json)）。
- A19 · `AS17 additional backup returns to Accounts; selection failure stays protected and pending`（[qa-A-results.json](qa-A-results.json)）。
- A20 · `AS18/19/21 invalid indexes and import errors stay in form; watch-only does not change active account`（[qa-A-results.json](qa-A-results.json)）。
- A07 · `AS10 picker returns current-network selection and Memo-free account`（[qa-A-results.json](qa-A-results.json)）。
- B22 · `New inactive account has zero native-only fixture and transaction gates`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 已有钱包的五种方式、两种保护条件及不同来源返回尚未逐一浏览器跑完。

### F06 备份中断后的恢复

**入口：** `mobile-settings-detail.html?view=account-backup-pending`。核验范围：AS06, AS07, AS08, AS17。

**文档关键步骤：**

1. 后台/失焦清除可见助记词及输入。
2. 若已保存 pending signer，则进入 Finish recovery phrase backup。
3. 重新输入 App Passphrase 解密原有助记词。
4. 展示并验证随机 3 个词位，完成后进入主流程。

**原生条件：** 恢复原有材料，不是重新生成账户。 完成回调失败会回滚 backupState，避免误标完成。

**返回/取消目标：** 失焦/后台清词与答案；再次显示需新口令；不能重新生成材料跳过 pending。

**完成目标：** 同一短语确认成功清 pending；默认选择/完成失败保留 pending。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A03 · `AS06/08 interruption removes words and requires fresh passphrase`（[qa-A-results.json](qa-A-results.json)）。
- A19 · `AS17 additional backup returns to Accounts; selection failure stays protected and pending`（[qa-A-results.json](qa-A-results.json)）。
- A26 · `AS07 Show phrase clears verification answers; network changes retire sensitive drafts`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** BR04。

**尚待复核：**

- 真实切出/切回浏览器及默认选择失败的可见恢复分支尚未手测。

### F07 本地账户管理

**入口：** `mobile-settings-detail.html?view=accounts`。核验范围：AS10, AS11, AS12, AS13, AS14。

**文档关键步骤：**

1. 账户列表可复制地址、调整顺序、添加或打开详情。
2. 详情可重命名、隐藏/恢复、删除本地账户。
3. 隐藏保留最低可见账户；删除需二次确认并检查待决工作及可见账户约束。

**原生条件：** 账户列表的本地管理与链上发交易不同。 详情页未隐藏账户才展示发送与管理资产入口。

**返回/取消目标：** 重命名取消保留旧名；删除 Keep 返回详情；失败保留记录及必要草稿。

**完成目标：** 排序/标签/可见性写入本版本样例；最后本地账户删除后进入首用，有其他全隐藏账户时阻止删除。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A07 · `AS10 picker returns current-network selection and Memo-free account`（[qa-A-results.json](qa-A-results.json)）。
- A08 · `AS11/13 sort persists and rename accepts an empty label`（[qa-A-results.json](qa-A-results.json)）。
- A09 · `AS12/14 last visible cannot hide, last local record can delete`（[qa-A-results.json](qa-A-results.json)）。
- A21 · `AS13/14 rename and pending-transaction errors preserve existing local records`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 浏览器未逐一记录排序、空名称、隐藏/恢复与删除确认；实际剪贴板成功/拒绝也未单列。

### F08 恢复材料与口令更改

**入口：** `mobile-settings-detail.html?view=security`。核验范围：AS09, AS22, AS23, AS24, AS25。

**文档关键步骤：**

1. 从安全设置或账户详情打开恢复材料。
2. 输入新鲜应用口令查看材料；按需复制或隐藏。
3. 更改口令另开页面，输入旧、新、确认并满足策略。
4. 成功重新保护所有网络本地软件 signer 并锁定 App。

**原生条件：** 生物识别不替代恢复材料、签名或更改口令的认证。 待备份、未决交易和保护材料缺失会阻止重新保护。

**返回/取消目标：** 隐藏/离开/到期清恢复材料；更改口令失败不完成，返回 Security。

**完成目标：** 更改成功走锁屏，解锁后回 Settings；生物识别不替代敏感操作的新鲜口令。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- A10 · `AS22/23 security defaults, Android developer warning, save gate and persistence`（[qa-A-results.json](qa-A-results.json)）。
- A11 · `AS24 recovery reveal, copy and 60-second hiding`（[qa-A-results.json](qa-A-results.json)）。
- A12 · `AS25 change passphrase clears fields and routes to locked Settings`（[qa-A-results.json](qa-A-results.json)）。
- A22 · `AS22/24 platform restrictions, protected-save error and multiple-signer clearing`（[qa-A-results.json](qa-A-results.json)）。
- A13 · `AS09 unlock and failure state are actionable`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 浏览器权限下剪贴板30秒清除、60秒隐藏和更改口令→锁定→解锁完整链未单列手测。

### F09 从首页查看和管理资产

**入口：** `mobile-demo-1-1.html`。核验范围：W01, W02, W03, W04, W05, W06, W07, W08, W09, W10, W11, W12, AS12。

**文档关键步骤：**

1. Home 资产分类选择
2. XLM 或发行资产详情
3. 发行资产 Send 进入转账；Remove 进入授信线审查
4. Home Add asset 打开目录或手动选择
5. 添加资产进入审查并输入口令
6. 提交结果后 Done 回 Home

**原生条件：** 只读账户可查看，但交易操作需当前可签名账户及新鲜余额。 完整管理页另有 Settings 账户详情入口；限额修改在完整管理页内。

**返回/取消目标：** 目录/手动选择取消返回调用方；审阅返回相应配置；过期上下文使旧审阅失效。

**完成目标：** 受控结果后 Done 回 Home；完整管理入口来自账户详情，限额修改留在完整管理宿主。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B05 · `Trustline add review requires inline phrase and persists only local asset`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B06 · `Trustline limit floor and nonzero removal gates`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B07 · `Home native reserve, contract validation, asset issuer warning`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B16 · `Add asset explicit selection then action, native sources and manual URL state`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B18 · `Asset missing reserve metadata and inactive states never fabricate zero`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B20 · `Home fiat toggle is mainnet-only, reserve preference independent`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- R06 · `Host dependency order and initial rendering: mobile-manage-assets.html`（[verification-root.json](verification-root.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 资产目录→添加→审阅→授权→结果、修改限额和移除授信线尚未逐一浏览器跑完。

### F10 发送或支付外部请求

**入口：** `mobile-send.html`。核验范围：W24, W25, W26, W27, W28, W29, W30, W33, W34, W35, AS12。

**文档关键步骤：**

1. Home/账户/资产发起 Send，或扫描/Deep Link 解析后 Continue to Send
2. 加载余额并校验上下文
3. 选择资产和金额
4. 输入/选择/扫描收款人并填写 Memo
5. 复核付款摘要
6. 滑动打开 App Passphrase 提示
7. 输入口令确认签名并提交
8. 显示结果，Done 回 Home

**原生条件：** 请求携带的值只是预填，必须经过 Send 审阅和独立授权。 不能把 submitted、uncertain、rejected 合并成单一“成功”。

**返回/取消目标：** 授权取消回复核并清口令；上下文失效不能沿旧复核提交。

**完成目标：** submitted/uncertain/rejected 为不同受控结果；Done 回 Home。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B02 · `Amount maximum and StrKey CRC validation`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B03 · `Send amount validation, contact Memo reset, independent auth cancel and submitted result`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B04 · `Send read-only gate and account context invalidation`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- A16 · `W26 shared picker carries Memo and is invalidated by a context change`（[qa-A-results.json](qa-A-results.json)）。
- R18 · `Request public address and memo round trips, exact amount bounds`（[verification-root.json](verification-root.json)）。
- R19 · `Request rejects malformed, sensitive, unsupported and wrong-network inputs`（[verification-root.json](verification-root.json)）。
- R23 · `All external-link blocked states do not offer Continue`（[verification-root.json](verification-root.json)）。

**浏览器证据：** BR06, BR07。

**尚待复核：**

- 联系人→12.5 XLM复核→滑动授权→独立口令→submitted已观察；Done返回Home尚无单独通报。
- uncertain/rejected与外部请求预填后完整发送链仍需浏览器复核。

### F11 收款和创建收款请求

**入口：** `mobile-receive.html`。核验范围：W31, W32。

**文档关键步骤：**

1. Home Receive
2. 复制完整地址或使用公开地址二维码
3. Create request link
4. 设置资产、固定/不限金额、Memo 与附言
5. 复制/分享生成 URI 或展示请求二维码

**原生条件：** 该流程不签名或发送资产。 只读 Classic 账户可按网络与地址条件进入；合约地址不套用 Classic 请求。

**返回/取消目标：** 扫码关闭恢复原请求草稿；结果关闭仍保留金额、Memo与附言。

**完成目标：** 生成可复制/可分享的公开 URI 或二维码；不签名、不发送资产。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- R18 · `Request public address and memo round trips, exact amount bounds`（[verification-root.json](verification-root.json)）。
- R20 · `Request QR encodes public value and over-capacity output retains usable URI`（[verification-root.json](verification-root.json)）。
- R21 · `Request draft survives scan close; same-context copy and share work`（[verification-root.json](verification-root.json)）。
- R25 · `Actions closes on context change and Receive preserves watch-only eligibility`（[verification-root.json](verification-root.json)）。

**浏览器证据：** BR02, BR05。

**尚待复核：**

- 收款/请求/扫码返回已观察；复制、系统分享可用性以及各URI错误态未全部手测。

### F12 兑换

**入口：** `mobile-swap.html`。核验范围：W36, W37, W38, W39, W40, W41, W43, W45, DS01。

**文档关键步骤：**

1. Home Swap 或 Actions Swap 来源选择
2. 选择支付/获得资产并输入金额
3. 获取报价
4. 可选滑点和路径设置
5. 准备精确交易审查
6. 滑动打开 App Passphrase 提示
7. 输入口令确认提交
8. 查看结果；到活动列表查兑换记录，必要时在操作详情核查原记录

**原生条件：** 编辑支付额为 strict_send；编辑获得额为 strict_receive。 报价过期、未决记录、账户/网络变化阻止旧交易继续。

**返回/取消目标：** 报价或上下文变化使旧复核/口令无效；授权返回复核。

**完成目标：** 不同结果及待决核查保持原哈希；活动详情核查原记录，不重复记账。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B08 · `Swap quote invalidation, explicit review, independent auth, result and Explorer`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B23 · `Actions source loading and route intermediate never repeat endpoints`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- R24 · `Actions conditional Activity, no extra Send/Receive, catalog empty hidden`（[verification-root.json](verification-root.json)）。

**浏览器证据：** BR03。

**尚待复核：**

- strict_receive、报价过期与未决核查未有单独浏览器记录。

### F13 领取资产

**入口：** `mobile-demo-1-1.html?category=claimable`。核验范围：W03, W13, W14, W15, W16。

**文档关键步骤：**

1. Home Claimable 分类
2. 按风险和时间状态浏览
3. 详情及技术字段
4. Claim 重新准备审查
5. 页内输入 App Passphrase 并滑动领取
6. 查看结果/必要时核查
7. Done 返回列表刷新

**原生条件：** SPAM、锁定、未知、陈旧或只读状态不能直接领取。 将可疑记录标为垃圾只是本地展示管理。

**返回/取消目标：** 审阅 Back 回领取列表；准备阶段取消时不允许晚到回调再弹审阅。

**完成目标：** 页内授权后显示结果/核查；Done 回列表刷新且样例只修改一次。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B11 · `Claimable grouping, detail technical fields, full review, Back returns list`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B12 · `Claimable inline authorization and uncertain reconciliation mutate once`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B21 · `Orders and Claimable cancel pending preparation without late review`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。

**浏览器证据：** BR09。

**尚待复核：**

- 风险标记/恢复和时间禁领交互尚未逐项手测；已观察锁定XLM实际“3天后解锁”文案，不代表全部时间条件组合已验证。
- 领取拒绝、不确定及后续核查/失败等结果分支尚需浏览器复查。

### F14 SDEX 订单

**入口：** `mobile-markets.html`。核验范围：W17, W18, W21, W22。

**文档关键步骤：**

1. Home Orders
2. Create 或选择既有订单
3. 填写数量价格/选择取消挂单
4. 准备交易审查
5. 页内输入口令并滑动确认
6. 结果或未决核查
7. Close 返回订单列表

**原生条件：** 取消订单也需交易授权。 当前 UI 的买卖配置并不自动等于即时成交。

**返回/取消目标：** 创建/编辑/取消配置有对应返回；准备阶段取消不弹迟到审阅。

**完成目标：** 必须经过确切审阅与页内授权；结果 Close 回订单列表。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B13 · `SDEX create picker stack, exact review, inline auth and result`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B14 · `SDEX cancellation goes through exact review before removal`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B21 · `Orders and Claimable cancel pending preparation without late review`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。

**浏览器证据：** BR10。

**尚待复核：**

- 新建订单成功主链及审阅滚动归顶已浏览器观察；修改、取消订单与未决核查仍需浏览器完整往返。

### F15 退出流动性池

**入口：** `mobile-demo-1-1.html?category=pools`。核验范围：W03, W19, W20, W21, W22。

**文档关键步骤：**

1. Home Pools 分类
2. 选择池持仓
3. 全部或部分退出份额、滑点、可选关闭份额授信线
4. 准备交易审查
5. 页内口令及滑动确认
6. 结果/未决核查
7. Close 返回池持仓

**原生条件：** 当前界面无对应的新建池/存入池表单。 部分退出不允许同时关闭份额授信线。

**返回/取消目标：** 配置/审阅可返回池持仓；部分退出不得同时关闭份额授信线。

**完成目标：** 结果/未决核查后 Close 回池持仓；没有额外新建池或存入池表单。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B15 · `Pool partial disables cleanup, invalid slippage blocked, exact minimum review`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 自动证据明确覆盖部分退出/滑点/精确最小值审阅；池授权到结果及Close仍需浏览器链路。

### F16 历史与联系人

**入口：** `mobile-activity.html`。核验范围：W43, W44, W45, W46, W47, W48, W49, W50。

**文档关键步骤：**

1. Activity 搜索或筛选
2. 操作详情
3. 参与方菜单
4. 复制/分享或保存联系人
5. 返回详情或 Settings Address book 管理

**原生条件：** 搜索与应用筛选会互相清空部分条件，搜索保留 hideDust。 操作详情使用真实可解析数据；缺失金额/合约事件须保留其限制提示。

**返回/取消目标：** 筛选取消丢弃草稿；联系人编辑取消不覆盖原输入；扫描关闭保留编辑草稿。

**完成目标：** 活动详情保持交易原 Memo；联系人保存/删除更新公开样例并回原上下文。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B09 · `Activity nine types, failed-type visibility override, search resets filters, Cancel discards`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B10 · `Activity operation families, unknown identifier and Explorer failure`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B17 · `Extended operation families resolve native fields in three locales`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- B19 · `Participant address-only label keeps transaction Memo and read-only menu`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- A14 · `W46/47/48 contacts direct editor, name/memo validation, persistence and inline delete`（[qa-A-results.json](qa-A-results.json)）。
- A15 · `W49 scanner preserves name draft and fills address/Memo; closed scanner callback is retired`（[qa-A-results.json](qa-A-results.json)）。
- A23 · `W49 denied/blocked scanner paths retry successfully without stale callbacks`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 参与方菜单→保存联系人→返回原详情的跨模块浏览器链，及各种活动类型尚未手测完。

### F17 合约资产只读跟踪

**入口：** `mobile-demo-1-1.html?category=contracts`。核验范围：W23。

**文档关键步骤：**

1. Home Contract assets
2. 输入合约 C 地址
3. Track 查询并保存本地跟踪
4. Refresh 更新余额与观察时间
5. Remove 移除本地跟踪

**原生条件：** 向配置的 Soroban RPC 发送公开账户与合约地址，无签名无交易。 不能将此余额与可能重合的 Classic 资产直接相加。

**返回/取消目标：** 移除只移除本版本跟踪记录；未可用的余额保留未知/失败状态。

**完成目标：** 添加/刷新/移除使用同一账户+网络+合约三键记录；不产生签名/交易。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- B07 · `Home native reserve, contract validation, asset issuer warning`（[wallet-dom-test-results.json](wallet-dom-test-results.json)）。
- C18 · `DS13 tracks same three-key W23 record, no duplicate`（[verification-C.json](verification-C.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 本地跟踪的刷新/移除链及未知余额状态尚未浏览器观察；不将UI样例等同真实RPC读数。

### F18 目录与手动网站打开

**入口：** `mobile-dapps.html`。核验范围：DS01, DS02, DS03, DS04, DS05, DS06, DS07, DS08。

**文档关键步骤：**

1. dApps Home 加载目录并搜索或分类
2. 目录条目优先应用内打开；手动 URL、Recent 和 Actions 条目先核对网站
3. 在系统浏览器或 Fresnica 内打开
4. 若应用内网站请求公开账户访问，按当前来源权限触发连接授权
5. 浏览器菜单可切换账户/网络、查看目录详情、分享或断开关闭

**原生条件：** 目录一次性自动只读连接需新鲜在线且服务核实条目及原始文档一致；手动地址不享有该条件 Android 需 Network Guard；系统浏览器交接不具备钱包桥能力

**返回/取消目标：** 核对网站可取消；打开失败保留核对；文档来源或上下文变化清一次性权限。

**完成目标：** 目录、手动、Recent/FEX使用各自条件；允许后进入受控浏览器及当前来源权限上下文。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C11 · `DS02 directory tab, category and search; DS03 empty recent is empty`（[verification-C.json](verification-C.json)）。
- C12 · `DS04 URL rejection and review is not a persistent grant`（[verification-C.json](verification-C.json)）。
- C21 · `DS04 native URL policy: bare public host, fragments, reserved hosts, credentials and controls`（[verification-C.json](verification-C.json)）。
- C22 · `DS04 scanned URL always reviewed; fixed FEX shortcut never gets directory auto-read`（[verification-C.json](verification-C.json)）。
- C23 · `DS04 external browser failure retains review and does not record a visit`（[verification-C.json](verification-C.json)）。
- C24 · `DS05 browser history is functional and origin change clears one-document read access`（[verification-C.json](verification-C.json)）。
- C25 · `DS06 disconnect affects only current origin/account/network grant`（[verification-C.json](verification-C.json)）。
- C26 · `DS07 details appear only for matching catalog origin and have no launch action`（[verification-C.json](verification-C.json)）。
- C14 · `DS08 allow once is ephemeral, always saves origin/account/network triple`（[verification-C.json](verification-C.json)）。
- C27 · `DS08 context change closes obsolete connection request`（[verification-C.json](verification-C.json)）。
- C20 · `DS02 unavailable sample is read-only and can clear; no fabricated catalog rows`（[verification-C.json](verification-C.json)）。

**浏览器证据：** BR08。

**尚待复核：**

- Orbit请求入口→网站连接→仅此一次→交易审阅已观察；目录新鲜/缓存、手动/Recent/FEX与系统浏览器失败分支目前以DOM证据为主。

### F19 交易与消息签名

**入口：** `mobile-dapp-browser.html?request=transaction`。核验范围：DS08, DS09, DS10, DS12。

**文档关键步骤：**

1. 网站发出受支持请求
2. 原生审阅完整交易或带引号消息；需要时处理 Memo 需求与确认
3. 点击 Sign
4. 独立应用密码输入
5. 再次点击 Sign 执行本次签名
6. 普通签名结果返回网站；信任线添加请求由 Fresnica 提交

**原生条件：** 始终以当前文档、账户、网络和请求有效期为准 返回审核清空口令；请求变化触发新审核 签名失败可重试或返回审核拒绝；过期须网站重发

**返回/取消目标：** 返回审阅清口令；更改 Memo 版本重新确认；失败可重试；过期须重新发起。

**完成目标：** 普通受控签名结果回网站；信任线模拟结果保持原哈希，不宣称链上已提交。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C15 · `DS09/10/11 distinct reviews; DS12 passphrase follows review and is not stored`（[verification-C.json](verification-C.json)）。
- C16 · `DS09 Memo gate and DS12 back clears input without signing`（[verification-C.json](verification-C.json)）。
- C17 · `DS12 signing failure stays on passphrase; changing account expires request`（[verification-C.json](verification-C.json)）。
- C28 · `DS09 all supported operation schemas have specific fields`（[verification-C.json](verification-C.json)）。
- C29 · `DS09 uncertain trustline retains original hash across locale, dismissal and context`（[verification-C.json](verification-C.json)）。
- C30 · `DS12 changed Memo revision discards passphrase and requires new acknowledgement`（[verification-C.json](verification-C.json)）。

**浏览器证据：** BR08。

**尚待复核：**

- 交易审阅字段及Reject→请求已取消已观察；消息签名、合约授权、实际进入口令签名完成、Memo变化、过期和签名失败仍需浏览器逐态复查。

### F20 合约授权与代币跟踪

**入口：** `mobile-dapp-browser.html?request=authorization`。核验范围：DS11, DS12, DS13, W23。

**文档关键步骤：**

1. 独立合约授权请求进入 Review contract authorization
2. 核对方法、金额、地址、Nonce、到期账本及哈希
3. 点击 Sign 并输入应用密码后返回授权签名
4. 跟踪代币请求另走 Review contract token → Track this token → 返回跟踪结果

**原生条件：** 授权不签署也不提交交易 跟踪代币确认和信任线添加签名是不同流程

**返回/取消目标：** 授权或跟踪可取消；失效请求不能沿旧口令继续。

**完成目标：** 授权签名与跟踪结果不同；跟踪复用 W23 三键记录，重复跟踪不重复保存。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C15 · `DS09/10/11 distinct reviews; DS12 passphrase follows review and is not stored`（[verification-C.json](verification-C.json)）。
- C18 · `DS13 tracks same three-key W23 record, no duplicate`（[verification-C.json](verification-C.json)）。
- C17 · `DS12 signing failure stays on passphrase; changing account expires request`（[verification-C.json](verification-C.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 独立合约授权与跟踪请求的浏览器完成/取消未单列观察。

### F21 访问记录和连接权限管理

**入口：** `mobile-dapps.html?tab=recent`。核验范围：DS03, DS15。

**文档关键步骤：**

1. Recent 可单项 Delete 或 Clear history 后确认清空
2. Settings → Connected dApps 查看当前网络持久授权
3. Disconnect 撤销选定 Origin 与账户的访问许可

**原生条件：** 访问记录和授权是两个数据集合，清空一个不会自动清空另一个 Allow once 不等于持久授权

**返回/取消目标：** 清访问历史需确认；只影响当前网络记录；撤权失败留列表。

**完成目标：** 访问记录和权限各自修改；撤销选定 origin/account/network，不扩大到同来源其他账户。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C13 · `DS03 delete and clear current network only`（[verification-C.json](verification-C.json)）。
- C14 · `DS08 allow once is ephemeral, always saves origin/account/network triple`（[verification-C.json](verification-C.json)）。
- C25 · `DS06 disconnect affects only current origin/account/network grant`（[verification-C.json](verification-C.json)）。
- C31 · `DS15 current-network list and revocation preserve same origin on another account`（[verification-C.json](verification-C.json)）。
- C32 · `DS15 loading, load failure and empty remain distinct`（[verification-C.json](verification-C.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 访问清理与权限撤销的浏览器完整往返尚未记录。

### F22 偏好和 FEX 导航

**入口：** `mobile-settings-detail.html?view=general`。核验范围：DS01, DS04, DS16, DS17, DS18, DS19。

**文档关键步骤：**

1. Settings → General
2. 选择主题、语言、法币或显示偏好
3. zh/zh-TW 的 FEX 开关默认启用时，底部 Activity 位置变为 FEX
4. FEX 打开 https://fex.fresnica.com；交易活动入口在 Actions 中保留

**原生条件：** 其他语言没有 FEX 替换行为 设置保存失败保留旧偏好

**返回/取消目标：** 保存失败保留旧偏好；图片模式不可用时不生成不存在的预设。

**完成目标：** 语言/主题/偏好本地保存；中文FEX替换底栏，Activity仍可从Actions进入。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C01 · `DS17 preferences persist and failure keeps previous value`（[verification-C.json](verification-C.json)）。
- C02 · `DS18 image mode only exists for saved palette`（[verification-C.json](verification-C.json)）。
- C03 · `DS19 59 language choices and English fallback retain selected locale`（[verification-C.json](verification-C.json)）。
- C22 · `DS04 scanned URL always reviewed; fixed FEX shortcut never gets directory auto-read`（[verification-C.json](verification-C.json)）。
- C37 · `C modal content switches to native Chinese without losing an entered URL`（[verification-C.json](verification-C.json)）。
- R24 · `Actions conditional Activity, no extra Send/Receive, catalog empty hidden`（[verification-root.json](verification-root.json)）。
- A24 · `DS16 native menu groups, account count, conditional lock and support-failure route`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 主题/语言与FEX/Activity跨页联动已有DOM证据，浏览器全组合未记录。

### F23 网络管理

**入口：** `mobile-settings-detail.html?view=advanced`。核验范围：DS20, DS21, DS22, DS23, DS24。

**文档关键步骤：**

1. Settings → Advanced → Developer Mode 可开启测试网
2. 进入 Network 全屏页或 Home/dApp 的 Networks 弹层
3. 添加/测试/选择/删除节点并阅读对应确认
4. 切换成功后旧复核和报价关闭，按新网络重新读取
5. 来自 dApp 的切换尝试恢复原目录 ID 或 Origin并重新建立连接

**原生条件：** 主网自定义节点可在不开开发者模式时管理 添加全屏流程保持原节点；弹层流程另询问现在使用 余额、历史和待处理交易按网络隔离

**返回/取消目标：** 节点验证/切换的上下文失效不保存；同网恢复节点与跨网切换分别处理。

**完成目标：** 全屏添加不自动换节点；弹层另问Use now；切网后旧复核/报价失效，按网络读取。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C04 · `DS20 logs hidden before developer; DS21 enable auth then disable verifies Mainnet`（[verification-C.json](verification-C.json)）。
- C05 · `DS22/24 Mainnet custom node saves without developer and does not switch`（[verification-C.json](verification-C.json)）。
- C06 · `DS23 sheet add offers Use now and changes only after confirmation`（[verification-C.json](verification-C.json)）。
- C07 · `DS24 invalid, duplicate and built-in protection`（[verification-C.json](verification-C.json)）。
- C33 · `DS22 retained Testnet exposes only built-in node without developer mode`（[verification-C.json](verification-C.json)）。
- C34 · `DS24 pending submission permits same-network recovery node but blocks cross-network switch`（[verification-C.json](verification-C.json)）。
- C35 · `DS24 context change during verification does not save a new node`（[verification-C.json](verification-C.json)）。
- R16 · `Classic projection preserves provenance and independent network balances`（[verification-root.json](verification-root.json)）。
- A18 · `RT02 empty-network sample preserves existing accounts and selects Settings first`（[qa-A-results.json](qa-A-results.json)）。

**浏览器证据：** BR01。

**尚待复核：**

- 首次网络确认已在创建链观察，但开发者开启/关闭、节点增删切换及dApp恢复还未完成浏览器矩阵。

### F24 隐私偏好

**入口：** `mobile-settings-detail.html?view=privacy`。核验范围：DS25, DS26。

**文档关键步骤：**

1. Settings → Privacy
2. 代币图标或 dApp 图标开关即时保存
3. 初次开启外部账户头像时阅读披露并确认
4. 关闭账户头像则清缓存并使用本地头像

**原生条件：** 头像同意按披露版本保存；当前版本为 2 dApp 图标选项需媒体服务可用 三类外部资源偏好独立

**返回/取消目标：** 外部头像未确认时保持关闭；重复当前版本同意不再次弹。

**完成目标：** 三类偏好独立；头像同意为v2；关闭清对应缓存。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C08 · `DS25/26 avatar consent separate, version2 saved and not repeated`（[verification-C.json](verification-C.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- 外部头像同意v2、关停清缓存、三类偏好独立的浏览器观察未单列。

### F25 条款与支持

**入口：** `mobile-settings-detail.html?view=terms`。核验范围：DS28, DS29。

**文档关键步骤：**

1. Settings → Terms 当前显示参考版本及待发布正文状态
2. 查看页面不记录协议接受
3. Settings → Questions & Support 在系统浏览器打开固定支持 URL
4. 浏览器打开失败才进入支持不可用页

**原生条件：** 当前导航未注入 approvedDocument 外部支持站点正文不可从原生源码验证

**返回/取消目标：** Terms无同意按钮；支持打开失败才走不可用页。

**完成目标：** 只展示当前参考/待发布正文状态；支持只指向固定官方URL，不记录协议接受。

**自动证据：** 相关自动检查全部通过；证据范围以具体用例为准

- C10 · `DS28 pending terms do not accept; DS30 About exact project`（[verification-C.json](verification-C.json)）。
- C36 · `DS29 failure page links only to official support site`（[verification-C.json](verification-C.json)）。

**浏览器证据：** 暂无本轮可引用的逐流程人工观察。。

**尚待复核：**

- Terms与官方支持失败页有DOM证据；外部网站实际可打开性未在本草案新增核实。

## 主流程外仍单独覆盖的有效项

25条文档主流程并非全部107项的一一枚举。下面条目保留在coverage与索引中，不因未单列主流程而被遗漏：

- AS05 首次添加只读账户：`mobile-settings-detail.html?view=account-watch-only&context=first`。
- DS14 dApp 单次系统通知确认：`mobile-dapp-browser.html?request=notification&platform=android`。
- DS27 会话日志：`mobile-settings-detail.html?view=logs`。
- DS30 关于 Fresnica：`mobile-settings-detail.html?view=about`。

AS26与W51明确不适用，不新增占位页。

## 主控更新方式

- 响应式几何必须来自实际iframe / document尺寸；仅DOM宽度属性不算视觉通过。
- 新的浏览器链路完成后，追加具体步骤、语言/主题、宽度及观察范围；不要把局部观察扩大为全场景通过。
- 当前输入快照、准确测试名与SHA256保存在同名JSON中。更新自动报告后，可重新运行`python execution/build-business-flow-acceptance.py`重建本草案；最终发布前由主控确认已追加的人工观察。

生成时间：2026-11-30T14:18:45.894907+00:00。
