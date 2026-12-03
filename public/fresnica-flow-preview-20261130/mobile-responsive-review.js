/* The iframe's CSS width is its real viewport. Product documents are never rewritten. */
(() => {
    const I = window.FresnicaI18n,
        S = window.FresnicaPreviewState;
    if (!I || !S) return;
    /* REVIEW_DATA_START */
    const entries = [
        {
            id: 'RT01',
            title: '启动加载与启动错误',
            titleEn: 'Startup loading and errors',
            entry: '根分流优先级：锁定、待备份、网络确认、首次/主界面。',
            entryEn: 'Cold start. Try loading, error, locked, pending backup or the complete first-use flow.',
            route: 'mobile-demo-1-1.html?scenario=startup-loading',
        },
        {
            id: 'RT02',
            title: '当前网络没有可见账户',
            titleEn: 'No visible accounts on this network',
            entry: '独立账户样例分区；正常主分区保留。Classic 随当前网络投影，空场景只保留其他网络 Contract。',
            entryEn:
                'An isolated empty-network sample opens Settings first; Home and Activity have explicit empty states.',
            route: 'mobile-demo-1-1.html?scenario=empty-network&start=1',
        },
        {
            id: 'AS01',
            title: '首次使用方式选择',
            titleEn: 'First-use method selection',
            entry: '首次使用选择四种方式；首次完整链从 RT01 先确认网络。',
            entryEn: 'First use → create, recovery phrase, Stellar secret, or watch-only account.',
            route: 'mobile-settings-detail.html?view=add-account&context=first',
        },
        {
            id: 'AS02',
            title: '首次创建钱包表单',
            titleEn: 'Create your first wallet',
            entry: '输入可空名称与新口令/确认；提交后保存待备份的样例账户。',
            entryEn: 'Optional label → new App Passphrase and confirmation → 12-word backup.',
            route: 'mobile-settings-detail.html?view=account-create&context=first',
        },
        {
            id: 'AS03',
            title: '首次导入助记词表单',
            titleEn: 'Import a recovery phrase for first use',
            entry: '首次助记词导入不显示高级选项；样例提交直接回 Home。',
            entryEn: 'Enter the sample phrase and a new App Passphrase. First use has no advanced import fields.',
            route: 'mobile-settings-detail.html?view=account-import-phrase&context=first',
        },
        {
            id: 'AS04',
            title: '首次导入 Stellar 私钥表单',
            titleEn: 'Import a Stellar secret for first use',
            entry: '使用受控私钥标记演示导入；不保存输入。',
            entryEn: 'Enter the controlled secret marker and a new App Passphrase; completion returns to Home.',
            route: 'mobile-settings-detail.html?view=account-import-secret&context=first',
        },
        {
            id: 'AS05',
            title: '首次添加只读账户',
            titleEn: 'Add a watch-only account for first use',
            entry: '公开 G/C 地址校验；不出现应用口令。',
            entryEn: 'Enter a public G/C address. No App Passphrase or recovery phrase is required.',
            route: 'mobile-settings-detail.html?view=account-watch-only&context=first',
        },
        {
            id: 'AS06',
            title: '首次创建后的助记词备份',
            titleEn: 'Back up a new recovery phrase',
            entry: '查看固定 12 项无效 BIP39 标签；进入 3 词验证。',
            entryEn: 'The backup state after creation. Start verification or test leaving and resuming the flow.',
            route: 'mobile-settings-detail.html?view=account-backup&context=first',
        },
        {
            id: 'AS07',
            title: '助记词指定词位验证',
            titleEn: 'Verify three word positions',
            entry: '手动输入指定词位；Show phrase 清空答案；成功清除输入并回来源。',
            entryEn: 'Enter the three requested words. Show phrase clears answers and returns to the full phrase.',
            route: 'mobile-settings-detail.html?view=account-backup-verify&context=first',
        },
        {
            id: 'AS08',
            title: '中断后的待备份恢复',
            titleEn: 'Resume a pending backup',
            entry: '已经保存为 pending 的账户重新输入口令后继续同一短语；无返回/取消。',
            entryEn: 'Enter a fresh App Passphrase to resume the same protected backup.',
            route: 'mobile-settings-detail.html?view=account-backup-pending',
        },
        {
            id: 'AS09',
            title: '应用锁定与解锁',
            titleEn: 'Lock and unlock the app',
            entry: '输入口令或选择可用生物识别的样例解锁；恢复原路由。',
            entryEn:
                'App Passphrase stays available; biometrics appear only when the sample device and preference allow it.',
            route: 'mobile-settings-detail.html?view=lock',
        },
        {
            id: 'AS10',
            title: '账户切换弹层',
            titleEn: 'Switch accounts',
            entry: '点击 Home 账户名称打开共享选择器；选择写入当前账户。',
            entryEn: 'Home → tap the current account name to open the account picker.',
            route: 'mobile-demo-1-1.html',
        },
        {
            id: 'AS11',
            title: '账户列表与排序',
            titleEn: 'Account list and ordering',
            entry: '列表内上移/下移持久化；显示完整地址与 identity/network。',
            entryEn: 'Settings → Accounts. Reorder in place, copy an address, or open a record.',
            route: 'mobile-settings-detail.html?view=accounts',
        },
        {
            id: 'AS12',
            title: '账户详情与本地管理',
            titleEn: 'Account details and local management',
            entry: '重命名、复制、隐藏、恢复、删除；Send/Manage assets 先同步账户再跳钱包组。',
            entryEn: 'Account details → Send, Manage assets, recovery material and local account actions.',
            route: 'mobile-settings-detail.html?view=account-details&account=demo-1',
        },
        {
            id: 'AS13',
            title: '账户重命名',
            titleEn: 'Edit an account label',
            entry: '点击 Rename 打开弹层；空名称可保存。',
            entryEn: 'Account details → Edit label. The label may be empty.',
            route: 'mobile-settings-detail.html?view=account-details&account=demo-1',
        },
        {
            id: 'AS14',
            title: '删除本地账户确认',
            titleEn: 'Delete a local account record',
            entry: '点击 Remove；仅本地删除。最后本地账户允许删除；有其他全隐藏账户时阻止。',
            entryEn: 'Account details → Delete from this device → confirm or keep the record.',
            route: 'mobile-settings-detail.html?view=account-details&account=demo-1',
        },
        {
            id: 'AS15',
            title: '已有钱包的添加方式',
            titleEn: 'Choose how to add an account',
            entry: '已有钱包五个直接入口；无合格助记词来源时 HD 禁用。',
            entryEn: 'Settings → Accounts → Add account. HD derivation requires a suitable recovery source.',
            route: 'mobile-settings-detail.html?view=add-account&context=add',
        },
        {
            id: 'AS16',
            title: '已有钱包创建附加账户',
            titleEn: 'Create an additional account',
            entry: '已有保护使用当前口令；没有保护时设置新口令和确认。',
            entryEn:
                'Enter an optional label and current App Passphrase, or set a new one when no protected signer exists.',
            route: 'mobile-settings-detail.html?view=account-create&context=add',
        },
        {
            id: 'AS17',
            title: '附加账户的助记词备份',
            titleEn: 'Back up an additional account',
            entry: '附加账户创建后固定短语备份；默认选择失败回 pending。',
            entryEn: 'Additional account backup → three-word verification → return to Home or Accounts.',
            route: 'mobile-settings-detail.html?view=account-backup&context=add',
        },
        {
            id: 'AS18',
            title: '已有钱包导入助记词',
            titleEn: 'Import a recovery phrase',
            entry: '校验索引与材料输入；导入样例直接回来源，不再备份。',
            entryEn:
                'Import with optional mnemonic passphrase, index and language; complete without a new backup step.',
            route: 'mobile-settings-detail.html?view=account-import-phrase&context=add',
        },
        {
            id: 'AS19',
            title: '已有钱包导入 Stellar 私钥',
            titleEn: 'Import a Stellar secret',
            entry: 'Stellar secret 样例导入；不存储真实私钥。',
            entryEn:
                'Import the controlled secret marker; authenticate with the current App Passphrase when applicable.',
            route: 'mobile-settings-detail.html?view=account-import-secret&context=add',
        },
        {
            id: 'AS20',
            title: '从已有助记词派生账户',
            titleEn: 'Derive from an existing recovery source',
            entry: '选已有助记词来源和索引，验证当前口令，更新样例账户。',
            entryEn: 'Choose a recovery source and index. The HD path updates with the index.',
            route: 'mobile-settings-detail.html?view=account-hd&context=add',
        },
        {
            id: 'AS21',
            title: '已有钱包添加只读账户',
            titleEn: 'Add a watch-only account',
            entry: '添加只读账户不要求口令，成功不主动切换当前账户。',
            entryEn: 'Add a public G/C address without a passphrase. The current account is not explicitly switched.',
            route: 'mobile-settings-detail.html?view=account-watch-only&context=add',
        },
        {
            id: 'AS22',
            title: '安全设置',
            titleEn: 'Security settings',
            entry: '安全偏好为本地样例；生物识别仅 app 解锁，敏感操作仍需口令。',
            entryEn:
                'Edit biometric unlock and timeout preferences; sensitive changes still use a fresh App Passphrase.',
            route: 'mobile-settings-detail.html?view=security',
        },
        {
            id: 'AS23',
            title: '允许截屏风险确认',
            titleEn: 'Allow screenshot capture confirmation',
            entry: '点击截屏保护开关；确认只改草稿，仍需 Save。',
            entryEn: 'With Developer Mode enabled on Android, disable screenshot protection to open the warning.',
            route: 'mobile-settings-detail.html?view=security&scenario=developer',
        },
        {
            id: 'AS24',
            title: '恢复材料查看与复制',
            titleEn: 'Reveal and copy recovery material',
            entry: '来源共用 renderer；切换签名器、失焦/背景/离开或到期清除材料。',
            entryEn: 'Authenticate to reveal sample recovery material. Hide, signer changes and expiry clear it.',
            route: 'mobile-settings-detail.html?view=recovery&account=demo-1',
        },
        {
            id: 'AS25',
            title: '修改应用口令',
            titleEn: 'Change the App Passphrase',
            entry: '修改样例保护流程；成功到 Settings 锁屏。',
            entryEn: 'Current → new → confirm. Successful completion returns to locked Settings.',
            route: 'mobile-settings-detail.html?view=passphrase',
        },
        {
            id: 'W01',
            title: '钱包首页',
            titleEn: 'Wallet Home',
            entry: '账户摘要切换账户；Send/Swap/Receive；XLM身份开详情、金额切主网法币；分类、Orders、Add asset。',
            entryEn: 'Home → account, Send, Swap, Receive, asset category, Orders and Add asset.',
            route: 'mobile-demo-1-1.html',
        },
        {
            id: 'W02',
            title: '未激活账户提示',
            titleEn: 'Inactive account',
            entry: 'Home显示未激活；切Testnet后可点Friendbot，本地过程有funding/error；刷新回正常状态。',
            entryEn: 'Home shows the inactive account state. Testnet exposes the controlled Friendbot action.',
            route: 'mobile-demo-1-1.html?scenario=inactive',
        },
        {
            id: 'W03',
            title: '资产分类选择',
            titleEn: 'Choose an asset category',
            entry: '点击资产分类标题，选择Assets/Claimable/Liquidity pools/Contract assets；选择关闭。',
            entryEn: 'Home → tap the asset category heading, then choose a category.',
            route: 'mobile-demo-1-1.html',
        },
        {
            id: 'W04',
            title: 'XLM 余额与储备详情',
            titleEn: 'XLM balance and reserve details',
            entry: '页面载入即打开原生语义formSheet；身份与金额分开；储备明细直接展开；Refresh保留资产路由。',
            entryEn: 'Open XLM details; inspect balance, liabilities, reserve and spendable amounts.',
            route: 'mobile-asset-details.html?asset=xlm',
        },
        {
            id: 'W05',
            title: '发行资产详情',
            titleEn: 'Issued asset details',
            entry: '查看完整发行方/限额/容量/负债/授权；首次Copy issuer先警告；Send预选资产；零余额资产才能Remove。',
            entryEn: 'Open an issued asset; inspect identity, balance, trustline and available actions.',
            route: 'mobile-asset-details.html?asset=usdc',
        },
        {
            id: 'W06',
            title: '通用资产选择',
            titleEn: 'Choose an asset',
            entry: '在Send/Swap/Order点资产选择；搜索代码或发行方、清除、选择或Cancel。',
            entryEn: 'Send or Swap → tap the asset selector.',
            route: 'mobile-send.html',
        },
        {
            id: 'W07',
            title: '添加资产目录',
            titleEn: 'Add an asset from the catalog',
            entry: '点Add asset；勾选三个原生目录来源、搜索、选中EURC；明确点Add and sign才进入独立审阅。',
            entryEn: 'Home → Add asset → browse or search the catalog.',
            route: 'mobile-demo-1-1.html',
        },
        {
            id: 'W08',
            title: '手动添加资产',
            titleEn: 'Add an asset manually',
            entry: '点Add asset默认Manual；输入域名/HTTPS、Load回填本地资产；或直接输入Code/Issuer，再Add and sign。',
            entryEn: 'Home → Add asset → manual entry by asset code and issuer or public URL.',
            route: 'mobile-demo-1-1.html?scenario=no-catalog',
        },
        {
            id: 'W09',
            title: '管理资产',
            titleEn: 'Manage assets',
            entry: '从账户详情或直接入口进入；展示当前账户授信线，Add/Set limit/Remove。',
            entryEn: 'Account details → Manage assets. Trustline actions stay in this host.',
            route: 'mobile-manage-assets.html',
        },
        {
            id: 'W10',
            title: '设置授信线限额',
            titleEn: 'Set a trustline limit',
            entry: '点USDC Set limit；新限额Review，Cancel收起；低于余额与买入承诺显示错误。',
            entryEn: 'Manage assets → choose a trustline → set the new limit.',
            route: 'mobile-manage-assets.html',
        },
        {
            id: 'W11',
            title: '授信线变更审查',
            titleEn: 'Review a trustline change',
            entry: '等待准备；核对变更事实；当前页输入口令后滑动；返回按管理列表或外部入口处理。',
            entryEn: 'Add, remove or change a trustline → Review → authorize when available.',
            route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS',
        },
        {
            id: 'W12',
            title: '授信线变更结果',
            titleEn: 'Trustline change result',
            entry: '完成W11；结果显示状态专属文案及哈希/ledger/result code；Done回Home。',
            entryEn: 'Complete the trustline review and authorization to reach the controlled result.',
            route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS',
        },
        {
            id: 'W13',
            title: '待领取资产列表',
            titleEn: 'Claimable balances',
            entry: '安全项直接显示；可疑默认展开；Spam默认折叠，超过20条View more；点行详情。',
            entryEn: 'Home → asset category → Claimable balances.',
            route: 'mobile-demo-1-1.html?category=claimable',
        },
        {
            id: 'W14',
            title: '待领取余额详情',
            titleEn: 'Claimable balance details',
            entry: '点USDC/锁定XLM/可疑EURC；展开More details；可疑Mark spam或Spam Restore；符合条件点Claim。',
            entryEn: 'Claimable balances → select a balance to inspect claimants and conditions.',
            route: 'mobile-demo-1-1.html?category=claimable',
        },
        {
            id: 'W15',
            title: '领取资产审查',
            titleEn: 'Review a claim',
            entry: '点可领取USDC→Claim→全屏准备/审阅→inline口令→Slide；Back直接回列表。',
            entryEn: 'Eligible claimable balance → Claim → Review.',
            route: 'mobile-demo-1-1.html?category=claimable',
        },
        {
            id: 'W16',
            title: '领取资产结果',
            titleEn: 'Claim result',
            entry: '完成W15；Done/Back回列表；uncertain点Check original status恢复原哈希，不再次领取。',
            entryEn: 'Complete claim review and authorization; inspect the controlled result and status.',
            route: 'mobile-demo-1-1.html?category=claimable',
        },
        {
            id: 'W17',
            title: 'SDEX 订单列表',
            titleEn: 'SDEX order list',
            entry: 'Home Orders→独立订单列表；Refresh/Create；点行更新或取消。',
            entryEn: 'Home → Orders. Inspect, refresh or start a new order.',
            route: 'mobile-markets.html',
        },
        {
            id: 'W18',
            title: '创建修改取消 SDEX 订单',
            titleEn: 'Create, edit or cancel an SDEX order',
            entry: 'Create选择Base/Counter与Buy/Sell、Amount/Price；已有行固定买卖身份；Cancel order也先进入review。',
            entryEn: 'Orders → New, Edit or Cancel. Review follows the relevant configuration.',
            route: 'mobile-markets.html',
        },
        {
            id: 'W19',
            title: '流动性池持仓',
            titleEn: 'Liquidity pool positions',
            entry: 'Home Pools查看份额及底层估算；Refresh；点持仓进入退出配置。',
            entryEn: 'Home → asset category → Liquidity pools.',
            route: 'mobile-demo-1-1.html?category=pools',
        },
        {
            id: 'W20',
            title: '流动性池详情与退出配置',
            titleEn: 'Pool details and withdrawal',
            entry: '点持仓；All shares/Exact shares；输入滑点；部分退出自动关闭并禁用cleanup；Review withdrawal。',
            entryEn: 'Choose a liquidity pool position → inspect details and configure withdrawal.',
            route: 'mobile-demo-1-1.html?category=pools',
        },
        {
            id: 'W21',
            title: '订单与池交易审查',
            titleEn: 'Review an order or pool transaction',
            entry: '订单创建/更新/取消或池退出准备后进入；核对各自事实、inline App Passphrase、Slide to sign；Close丢弃。',
            entryEn: 'Configure an order or pool withdrawal, then open its transaction review.',
            route: 'mobile-markets.html',
        },
        {
            id: 'W22',
            title: '订单与池交易结果',
            titleEn: 'Order or pool transaction result',
            entry: '完成W21；按状态显示结果；uncertain核查期间防重复；Close回来源列表。',
            entryEn: 'Review → authorize → controlled order or pool result.',
            route: 'mobile-markets.html',
        },
        {
            id: 'W23',
            title: '合约资产跟踪',
            titleEn: 'Track contract assets',
            entry: '输入C地址→Track；三元去重后Unknown；Refresh余额/时间；Remove只移除本地。与DS13共享同store。',
            entryEn: 'Home → asset category → Contract assets. Add, refresh or stop tracking a token.',
            route: 'mobile-demo-1-1.html?category=contracts',
        },
        {
            id: 'W24',
            title: '发送金额与资产',
            titleEn: 'Send amount and asset',
            entry: 'From账户→选Asset→输入Amount→Recipient；from request预填仍保留完整步骤。',
            entryEn: 'Send → select an asset and enter an amount.',
            route: 'mobile-send.html',
        },
        {
            id: 'W25',
            title: '发送收款人和 Memo',
            titleEn: 'Recipient and Memo',
            entry: '点Recipient；输入地址或联系人/扫描；设置None/Text/ID/Hash/Return；Review payment。',
            entryEn: 'Send → recipient address and Memo; continue to the payment summary.',
            route: 'mobile-send.html?amount=10',
        },
        {
            id: 'W26',
            title: '收款人选择',
            titleEn: 'Choose a recipient',
            entry: 'Recipient→Choose recipient；调用A组件；全局联系人含Memo、当前Classic账户；选择回填。',
            entryEn: 'Send → choose a contact or a wallet account. Contact Memo fields travel with the selection.',
            route: 'mobile-send.html?amount=10',
        },
        {
            id: 'W27',
            title: '发送收款人扫描',
            titleEn: 'Scan a recipient',
            entry: 'Recipient→Scan contact address；调用A扫描；成功只回填地址/Memo，金额保持。',
            entryEn: 'Send → Scan. A controlled QR result fills address and Memo while retaining the amount.',
            route: 'mobile-send.html?amount=10',
        },
        {
            id: 'W28',
            title: '付款摘要',
            titleEn: 'Payment summary',
            entry: 'Recipient→Review payment；核对Operation/From/To/Memo/Fee/Expires；参与方仅复制/分享；Slide打开授权。',
            entryEn: 'Complete amount, asset, recipient and Memo → review the payment summary.',
            route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
        },
        {
            id: 'W29',
            title: '发送交易授权',
            titleEn: 'Authorize a payment',
            entry: '完成W28滑动；独立root PassphrasePrompt；Cancel留摘要；expired回Recipient。',
            entryEn: 'Payment summary → fresh App Passphrase → authorize the controlled operation.',
            route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
        },
        {
            id: 'W30',
            title: '发送结果',
            titleEn: 'Payment result',
            entry: '完成Send授权；结果按状态展示；只有submitted显示可编辑收款方卡片；Done回Home。',
            entryEn: 'Complete payment review and authorization to inspect the simulated result.',
            route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
        },
        {
            id: 'W31',
            title: '收款地址与二维码',
            titleEn: 'Receive address and QR code',
            entry: 'Home Receive',
            entryEn: 'Home → Receive. Copy or inspect the public account address and QR code.',
            route: 'mobile-receive.html',
        },
        {
            id: 'W32',
            title: '创建收款链接',
            titleEn: 'Create a payment request link',
            entry: 'Receive 的 Create request link',
            entryEn: 'Receive → Create request link. Edit the public asset, amount, Memo and message.',
            route: 'mobile-request.html',
        },
        {
            id: 'W33',
            title: '粘贴付款请求与解析结果',
            titleEn: 'Paste and parse a payment request',
            entry: 'Request 表单 Paste request',
            entryEn: 'Request → Paste request. Inspect parse results before applying supported fields.',
            route: 'mobile-request.html?view=paste&scenario=paste-ready',
        },
        {
            id: 'W34',
            title: '扫描二维码与相册导入',
            titleEn: 'Scan QR or import an image',
            entry: 'Request 表单 Scan；Actions 通用 Scan 直接进入',
            entryEn: 'Request or Actions → Scan. Camera and image import use controlled samples.',
            route: 'mobile-request.html?view=scan&from=actions',
        },
        {
            id: 'W35',
            title: '外部付款链接审阅',
            titleEn: 'Review an external payment link',
            entry: '操作系统传入受支持的付款 Deep Link',
            entryEn: 'Review a supported external payment link before continuing to Send.',
            route: 'mobile-request.html?view=external',
        },
        {
            id: 'W36',
            title: 'Actions 兑换来源选择',
            titleEn: 'Choose a Swap source asset',
            entry: 'Actions Swap→可支出来源选择；一个来源自动form；多个列Spendable；History可进入独立核查。',
            entryEn: 'Actions → Swap → choose an asset with spendable balance.',
            route: 'mobile-swap.html?entry=actions',
        },
        {
            id: 'W37',
            title: '兑换金额与报价',
            titleEn: 'Swap amount and quote',
            entry: '输入Pay为Exact send或Receive为Exact receive；Max/交换方向；Get quotes；改输入作废旧quote。',
            entryEn: 'Swap → Pay/Receive assets and amount → inspect the quote.',
            route: 'mobile-swap.html',
        },
        {
            id: 'W38',
            title: '兑换滑点与路径设置',
            titleEn: 'Slippage and route settings',
            entry: '获取报价后Settings；0.1/0.5/1%或自定义0–1000 bps；选择路径；Done关闭。',
            entryEn: 'Swap → settings → slippage and route options.',
            route: 'mobile-swap.html',
        },
        {
            id: 'W39',
            title: '兑换交易审查',
            titleEn: 'Review a Swap',
            entry: '获取报价→Review swap；核对模式、两个资产/账户、quoted/min/max、path、fee、expires；Requote作废；Back Home。',
            entryEn: 'An available quote → review amounts, minimum received, route and fees.',
            route: 'mobile-swap.html',
        },
        {
            id: 'W40',
            title: '兑换交易授权',
            titleEn: 'Authorize a Swap',
            entry: '完成W39滑动；独立root口令sheet；取消回Review；过期丢弃quote回form。',
            entryEn: 'Swap review → fresh App Passphrase → authorization.',
            route: 'mobile-swap.html',
        },
        {
            id: 'W41',
            title: '兑换结果',
            titleEn: 'Swap result',
            entry: '完成Swap授权；显示账户/状态/哈希/ledger/授权方式或原因；Copy/Explorer有失败反馈；Done Home。',
            entryEn: 'Complete Swap review and authorization to reach its controlled result.',
            route: 'mobile-swap.html',
        },
        {
            id: 'W42',
            title: '兑换历史与提交核查',
            titleEn: 'Swap history and submission status',
            entry: '独立历史视图或Swap内嵌区；无记录不补假记录；uncertain/submitting点Check pending，更新同一记录。',
            entryEn: 'Swap → history. Inspect an operation or refresh its submission status.',
            route: 'mobile-swap.html?view=history',
        },
        {
            id: 'W43',
            title: '交易活动列表',
            titleEn: 'Activity list',
            entry: '独立Activity页头；账户切换；搜索随列表滚动；点击记录/Load older；搜索重置其他筛选保留hideDust。',
            entryEn: 'Activity → search, refresh, load older records or open an operation.',
            route: 'mobile-activity.html',
        },
        {
            id: 'W44',
            title: '活动筛选',
            titleEn: 'Activity filters',
            entry: '点页头Filter；Type/Asset/Quantity选择子界面；方向/比较可取消；隐藏资产排除XLM；Apply清空搜索，Cancel丢草稿，Refresh关闭。',
            entryEn: 'Activity → category, asset, amount and hidden-activity controls.',
            route: 'mobile-activity.html',
        },
        {
            id: 'W45',
            title: '操作详情',
            titleEn: 'Operation details',
            entry: 'Activity行→专属操作字段；可直接使用已声明fixture ID；参与方菜单、Copy hash、Explorer、Refresh；未知ID不回退默认交易。',
            entryEn: 'Activity → an operation. Scenario entries use explicit operation fixtures.',
            route: 'mobile-transaction-details.html?tx=received-usdc',
        },
        {
            id: 'W46',
            title: '通讯录列表',
            titleEn: 'Address book',
            entry: '联系人本地共享；点击行直接编辑。',
            entryEn: 'Settings → Address book. Search names, addresses and Memo types.',
            route: 'mobile-settings-detail.html?view=contacts',
        },
        {
            id: 'W47',
            title: '添加或编辑联系人',
            titleEn: 'Add or edit a contact',
            entry: '保存公开联系人样例；扫描保留名称草稿；分享只展示公开 URI。',
            entryEn: 'Address book → Add contact, or select an existing contact to edit directly.',
            route: 'mobile-settings-detail.html?view=contact-details',
        },
        {
            id: 'W48',
            title: '删除联系人确认',
            titleEn: 'Delete a contact',
            entry: '编辑器内删除确认；删除成功实际更新样例列表。',
            entryEn: 'Contact editor → Delete → Keep or Delete in the inline confirmation.',
            route: 'mobile-settings-detail.html?view=contact-details&contact=contact-exchange',
        },
        {
            id: 'W49',
            title: '联系人二维码扫描',
            titleEn: 'Scan a contact QR code',
            entry: '点击 Scan 打开同一共享扫描组件；自动填入受控公开地址和 Memo。',
            entryEn: 'Contact editor → Scan. Success preserves the name draft and fills public address/Memo.',
            route: 'mobile-settings-detail.html?view=contact-details',
        },
        {
            id: 'W50',
            title: '参与方账户菜单',
            titleEn: 'Participant account menu',
            entry: '点参与方卡片→本地身份/Memo/公开地址；Copy/Share；editable时Add/Edit调用A；Send review只复制分享。',
            entryEn: 'Operation details → participant account → copy, share or contact actions.',
            route: 'mobile-transaction-details.html?tx=received-usdc',
        },
        {
            id: 'DS01',
            title: 'Actions 操作面板',
            titleEn: 'Actions sheet',
            entry: '任一主标签根页面的中央 Actions 按钮；需要已选账户',
            entryEn: 'Any main tab → central Actions button. The sheet preserves the current account context.',
            route: 'mobile-demo-1-1.html?panel=actions',
        },
        {
            id: 'DS02',
            title: 'dApps 目录首页',
            titleEn: 'dApp catalog',
            entry: '底部 dApps 标签；默认 Home 分段',
            entryEn: 'dApps → browse the catalog, search or choose a category.',
            route: 'mobile-dapps.html',
        },
        {
            id: 'DS03',
            title: 'dApps 最近访问及清空确认',
            titleEn: 'Recent dApps and clear confirmation',
            entry: 'dApps → Recent',
            entryEn: 'dApps → Recent → remove one record or confirm clearing the network-scoped list.',
            route: 'mobile-dapps.html?tab=recent',
        },
        {
            id: 'DS04',
            title: '自定义网址输入和网站核对',
            titleEn: 'Custom website and website review',
            entry: 'dApps 顶部地球图标；Recent、扫码链接、Actions 推荐和最近访问也可直达核对步骤',
            entryEn: 'dApps → enter a custom URL, or review the supplied scanned website.',
            route: 'mobile-dapps.html?scannedUrl=https%3A%2F%2Fpublic.example',
        },
        {
            id: 'DS05',
            title: '应用内 dApp 浏览器',
            titleEn: 'In-app dApp browser',
            entry: '目录行、允许的手动 URL 或 FEX 快捷入口',
            entryEn: 'Browse the controlled website; test history, reload and context invalidation.',
            route: 'mobile-dapp-browser.html?url=https%3A%2F%2Forbit.example%2Fswap',
        },
        {
            id: 'DS06',
            title: 'dApp 网站连接菜单与账户切换',
            titleEn: 'Website connection and account menu',
            entry: '浏览器顶部省略号按钮',
            entryEn: 'dApp browser → connection menu → account, network, share or disconnect.',
            route: 'mobile-dapp-browser.html?catalog=orbit',
        },
        {
            id: 'DS07',
            title: 'dApp 公开详情',
            titleEn: 'Public dApp details',
            entry: '目录应用浏览器 → 网站连接菜单 → About this dApp',
            entryEn: 'dApp browser → website details → inspect and refresh public information.',
            route: 'mobile-dapp-browser.html?catalog=orbit',
        },
        {
            id: 'DS08',
            title: '网站账户连接请求',
            titleEn: 'Website account connection request',
            entry: '当前网站请求账户读取，且没有当前可用授权',
            entryEn: 'A website requests account access. Allow once, allow always or cancel.',
            route: 'mobile-dapp-browser.html?request=connect',
        },
        {
            id: 'DS09',
            title: 'dApp 交易签名审阅',
            titleEn: 'Review a dApp transaction',
            entry: '当前网站发起受支持的交易签名或添加发行资产请求',
            entryEn: 'Allow a connection if requested, then inspect the transaction before signing.',
            route: 'mobile-dapp-browser.html?catalog=orbit&request=transaction',
        },
        {
            id: 'DS10',
            title: 'dApp 消息签名审阅',
            titleEn: 'Review a message signature',
            entry: '网站发起受支持消息签名请求',
            entryEn: 'Allow a connection if requested, then review the quoted message to sign.',
            route: 'mobile-dapp-browser.html?catalog=orbit&request=message',
        },
        {
            id: 'DS11',
            title: 'dApp 合约授权审阅',
            titleEn: 'Review contract authorization',
            entry: '网站发起可检查的独立合约授权请求',
            entryEn: 'Allow a connection if requested, then review contract authorization details.',
            route: 'mobile-dapp-browser.html?catalog=orbit&request=authorization',
        },
        {
            id: 'DS12',
            title: 'dApp 签名应用密码',
            titleEn: 'Authorize a dApp signature',
            entry: '交易、消息或合约授权审阅后点击继续',
            entryEn: 'Review the dApp request first, then select Continue to open the App Passphrase prompt.',
            route: 'mobile-dapp-browser.html?catalog=orbit&request=transaction',
        },
        {
            id: 'DS13',
            title: 'dApp 跟踪合约代币确认',
            titleEn: 'Confirm tracking a contract token',
            entry: '网站通过桥发起跟踪合约代币请求',
            entryEn: 'A website asks to track a contract token. Confirm, cancel or inspect an already tracked token.',
            route: 'mobile-dapp-browser.html?catalog=orbit&request=track',
        },
        {
            id: 'DS14',
            title: 'dApp 单次系统通知确认',
            titleEn: 'Confirm a one-time notification',
            entry: 'Android 活跃网站通过允许的桥请求一条系统通知',
            entryEn: 'Android-only request for a single system notification; no actual OS notification is sent.',
            route: 'mobile-dapp-browser.html?request=notification&platform=android',
        },
        {
            id: 'DS15',
            title: '已连接的 dApp',
            titleEn: 'Connected dApps',
            entry: 'Settings > Connected dApps',
            entryEn: 'Settings → Connected dApps → revoke a specific website/account/network grant.',
            route: 'mobile-settings-detail.html?view=connected-dapps&review=connected',
        },
        {
            id: 'DS16',
            title: '设置首页',
            titleEn: 'Settings Home',
            entry: '原生 Settings Home 分组与条件 Lock；锁定直接进入 SessionGate。',
            entryEn: 'Settings root → native menu groups, account count and conditional Lock now.',
            route: 'mobile-settings.html',
        },
        {
            id: 'DS17',
            title: '通用设置',
            titleEn: 'General settings',
            entry: 'Settings → General',
            entryEn: 'Settings → General → edit and save application preferences.',
            route: 'mobile-settings-detail.html?view=general',
        },
        {
            id: 'DS18',
            title: '主题选择',
            titleEn: 'Appearance and theme',
            entry: 'General → Theme',
            entryEn: 'General → Appearance → Light, Dark, System or Image theme → select, preview, apply.',
            route: 'mobile-settings-detail.html?view=appearance',
        },
        {
            id: 'DS19',
            title: '语言选择',
            titleEn: 'Language selection',
            entry: 'General → Language',
            entryEn:
                'General → Language. English, Simplified Chinese and Traditional Chinese contain full native copy.',
            route: 'mobile-settings-detail.html?view=language',
        },
        {
            id: 'DS20',
            title: '高级设置',
            titleEn: 'Advanced settings',
            entry: 'Settings → Advanced',
            entryEn: 'Settings → Advanced → Developer Mode, network details and session information.',
            route: 'mobile-settings-detail.html?view=advanced',
        },
        {
            id: 'DS21',
            title: '开发者模式确认',
            titleEn: 'Developer Mode confirmation',
            entry: 'Advanced → Developer Mode 开关',
            entryEn: 'Advanced → change Developer Mode → warning, fresh authorization and confirmation.',
            route: 'mobile-settings-detail.html?view=advanced',
        },
        {
            id: 'DS22',
            title: '网络设置和节点列表',
            titleEn: 'Network settings and node status',
            entry: 'Advanced → Network；启动阶段也可无返回按钮使用',
            entryEn: 'Settings → Network, or first-use network selection. Inspect managed nodes and status.',
            route: 'mobile-settings-detail.html?view=network',
        },
        {
            id: 'DS23',
            title: '网络和节点切换弹层',
            titleEn: 'Switch network or node',
            entry: 'Home 网络入口；dApp 网站连接菜单 → Switch network',
            entryEn: 'Home → tap the network name to open the shared network/node sheet.',
            route: 'mobile-demo-1-1.html',
        },
        {
            id: 'DS24',
            title: '添加选择和删除节点确认',
            titleEn: 'Add, select or remove a node',
            entry: '网络列表添加、选择或删除操作',
            entryEn: 'Network settings → nodes → add, select or remove a custom endpoint.',
            route: 'mobile-network-nodes.html',
        },
        {
            id: 'DS25',
            title: '隐私设置',
            titleEn: 'Privacy settings',
            entry: 'Settings → Privacy',
            entryEn: 'Settings → Privacy. Token images, account avatars and dApp logos are independent choices.',
            route: 'mobile-settings-detail.html?view=privacy',
        },
        {
            id: 'DS26',
            title: '启用外部账户头像确认',
            titleEn: 'External account avatar consent',
            entry: '尝试开启账户头像，且未接受当前披露版本 2',
            entryEn: 'Privacy → enable external account avatars → review the consent prompt.',
            route: 'mobile-settings-detail.html?view=privacy',
        },
        {
            id: 'DS27',
            title: '会话日志',
            titleEn: 'Session logs',
            entry: 'Advanced 开启 Developer Mode → Session logs',
            entryEn: 'Advanced → Session logs. Developer Mode is required; refresh, download or clear local logs.',
            route: 'mobile-settings-detail.html?view=logs',
        },
        {
            id: 'DS28',
            title: '条款与条件',
            titleEn: 'Terms and conditions',
            entry: 'Settings → Terms & Conditions',
            entryEn: 'Settings → Terms. The current document state does not invent an acceptance action.',
            route: 'mobile-settings-detail.html?view=terms',
        },
        {
            id: 'DS29',
            title: '问题与支持及打开失败页',
            titleEn: 'Support and opening failure',
            entry: 'Settings → Questions & Support',
            entryEn: 'Settings → Support. The fallback page handles an unavailable external website.',
            route: 'mobile-settings-detail.html?view=support',
        },
        {
            id: 'DS30',
            title: '关于 Fresnica',
            titleEn: 'About Fresnica',
            entry: 'Settings → About；Advanced → About',
            entryEn: 'Settings → About. Project, wallet tagline and current network.',
            route: 'mobile-settings-detail.html?view=about',
        },
    ];
    /* REVIEW_DATA_END */
    const hosts = [
        ['mobile-demo-1-1.html', 'Wallet Home', '钱包首页', 'mobile-demo-1-1.html'],
        ['mobile-asset-details.html', 'Asset details', '资产详情', 'mobile-asset-details.html?asset=xlm'],
        ['mobile-manage-assets.html', 'Manage assets', '管理资产', 'mobile-manage-assets.html'],
        ['mobile-send.html', 'Send', '发送', 'mobile-send.html'],
        ['mobile-receive.html', 'Receive', '收款', 'mobile-receive.html'],
        ['mobile-request.html', 'Payment request', '收款请求', 'mobile-request.html'],
        ['mobile-swap.html', 'Swap', '兑换', 'mobile-swap.html'],
        ['mobile-markets.html', 'SDEX markets', 'SDEX 市场', 'mobile-markets.html'],
        ['mobile-activity.html', 'Activity', '活动', 'mobile-activity.html'],
        ['mobile-transaction-details.html', 'Operation details', '操作详情', 'mobile-transaction-details.html'],
        ['mobile-dapps.html', 'dApp catalog', 'dApps 目录', 'mobile-dapps.html'],
        ['mobile-dapp-browser.html', 'dApp browser', 'dApp 浏览器', 'mobile-dapp-browser.html?catalog=orbit'],
        ['mobile-settings.html', 'Settings', '设置首页', 'mobile-settings.html'],
        [
            'mobile-settings-detail.html',
            'Settings & account flows',
            '设置与账户流程',
            'mobile-settings-detail.html?view=accounts',
        ],
        ['mobile-network-nodes.html', 'Network nodes', '网络节点', 'mobile-network-nodes.html'],
    ];
    const widths = [320, 360, 390, 393, 430, 768, 1280];
    const query = new URLSearchParams(location.search),
        frame = document.querySelector('#review-frame'),
        wrap = document.querySelector('#review-frame-wrap');
    let width = widths.includes(Number(query.get('width'))) ? Number(query.get('width')) : 390;
    let theme = query.get('theme') || S.settings().themeMode || 'light';
    if (!['light', 'dark'].includes(theme))
        theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    let selectedId = query.get('entry') || '',
        route = query.get('route') || 'mobile-demo-1-1.html',
        observer = null,
        measuring = null;
    const copy = {
        title: ['Interface Flow 1.1 · Responsive review', '界面流程1.1 · 响应式验收台'],
        index: ['Back to page index', '返回页面索引'],
        host: ['Page host', '页面宿主'],
        state: ['Page / conditional state', '页面 / 条件状态'],
        open: ['Open full page ↗', '打开完整页面 ↗'],
        width: ['Actual viewport width', '实际视口宽度'],
        light: ['Light', '浅色'],
        dark: ['Dark', '深色'],
        explanation: [
            'The iframe uses the selected pixel width and a fixed 900 px height. No scaling or rewriting is applied. The original gallery shell is shown by default. For phone-only viewing, manually click the existing Fullscreen preview button inside the frame.',
            'iframe 使用所选真实像素宽度和固定 900 px 高度，不缩放、不改写手机页面。默认保留原有展示外壳；需要仅手机时，请在画面内手动点击现有“全屏预览”按钮。',
        ],
        measure: ['Measure again', '重新测量'],
        notice: [
            'Same-origin pages with controlled public samples. No real keys, signing or transactions. Horizontal overflow is measured from the document inside the iframe.',
            '同源页面与受控公开样例；不生成真实密钥，不进行真实签名或交易。横向溢出读数来自 iframe 内文档的实际尺寸。',
        ],
        loading: ['Loading the page…', '正在加载页面…'],
        viewport: ['Viewport', '实际视口'],
        document: ['Document', '文档宽度'],
        overflow: ['Horizontal overflow', '横向溢出'],
        noOverflow: ['No horizontal overflow', '无横向溢出'],
        unavailable: ['This document cannot be measured.', '当前文档无法测量。'],
        default: ['Default screen', '默认页面'],
        actual: ['Current route', '当前路由'],
    };
    const text = (key) => copy[key]?.[I.locale().startsWith('zh') ? 1 : 0] || key;
    const local = (en, zh) => (I.locale().startsWith('zh') ? zh : en);
    const esc = (value) =>
        String(value ?? '').replace(
            /[&<>"']/g,
            (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
        );
    const safeRoute = (value) => {
        try {
            const url = new URL(value, location.href);
            return url.origin === location.origin &&
                url.pathname.startsWith(new URL('./', location.href).pathname) &&
                hosts.some(([file]) => url.pathname.split('/').pop() === file)
                ? url.pathname.split('/').pop() + url.search + url.hash
                : null;
        } catch {
            return null;
        }
    };
    if (!query.has('route') && selectedId && entries.some((entry) => entry.id === selectedId))
        route = entries.find((entry) => entry.id === selectedId).route;
    route = safeRoute(route) || hosts[0][3];
    const hostFile = () => route.split('?')[0].split('#')[0];
    function fullUrl() {
        const url = new URL(route, location.href);
        if (selectedId) url.searchParams.set('audit', selectedId);
        url.searchParams.set('lang', I.chosenLocale());
        url.searchParams.set('theme', theme);
        url.searchParams.set('quick', new URLSearchParams(location.search).get('quick') === '0' ? '0' : '1');
        return url;
    }
    function saveUrl() {
        const url = new URL(location.href);
        url.searchParams.set('width', String(width));
        url.searchParams.set('route', route);
        url.searchParams.set('lang', I.chosenLocale());
        url.searchParams.set('theme', theme);
        if (selectedId) url.searchParams.set('entry', selectedId);
        else url.searchParams.delete('entry');
        history.replaceState(null, '', url.href);
        const index = new URL('./index.html', location.href);
        index.searchParams.set('lang', I.chosenLocale());
        index.searchParams.set('theme', theme);
        index.searchParams.set('quick', url.searchParams.get('quick') === '0' ? '0' : '1');
        document.querySelector('#review-index-link').href = index.href;
    }
    function renderControls() {
        document.documentElement.dataset.reviewTheme = theme;
        document.documentElement.lang = I.locale() === 'zh' ? 'zh-CN' : I.locale();
        document.title = 'Fresnica — ' + text('title');
        document.querySelectorAll('[data-review-copy]').forEach((node) => {
            node.textContent = text(node.dataset.reviewCopy);
        });
        document.querySelector('#review-host').innerHTML = hosts
            .map(
                ([file, en, zh]) =>
                    '<option value="' +
                    file +
                    '"' +
                    (file === hostFile() ? ' selected' : '') +
                    '>' +
                    esc(local(en, zh)) +
                    '</option>'
            )
            .join('');
        document.querySelector('#review-state').innerHTML =
            '<option value="">' +
            esc(text('default')) +
            '</option>' +
            entries
                .filter((entry) => entry.route.split('?')[0] === hostFile())
                .map(
                    (entry) =>
                        '<option value="' +
                        esc(entry.id) +
                        '"' +
                        (entry.id === selectedId ? ' selected' : '') +
                        '>' +
                        esc(entry.id + ' · ' + local(entry.titleEn, entry.title)) +
                        '</option>'
                )
                .join('');
        document.querySelectorAll('[data-review-width]').forEach((button) => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.reviewWidth) === width));
        });
        document.querySelectorAll('[data-review-language]').forEach((button) => {
            button.setAttribute(
                'aria-pressed',
                String((I.locale().startsWith('zh') ? 'zh' : 'en') === button.dataset.reviewLanguage)
            );
        });
        document.querySelectorAll('button[data-review-theme]').forEach((button) => {
            button.setAttribute('aria-pressed', String(theme === button.dataset.reviewTheme));
        });
        const selected = entries.find((entry) => entry.id === selectedId);
        document.querySelector('#review-entry-hint').textContent = selected
            ? selected.id + ' · ' + local(selected.entryEn, selected.entry)
            : '';
        document.querySelector('#review-open-page').href = fullUrl().href;
        saveUrl();
    }
    function measure() {
        const target = document.querySelector('#review-metrics');
        try {
            const view = frame.contentWindow,
                doc = frame.contentDocument;
            if (!view || !doc?.documentElement || view.location.href === 'about:blank') {
                target.textContent = text('loading');
                return null;
            }
            const actualWidth = view.innerWidth,
                height = view.innerHeight,
                clientWidth = doc.documentElement.clientWidth || actualWidth;
            const scrollWidth = Math.max(doc.documentElement.scrollWidth, doc.body?.scrollWidth || 0);
            const overflow = Math.max(0, scrollWidth - clientWidth);
            target.innerHTML =
                '<span>' +
                esc(text('viewport')) +
                ' <b>' +
                actualWidth +
                ' × ' +
                height +
                ' px</b></span><span>' +
                esc(text('document')) +
                ' ' +
                scrollWidth +
                ' px</span><strong class="' +
                (overflow > 1 ? 'is-overflow' : '') +
                '">' +
                esc(overflow > 1 ? text('overflow') + ' +' + overflow + ' px' : text('noOverflow')) +
                '</strong>';
            target.dataset.viewportWidth = String(actualWidth);
            target.dataset.scrollWidth = String(scrollWidth);
            target.dataset.overflow = String(overflow);
            const current = safeRoute(view.location.href);
            if (current) {
                const url = new URL(current, location.href);
                if (route !== current) {
                    route = current;
                    const audit = url.searchParams.get('audit') || '';
                    if (audit !== selectedId) {
                        selectedId = entries.some((entry) => entry.id === audit) ? audit : '';
                        renderControls();
                    } else saveUrl();
                }
                document.querySelector('#review-open-page').href = url.href;
                document.querySelector('#review-current-route').textContent = text('actual') + ': ' + current;
            }
            return {
                requestedWidth: width,
                actualWidth,
                height,
                clientWidth,
                scrollWidth,
                horizontalOverflow: overflow,
            };
        } catch {
            target.textContent = text('unavailable');
            return null;
        }
    }
    const scheduleMeasure = () => {
        clearTimeout(measuring);
        measuring = setTimeout(measure, 120);
    };
    function setWidth(value) {
        if (!widths.includes(Number(value))) return;
        width = Number(value);
        frame.width = String(width);
        frame.style.width = width + 'px';
        wrap.style.width = width + 'px';
        frame.height = '900';
        frame.style.height = '900px';
        document.querySelectorAll('[data-review-width]').forEach((button) => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.reviewWidth) === width));
        });
        saveUrl();
        scheduleMeasure();
    }
    function preserveDisplayedRoute() {
        try {
            route = safeRoute(frame.contentWindow.location.href) || route;
        } catch {
            // Keep the last known local route if a document is still loading.
        }
    }
    function load() {
        observer?.disconnect();
        document.querySelector('#review-metrics').textContent = text('loading');
        renderControls();
        frame.src = fullUrl().href;
    }
    frame.addEventListener('load', () => {
        observer?.disconnect();
        scheduleMeasure();
        try {
            const doc = frame.contentDocument;
            if (window.ResizeObserver && doc?.documentElement) {
                observer = new ResizeObserver(scheduleMeasure);
                observer.observe(doc.documentElement);
                if (doc.body) observer.observe(doc.body);
            }
            doc?.fonts?.ready.then(scheduleMeasure);
        } catch {
            /* The visible status explains an unavailable document. */
        }
    });
    document.querySelector('#review-host').addEventListener('change', (event) => {
        selectedId = '';
        route = hosts.find(([file]) => file === event.target.value)[3];
        load();
    });
    document.querySelector('#review-state').addEventListener('change', (event) => {
        selectedId = event.target.value;
        route = selectedId
            ? entries.find((entry) => entry.id === selectedId).route
            : hosts.find(([file]) => file === hostFile())[3];
        load();
    });
    document
        .querySelectorAll('[data-review-width]')
        .forEach((button) => button.addEventListener('click', () => setWidth(Number(button.dataset.reviewWidth))));
    document
        .querySelectorAll('[data-review-language]')
        .forEach((button) => button.addEventListener('click', () => I.setLocale(button.dataset.reviewLanguage)));
    document.querySelectorAll('button[data-review-theme]').forEach((button) =>
        button.addEventListener('click', () => {
            preserveDisplayedRoute();
            theme = button.dataset.reviewTheme;
            S.saveSettings({ themeMode: theme });
            load();
        })
    );
    document.querySelector('#review-measure').addEventListener('click', measure);
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        preserveDisplayedRoute();
        load();
    });
    // Start with the existing gallery shell; users can switch it manually inside the frame.
    try {
        sessionStorage.setItem('fresnica-flow-20261130:immersive', '0');
    } catch {
        /* The gallery remains usable without preference persistence. */
    }
    window.FresnicaResponsiveReview = Object.freeze({
        measure,
        setWidth,
        hosts: () => hosts.map(([file]) => file),
        current: () => ({ width, route, entry: selectedId, theme, locale: I.chosenLocale() }),
    });
    renderControls();
    setWidth(width);
    load();
})();
