/* Inspection index. Links and examples come from implemented coverage records. */
(() => {
    const I = window.FresnicaI18n,
        S = window.FresnicaPreviewState;
    if (!I || !S) return;
    /* COVERAGE_DATA_START */
    const records = [
        {
            id: 'RT01',
            group: 'start',
            title: '启动加载与启动错误',
            titleEn: 'Startup loading and errors',
            entry: '根分流优先级：锁定、待备份、网络确认、首次/主界面。',
            entryEn: 'Cold start. Try loading, error, locked, pending backup or the complete first-use flow.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?scenario=startup-loading',
            examples: [
                { label: '启动错误', labelEn: 'Startup error', route: 'mobile-demo-1-1.html?scenario=startup-error' },
                {
                    label: '首次完整流程',
                    labelEn: 'First use',
                    route: 'mobile-demo-1-1.html?scenario=first-use&start=1',
                },
                { label: '锁定', labelEn: 'Locked', route: 'mobile-demo-1-1.html?scenario=locked' },
                { label: '待备份', labelEn: 'Pending backup', route: 'mobile-demo-1-1.html?scenario=pending-backup' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'RT02',
            group: 'start',
            title: '当前网络没有可见账户',
            titleEn: 'No visible accounts on this network',
            entry: '独立账户样例分区；正常主分区保留。Classic 随当前网络投影，空场景只保留其他网络 Contract。',
            entryEn:
                'An isolated empty-network sample opens Settings first; Home and Activity have explicit empty states.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?scenario=empty-network&start=1',
            examples: [
                {
                    label: 'Home 空网络',
                    labelEn: 'Empty network',
                    route: 'mobile-demo-1-1.html?scenario=empty-network&start=1&tab=home',
                },
                {
                    label: 'Activity 空网络',
                    labelEn: 'Empty network',
                    route: 'mobile-activity.html?scenario=empty-network&start=1&tab=activity',
                },
                { label: 'dApps 可浏览', labelEn: 'Empty network', route: 'mobile-dapps.html?scenario=empty-network' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS01',
            group: 'start',
            title: '首次使用方式选择',
            titleEn: 'First-use method selection',
            entry: '首次使用选择四种方式；首次完整链从 RT01 先确认网络。',
            entryEn: 'First use → create, recovery phrase, Stellar secret, or watch-only account.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=add-account&context=first',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS02',
            group: 'start',
            title: '首次创建钱包表单',
            titleEn: 'Create your first wallet',
            entry: '输入可空名称与新口令/确认；提交后保存待备份的样例账户。',
            entryEn: 'Optional label → new App Passphrase and confirmation → 12-word backup.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-create&context=first',
            examples: [
                {
                    label: 'wrong-passphrase',
                    labelEn: 'wrong-passphrase',
                    route: 'mobile-settings-detail.html?view=account-create&context=first&scenario=wrong-passphrase',
                },
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=account-create&context=first&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS03',
            group: 'start',
            title: '首次导入助记词表单',
            titleEn: 'Import a recovery phrase for first use',
            entry: '首次助记词导入不显示高级选项；样例提交直接回 Home。',
            entryEn: 'Enter the sample phrase and a new App Passphrase. First use has no advanced import fields.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-import-phrase&context=first',
            examples: [
                {
                    label: 'invalid-material',
                    labelEn: 'invalid-material',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=first&scenario=invalid-material',
                },
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=first&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS04',
            group: 'start',
            title: '首次导入 Stellar 私钥表单',
            titleEn: 'Import a Stellar secret for first use',
            entry: '使用受控私钥标记演示导入；不保存输入。',
            entryEn: 'Enter the controlled secret marker and a new App Passphrase; completion returns to Home.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-import-secret&context=first',
            examples: [
                {
                    label: 'invalid-material',
                    labelEn: 'invalid-material',
                    route: 'mobile-settings-detail.html?view=account-import-secret&context=first&scenario=invalid-material',
                },
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=account-import-secret&context=first&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS05',
            group: 'start',
            title: '首次添加只读账户',
            titleEn: 'Add a watch-only account for first use',
            entry: '公开 G/C 地址校验；不出现应用口令。',
            entryEn: 'Enter a public G/C address. No App Passphrase or recovery phrase is required.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-watch-only&context=first',
            examples: [
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=account-watch-only&context=first&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS06',
            group: 'start',
            title: '首次创建后的助记词备份',
            titleEn: 'Back up a new recovery phrase',
            entry: '查看固定 12 项无效 BIP39 标签；进入 3 词验证。',
            entryEn: 'The backup state after creation. Start verification or test leaving and resuming the flow.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-backup&context=first',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS07',
            group: 'start',
            title: '助记词指定词位验证',
            titleEn: 'Verify three word positions',
            entry: '手动输入指定词位；Show phrase 清空答案；成功清除输入并回来源。',
            entryEn: 'Enter the three requested words. Show phrase clears answers and returns to the full phrase.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-backup-verify&context=first',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS08',
            group: 'start',
            title: '中断后的待备份恢复',
            titleEn: 'Resume a pending backup',
            entry: '已经保存为 pending 的账户重新输入口令后继续同一短语；无返回/取消。',
            entryEn: 'Enter a fresh App Passphrase to resume the same protected backup.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-backup-pending',
            examples: [
                {
                    label: 'wrong-passphrase',
                    labelEn: 'wrong-passphrase',
                    route: 'mobile-settings-detail.html?view=account-backup-pending&scenario=wrong-passphrase',
                },
                {
                    label: 'system-auth-repair',
                    labelEn: 'system-auth-repair',
                    route: 'mobile-settings-detail.html?view=account-backup-pending&scenario=system-auth-repair',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS09',
            group: 'start',
            title: '应用锁定与解锁',
            titleEn: 'Lock and unlock the app',
            entry: '点击解锁返回原页面。',
            entryEn: 'Tap Unlock to return to the prior screen.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=lock',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS10',
            group: 'accounts',
            title: '账户切换弹层',
            titleEn: 'Switch accounts',
            entry: '点击 Home 账户名称打开共享选择器；选择写入当前账户。',
            entryEn: 'Home → tap the current account name to open the account picker.',
            kind: 'sheet',
            route: 'mobile-demo-1-1.html?picker=account',
            examples: [
                {
                    label: '切换失败',
                    labelEn: 'Switch failed',
                    route: 'mobile-demo-1-1.html?picker=account&selection=error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS11',
            group: 'accounts',
            title: '账户列表',
            titleEn: 'Account list',
            entry: '查看账户列表、复制地址或打开账户详情。',
            entryEn: 'Settings → Accounts. Copy an address or open an account.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=accounts',
            examples: [
                {
                    label: 'copy-error',
                    labelEn: 'copy-error',
                    route: 'mobile-settings-detail.html?view=accounts&scenario=copy-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS12',
            group: 'accounts',
            title: '账户详情与本地管理',
            titleEn: 'Account details and local management',
            entry: '重命名、复制、隐藏、恢复、删除；Send/Manage assets 先同步账户再跳钱包组。',
            entryEn: 'Account details → Send, Manage assets, recovery material and local account actions.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=account-details&account=demo-1',
            examples: [
                {
                    label: 'visibility-error',
                    labelEn: 'visibility-error',
                    route: 'mobile-settings-detail.html?view=account-details&account=demo-1&scenario=visibility-error',
                },
                {
                    label: 'copy-error',
                    labelEn: 'copy-error',
                    route: 'mobile-settings-detail.html?view=account-details&account=demo-1&scenario=copy-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS13',
            group: 'accounts',
            title: '账户重命名',
            titleEn: 'Edit an account label',
            entry: '点击 Rename 打开弹层；空名称可保存。',
            entryEn: 'Account details → Edit label. The label may be empty.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-details&account=demo-1',
            examples: [
                {
                    label: 'rename-error',
                    labelEn: 'rename-error',
                    route: 'mobile-settings-detail.html?view=account-details&account=demo-1&scenario=rename-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS14',
            group: 'accounts',
            title: '删除本地账户确认',
            titleEn: 'Delete a local account record',
            entry: '点击 Remove；仅本地删除。最后本地账户允许删除；有其他全隐藏账户时阻止。',
            entryEn: 'Account details → Delete from this device → confirm or keep the record.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-details&account=demo-1',
            examples: [
                {
                    label: 'pending-transaction',
                    labelEn: 'pending-transaction',
                    route: 'mobile-settings-detail.html?view=account-details&account=demo-1&scenario=pending-transaction',
                },
                {
                    label: 'delete-error',
                    labelEn: 'delete-error',
                    route: 'mobile-settings-detail.html?view=account-details&account=demo-1&scenario=delete-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS15',
            group: 'accounts',
            title: '已有钱包的添加方式',
            titleEn: 'Choose how to add an account',
            entry: '已有钱包五个直接入口；无合格助记词来源时 HD 禁用。',
            entryEn: 'Settings → Accounts → Add account. HD derivation requires a suitable recovery source.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=add-account&context=add',
            examples: [
                {
                    label: 'no-source',
                    labelEn: 'no-source',
                    route: 'mobile-settings-detail.html?view=add-account&context=add&scenario=no-source',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS16',
            group: 'accounts',
            title: '已有钱包创建附加账户',
            titleEn: 'Create an additional account',
            entry: '已有保护使用当前口令；没有保护时设置新口令和确认。',
            entryEn:
                'Enter an optional label and current App Passphrase, or set a new one when no protected signer exists.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-create&context=add',
            examples: [
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=account-create&context=add&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS17',
            group: 'accounts',
            title: '附加账户的助记词备份',
            titleEn: 'Back up an additional account',
            entry: '附加账户创建后固定短语备份；默认选择失败回 pending。',
            entryEn: 'Additional account backup → three-word verification → return to Home or Accounts.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-backup&context=add',
            examples: [
                {
                    label: 'backup-default-error',
                    labelEn: 'backup-default-error',
                    route: 'mobile-settings-detail.html?view=account-backup&context=add&scenario=backup-default-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS18',
            group: 'accounts',
            title: '已有钱包导入助记词',
            titleEn: 'Import a recovery phrase',
            entry: '校验索引与材料输入；导入样例直接回来源，不再备份。',
            entryEn:
                'Import with optional mnemonic passphrase, index and language; complete without a new backup step.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-import-phrase&context=add',
            examples: [
                {
                    label: 'wrong-passphrase',
                    labelEn: 'wrong-passphrase',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=add&scenario=wrong-passphrase',
                },
                {
                    label: 'invalid-material',
                    labelEn: 'invalid-material',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=add&scenario=invalid-material',
                },
                {
                    label: 'account-exists',
                    labelEn: 'account-exists',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=add&scenario=account-exists',
                },
                {
                    label: 'account-hidden',
                    labelEn: 'account-hidden',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=add&scenario=account-hidden',
                },
                {
                    label: 'protected-missing',
                    labelEn: 'protected-missing',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=add&scenario=protected-missing',
                },
                {
                    label: 'default-error',
                    labelEn: 'default-error',
                    route: 'mobile-settings-detail.html?view=account-import-phrase&context=add&scenario=default-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS19',
            group: 'accounts',
            title: '已有钱包导入 Stellar 私钥',
            titleEn: 'Import a Stellar secret',
            entry: 'Stellar secret 样例导入；不存储真实私钥。',
            entryEn:
                'Import the controlled secret marker; authenticate with the current App Passphrase when applicable.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-import-secret&context=add',
            examples: [
                {
                    label: 'wrong-passphrase',
                    labelEn: 'wrong-passphrase',
                    route: 'mobile-settings-detail.html?view=account-import-secret&context=add&scenario=wrong-passphrase',
                },
                {
                    label: 'invalid-material',
                    labelEn: 'invalid-material',
                    route: 'mobile-settings-detail.html?view=account-import-secret&context=add&scenario=invalid-material',
                },
                {
                    label: 'account-exists',
                    labelEn: 'account-exists',
                    route: 'mobile-settings-detail.html?view=account-import-secret&context=add&scenario=account-exists',
                },
                {
                    label: 'default-error',
                    labelEn: 'default-error',
                    route: 'mobile-settings-detail.html?view=account-import-secret&context=add&scenario=default-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS20',
            group: 'accounts',
            title: '从已有助记词派生账户',
            titleEn: 'Derive from an existing recovery source',
            entry: '选已有助记词来源和索引，验证当前口令，更新样例账户。',
            entryEn: 'Choose a recovery source and index. The HD path updates with the index.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-hd&context=add',
            examples: [
                {
                    label: 'no-source',
                    labelEn: 'no-source',
                    route: 'mobile-settings-detail.html?view=account-hd&context=add&scenario=no-source',
                },
                {
                    label: 'source-unavailable',
                    labelEn: 'source-unavailable',
                    route: 'mobile-settings-detail.html?view=account-hd&context=add&scenario=source-unavailable',
                },
                {
                    label: 'account-exists',
                    labelEn: 'account-exists',
                    route: 'mobile-settings-detail.html?view=account-hd&context=add&scenario=account-exists',
                },
                {
                    label: 'account-hidden',
                    labelEn: 'account-hidden',
                    route: 'mobile-settings-detail.html?view=account-hd&context=add&scenario=account-hidden',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS21',
            group: 'accounts',
            title: '已有钱包添加只读账户',
            titleEn: 'Add a watch-only account',
            entry: '添加只读账户不要求口令，成功不主动切换当前账户。',
            entryEn: 'Add a public G/C address without a passphrase. The current account is not explicitly switched.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=account-watch-only&context=add',
            examples: [
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=account-watch-only&context=add&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS22',
            group: 'accounts',
            title: '安全设置',
            titleEn: 'Security settings',
            entry: '安全偏好为本地样例；生物识别仅 app 解锁，敏感操作仍需口令。',
            entryEn:
                'Edit biometric unlock and timeout preferences; sensitive changes still use a fresh App Passphrase.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=security',
            examples: [
                {
                    label: 'security-unavailable',
                    labelEn: 'security-unavailable',
                    route: 'mobile-settings-detail.html?view=security&scenario=security-unavailable',
                },
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=security&scenario=save-error',
                },
                {
                    label: 'developer',
                    labelEn: 'developer',
                    route: 'mobile-settings-detail.html?view=security&scenario=developer',
                },
                {
                    label: 'iOS 无截屏设置',
                    labelEn: 'Security',
                    route: 'mobile-settings-detail.html?view=security&platform=ios',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS23',
            group: 'accounts',
            title: '允许截屏风险确认',
            titleEn: 'Allow screenshot capture confirmation',
            entry: '点击截屏保护开关；确认只改草稿，仍需 Save。',
            entryEn: 'With Developer Mode enabled on Android, disable screenshot protection to open the warning.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=security&scenario=developer',
            examples: [
                {
                    label: 'developer',
                    labelEn: 'developer',
                    route: 'mobile-settings-detail.html?view=security&scenario=developer',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS24',
            group: 'accounts',
            title: '恢复材料查看与复制',
            titleEn: 'Reveal and copy recovery material',
            entry: '来源共用 renderer；切换签名器、失焦/背景/离开或到期清除材料。',
            entryEn: 'Authenticate to reveal sample recovery material. Hide, signer changes and expiry clear it.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=recovery&account=demo-1',
            examples: [
                {
                    label: 'multiple-signers',
                    labelEn: 'multiple-signers',
                    route: 'mobile-settings-detail.html?view=recovery&account=demo-1&scenario=multiple-signers',
                },
                {
                    label: 'recovery-unavailable',
                    labelEn: 'recovery-unavailable',
                    route: 'mobile-settings-detail.html?view=recovery&account=demo-1&scenario=recovery-unavailable',
                },
                {
                    label: 'recovery-error',
                    labelEn: 'recovery-error',
                    route: 'mobile-settings-detail.html?view=recovery&account=demo-1&scenario=recovery-error',
                },
                {
                    label: 'copy-error',
                    labelEn: 'copy-error',
                    route: 'mobile-settings-detail.html?view=recovery&account=demo-1&scenario=copy-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'AS25',
            group: 'accounts',
            title: '修改应用口令',
            titleEn: 'Change the App Passphrase',
            entry: '修改样例保护流程；成功到 Settings 锁屏。',
            entryEn: 'Current → new → confirm. Successful completion returns to locked Settings.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=passphrase',
            examples: [
                {
                    label: 'change-error',
                    labelEn: 'change-error',
                    route: 'mobile-settings-detail.html?view=passphrase&scenario=change-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W01',
            group: 'assets',
            title: '钱包首页',
            titleEn: 'Wallet Home',
            entry: '账户摘要切换账户；Send/Swap/Receive；XLM身份开详情、金额切主网法币；分类、Orders、Add asset。',
            entryEn: 'Home → account, Send, Swap, Receive, asset category, Orders and Add asset.',
            kind: 'page',
            route: 'mobile-demo-1-1.html',
            examples: [
                {
                    label: '新钱包（未入金）',
                    labelEn: 'New wallet (unfunded)',
                    route: 'mobile-demo-1-1.html?scenario=new-wallet',
                },
                { label: '有资产', labelEn: 'With assets', route: 'mobile-demo-1-1.html?scenario=funded-wallet' },
                { label: '只读', labelEn: 'Readonly', route: 'mobile-demo-1-1.html?scenario=readonly' },
                { label: '余额待刷新', labelEn: 'Cached balances', route: 'mobile-demo-1-1.html?scenario=stale' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W02',
            group: 'assets',
            title: '未激活账户提示',
            titleEn: 'Inactive account',
            entry: 'Home显示未激活；切Testnet后可点Friendbot，本地过程有funding/error；刷新回正常状态。',
            entryEn: 'Home shows the inactive account state. Testnet exposes the controlled Friendbot action.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?scenario=inactive',
            examples: [
                {
                    label: '缓存未激活',
                    labelEn: 'Inactive cached',
                    route: 'mobile-demo-1-1.html?scenario=inactive-cached',
                },
                {
                    label: 'Friendbot失败（先选Testnet）',
                    labelEn: 'Friendbot error',
                    route: 'mobile-demo-1-1.html?scenario=friendbot-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W03',
            group: 'assets',
            title: '资产分类选择',
            titleEn: 'Choose an asset category',
            entry: '点击资产分类标题，选择Assets/Claimable/Liquidity pools/Contract assets；选择关闭。',
            entryEn: 'Home → tap the asset category heading, then choose a category.',
            kind: 'state',
            route: 'mobile-demo-1-1.html',
            examples: [
                { label: '分类无服务', labelEn: 'Unavailable', route: 'mobile-demo-1-1.html?scenario=unavailable' },
                {
                    label: '尚未发现待领取记录',
                    labelEn: 'Claimable undiscovered',
                    route: 'mobile-demo-1-1.html?scenario=claimable-undiscovered',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W04',
            group: 'assets',
            title: 'XLM 余额与储备详情',
            titleEn: 'XLM balance and reserve details',
            entry: '页面载入即打开原生语义formSheet；身份与金额分开；储备明细直接展开；Refresh保留资产路由。',
            entryEn: 'Open XLM details; inspect balance, liabilities, reserve and spendable amounts.',
            kind: 'state',
            route: 'mobile-asset-details.html?asset=xlm',
            examples: [
                {
                    label: '储备明细尚不可用',
                    labelEn: 'Reserve unavailable',
                    route: 'mobile-asset-details.html?asset=xlm&scenario=reserve-unavailable',
                },
                { label: '只读', labelEn: 'Readonly', route: 'mobile-asset-details.html?asset=xlm&scenario=readonly' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W05',
            group: 'assets',
            title: '发行资产详情',
            titleEn: 'Issued asset details',
            entry: '查看完整发行方/限额/容量/负债/授权；首次Copy issuer先警告；Send预选资产；零余额资产才能Remove。',
            entryEn: 'Open an issued asset; inspect identity, balance, trustline and available actions.',
            kind: 'state',
            route: 'mobile-asset-details.html?asset=usdc',
            examples: [
                {
                    label: '陈旧禁用交易',
                    labelEn: 'Stale',
                    route: 'mobile-asset-details.html?asset=usdc&scenario=stale',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W06',
            group: 'assets',
            title: '通用资产选择',
            titleEn: 'Choose an asset',
            entry: '在Send/Swap/Order点资产选择；搜索代码或发行方、清除、选择或Cancel。',
            entryEn: 'Send or Swap → tap the asset selector.',
            kind: 'sheet',
            route: 'mobile-send.html?reviewSurface=W06',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W07',
            group: 'assets',
            title: '添加资产目录',
            titleEn: 'Add an asset from the catalog',
            entry: '点Add asset；勾选三个原生目录来源、搜索、选中EURC；明确点Add and sign才进入独立审阅。',
            entryEn: 'Home → Add asset → browse or search the catalog.',
            kind: 'sheet',
            route: 'mobile-demo-1-1.html',
            examples: [
                {
                    label: '目录加载中',
                    labelEn: 'Catalog loading',
                    route: 'mobile-demo-1-1.html?scenario=catalog-loading',
                },
                {
                    label: '部分源失败',
                    labelEn: 'Partial catalog',
                    route: 'mobile-demo-1-1.html?scenario=partial-catalog',
                },
                {
                    label: '目录失败重试',
                    labelEn: 'Catalog error',
                    route: 'mobile-demo-1-1.html?scenario=catalog-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W08',
            group: 'assets',
            title: '手动添加资产',
            titleEn: 'Add an asset manually',
            entry: '点Add asset默认Manual；输入域名/HTTPS、Load回填本地资产；或直接输入Code/Issuer，再Add and sign。',
            entryEn: 'Home → Add asset → manual entry by asset code and issuer or public URL.',
            kind: 'sheet',
            route: 'mobile-demo-1-1.html?scenario=no-catalog',
            examples: [
                {
                    label: '手动URL错误',
                    labelEn: 'Manual url error',
                    route: 'mobile-demo-1-1.html?scenario=manual-url-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W09',
            group: 'assets',
            title: '管理资产',
            titleEn: 'Manage assets',
            entry: '从账户详情或直接入口进入；展示当前账户授信线，Add/Set limit/Remove。',
            entryEn: 'Account details → Manage assets. Trustline actions stay in this host.',
            kind: 'page',
            route: 'mobile-manage-assets.html',
            examples: [
                {
                    label: '无发行资产',
                    labelEn: 'Empty assets',
                    route: 'mobile-manage-assets.html?scenario=empty-assets',
                },
                { label: '只读', labelEn: 'Readonly', route: 'mobile-manage-assets.html?scenario=readonly' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W10',
            group: 'assets',
            title: '设置授信线限额',
            titleEn: 'Set a trustline limit',
            entry: '点USDC Set limit；新限额Review，Cancel收起；低于余额与买入承诺显示错误。',
            entryEn: 'Manage assets → choose a trustline → set the new limit.',
            kind: 'state',
            route: 'mobile-manage-assets.html',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W11',
            group: 'assets',
            title: '授信线变更审查',
            titleEn: 'Review a trustline change',
            entry: '等待准备；核对变更事实；当前页输入口令后滑动；返回按管理列表或外部入口处理。',
            entryEn: 'Add, remove or change a trustline → Review → authorize when available.',
            kind: 'state',
            route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS',
            examples: [
                {
                    label: '口令错误',
                    labelEn: 'Wrong passphrase',
                    route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS&scenario=wrong-passphrase',
                },
                {
                    label: '准备失败',
                    labelEn: 'Trustline prepare error',
                    route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS&scenario=trustline-prepare-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W12',
            group: 'assets',
            title: '授信线变更结果',
            titleEn: 'Trustline change result',
            entry: '完成W11；结果显示状态专属文案及哈希/ledger/result code；Done回Home。',
            entryEn: 'Complete the trustline review and authorization to reach the controlled result.',
            kind: 'state',
            route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS',
            examples: [
                {
                    label: '不确定（完成审阅）',
                    labelEn: 'Uncertain',
                    route: 'mobile-manage-assets.html?action=add&asset=EURC&issuer=GBWH3DU7WDA5FY7UAULCOOCJLJVXZDM6V7ANDYXTAQKSMN2ILFVHWIBS&scenario=uncertain',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W13',
            group: 'assets',
            title: '待领取资产列表',
            titleEn: 'Claimable balances',
            entry: '安全项直接显示；可疑默认展开；Spam默认折叠，超过20条View more；点行详情。',
            entryEn: 'Home → asset category → Claimable balances.',
            kind: 'page',
            route: 'mobile-demo-1-1.html?category=claimable',
            examples: [
                {
                    label: '空列表',
                    labelEn: 'Claimable empty',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=claimable-empty',
                },
                {
                    label: '陈旧',
                    labelEn: 'Claimable stale',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=claimable-stale',
                },
                {
                    label: '超过20条垃圾',
                    labelEn: 'Spam many',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=spam-many',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W14',
            group: 'assets',
            title: '待领取余额详情',
            titleEn: 'Claimable balance details',
            entry: '点USDC/锁定XLM/可疑EURC；展开More details；可疑Mark spam或Spam Restore；符合条件点Claim。',
            entryEn: 'Claimable balances → select a balance to inspect claimants and conditions.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?category=claimable',
            examples: [
                {
                    label: '标记保存失败',
                    labelEn: 'Risk save error',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=risk-save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W15',
            group: 'assets',
            title: '领取资产审查',
            titleEn: 'Review a claim',
            entry: '点可领取USDC→Claim→全屏准备/审阅→inline口令→Slide；Back直接回列表。',
            entryEn: 'Eligible claimable balance → Claim → Review.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?category=claimable',
            examples: [
                {
                    label: '准备失败',
                    labelEn: 'Claimable prepare error',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=claimable-prepare-error',
                },
                {
                    label: '错误口令',
                    labelEn: 'Wrong passphrase',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=wrong-passphrase',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W16',
            group: 'assets',
            title: '领取资产结果',
            titleEn: 'Claim result',
            entry: '完成W15；Done/Back回列表；uncertain点Check original status恢复原哈希，不再次领取。',
            entryEn: 'Complete claim review and authorization; inspect the controlled result and status.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?category=claimable',
            examples: [
                {
                    label: '不确定待核查',
                    labelEn: 'Uncertain',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=uncertain',
                },
                {
                    label: '核查失败',
                    labelEn: 'Reconcile error',
                    route: 'mobile-demo-1-1.html?category=claimable&scenario=reconcile-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W17',
            group: 'assets',
            title: 'SDEX 订单列表',
            titleEn: 'SDEX order list',
            entry: 'Home Orders→独立订单列表；Refresh/Create；点行更新或取消。',
            entryEn: 'Home → Orders. Inspect, refresh or start a new order.',
            kind: 'page',
            route: 'mobile-markets.html',
            examples: [
                { label: '只读列表', labelEn: 'Readonly', route: 'mobile-markets.html?scenario=readonly' },
                { label: '订单加载失败', labelEn: 'Orders error', route: 'mobile-markets.html?scenario=orders-error' },
                { label: '无挂单', labelEn: 'No open orders', route: 'mobile-markets.html?scenario=orders-empty' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W18',
            group: 'assets',
            title: '创建修改取消 SDEX 订单',
            titleEn: 'Create, edit or cancel an SDEX order',
            entry: 'Create选择Base/Counter与Buy/Sell、Amount/Price；已有行固定买卖身份；Cancel order也先进入review。',
            entryEn: 'Orders → New, Edit or Cancel. Review follows the relevant configuration.',
            kind: 'state',
            route: 'mobile-markets.html',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W19',
            group: 'assets',
            title: '流动性池持仓',
            titleEn: 'Liquidity pool positions',
            entry: 'Home Pools查看份额及底层估算；Refresh；点持仓进入退出配置。',
            entryEn: 'Home → asset category → Liquidity pools.',
            kind: 'page',
            route: 'mobile-demo-1-1.html?category=pools',
            examples: [
                {
                    label: '池数据不可用',
                    labelEn: 'Pool unavailable',
                    route: 'mobile-demo-1-1.html?category=pools&scenario=pool-unavailable',
                },
                {
                    label: '只读持仓',
                    labelEn: 'Readonly',
                    route: 'mobile-demo-1-1.html?category=pools&scenario=readonly',
                },
                {
                    label: '无持仓',
                    labelEn: 'No positions',
                    route: 'mobile-demo-1-1.html?category=pools&scenario=pools-empty',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W20',
            group: 'assets',
            title: '流动性池详情与退出配置',
            titleEn: 'Pool details and withdrawal',
            entry: '点持仓；All shares/Exact shares；输入滑点；部分退出自动关闭并禁用cleanup；Review withdrawal。',
            entryEn: 'Choose a liquidity pool position → inspect details and configure withdrawal.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?category=pools',
            examples: [
                {
                    label: '赞助储备',
                    labelEn: 'Pool sponsored',
                    route: 'mobile-demo-1-1.html?category=pools&scenario=pool-sponsored',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W21',
            group: 'assets',
            title: '订单与池交易审查',
            titleEn: 'Review an order or pool transaction',
            entry: '订单创建/更新/取消或池退出准备后进入；核对各自事实、inline App Passphrase、Slide to sign；Close丢弃。',
            entryEn: 'Configure an order or pool withdrawal, then open its transaction review.',
            kind: 'state',
            route: 'mobile-markets.html',
            examples: [
                { label: '池退出审阅入口', labelEn: 'Pools', route: 'mobile-demo-1-1.html?category=pools' },
                { label: '审阅过期', labelEn: 'Expired', route: 'mobile-markets.html?scenario=expired' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W22',
            group: 'assets',
            title: '订单与池交易结果',
            titleEn: 'Order or pool transaction result',
            entry: '完成W21；按状态显示结果；uncertain核查期间防重复；Close回来源列表。',
            entryEn: 'Review → authorize → controlled order or pool result.',
            kind: 'state',
            route: 'mobile-markets.html',
            examples: [
                {
                    label: '不确定（创建后审阅）',
                    labelEn: 'Uncertain',
                    route: 'mobile-markets.html?scenario=uncertain',
                },
                {
                    label: '核查返回拒绝',
                    labelEn: 'Reconcile rejected',
                    route: 'mobile-markets.html?scenario=reconcile-rejected',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W23',
            group: 'assets',
            title: '合约资产跟踪',
            titleEn: 'Track contract assets',
            entry: '输入C地址→Track；三元去重后Unknown；Refresh余额/时间；Remove只移除本地。与DS13共享同store。',
            entryEn: 'Home → asset category → Contract assets. Add, refresh or stop tracking a token.',
            kind: 'state',
            route: 'mobile-demo-1-1.html?category=contracts',
            examples: [
                {
                    label: '读取失败',
                    labelEn: 'Contract error',
                    route: 'mobile-demo-1-1.html?category=contracts&scenario=contract-error',
                },
                {
                    label: '未跟踪资产',
                    labelEn: 'No tracked assets',
                    route: 'mobile-demo-1-1.html?category=contracts&review=empty-personal',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W24',
            group: 'send',
            title: '发送金额与资产',
            titleEn: 'Send amount and asset',
            entry: 'From账户→选Asset→输入Amount→Recipient；from request预填仍保留完整步骤。',
            entryEn: 'Send → select an asset and enter an amount.',
            kind: 'state',
            route: 'mobile-send.html',
            examples: [
                { label: '只读', labelEn: 'Readonly', route: 'mobile-send.html?scenario=readonly' },
                { label: '请求资产不可用', labelEn: 'Scenario', route: 'mobile-send.html?asset=request-unavailable' },
                { label: '无可发送资产', labelEn: 'No assets to send', route: 'mobile-send.html?scenario=no-assets' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W25',
            group: 'send',
            title: '发送收款人和 Memo',
            titleEn: 'Recipient and Memo',
            entry: '点Recipient；输入地址或联系人/扫描；设置None/Text/ID/Hash/Return；Review payment。',
            entryEn: 'Send → recipient address and Memo; continue to the payment summary.',
            kind: 'state',
            route: 'mobile-send.html?amount=10&reviewSurface=W25',
            examples: [
                {
                    label: '附言上下文',
                    labelEn: 'Scenario',
                    route: 'mobile-send.html?amount=10&message=Lunch&reviewSurface=W25',
                },
                {
                    label: '准备失败',
                    labelEn: 'Prepare error',
                    route: 'mobile-send.html?amount=10&scenario=prepare-error&reviewSurface=W25',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W26',
            group: 'send',
            title: '收款人选择',
            titleEn: 'Choose a recipient',
            entry: 'Recipient→Choose recipient；调用A组件；全局联系人含Memo、当前Classic账户；选择回填。',
            entryEn: 'Send → choose a contact or a wallet account. Contact Memo fields travel with the selection.',
            kind: 'sheet',
            route: 'mobile-send.html?amount=10&reviewSurface=W26',
            examples: [
                {
                    label: '联系人读取失败',
                    labelEn: 'Contact error',
                    route: 'mobile-send.html?amount=10&scenario=contact-error&reviewSurface=W26',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W27',
            group: 'send',
            title: '发送收款人扫描',
            titleEn: 'Scan a recipient',
            entry: 'Recipient→Scan contact address；调用A扫描；成功只回填地址/Memo，金额保持。',
            entryEn: 'Send → Scan. A controlled QR result fills address and Memo while retaining the amount.',
            kind: 'sheet',
            route: 'mobile-send.html?amount=10',
            examples: [
                {
                    label: '相机权限拒绝',
                    labelEn: 'Camera denied',
                    route: 'mobile-send.html?amount=10&scenario=camera-denied',
                },
                {
                    label: '固定镜头',
                    labelEn: 'Camera granted',
                    route: 'mobile-send.html?amount=10&scenario=camera-granted',
                },
                { label: '无效码', labelEn: 'Scan invalid', route: 'mobile-send.html?amount=10&scenario=scan-invalid' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W28',
            group: 'send',
            title: '付款摘要',
            titleEn: 'Payment summary',
            entry: 'Recipient→Review payment；核对Operation/From/To/Memo/Fee/Expires；参与方仅复制/分享；Slide打开授权。',
            entryEn: 'Complete amount, asset, recipient and Memo → review the payment summary.',
            kind: 'state',
            route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C&reviewSurface=W28',
            examples: [
                {
                    label: 'CreateAccount摘要',
                    labelEn: 'Create account',
                    route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C&scenario=create-account&reviewSurface=W28',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W29',
            group: 'send',
            title: '发送交易授权',
            titleEn: 'Authorize a payment',
            entry: '完成W28滑动；独立root PassphrasePrompt；Cancel留摘要；expired回Recipient。',
            entryEn: 'Payment summary → fresh App Passphrase → authorize the controlled operation.',
            kind: 'state',
            route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
            examples: [
                {
                    label: '错误口令',
                    labelEn: 'Wrong passphrase',
                    route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C&scenario=wrong-passphrase',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W30',
            group: 'send',
            title: '发送结果',
            titleEn: 'Payment result',
            entry: '完成Send授权；结果按状态展示；只有submitted显示可编辑收款方卡片；Done回Home。',
            entryEn: 'Complete payment review and authorization to inspect the simulated result.',
            kind: 'state',
            route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
            examples: [
                {
                    label: '不确定',
                    labelEn: 'Uncertain',
                    route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C&scenario=uncertain',
                },
                {
                    label: '拒绝',
                    labelEn: 'Rejected',
                    route: 'mobile-send.html?amount=10&destination=GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C&scenario=rejected',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W31',
            group: 'send',
            title: '收款地址与二维码',
            titleEn: 'Receive address and QR code',
            entry: 'Home Receive',
            entryEn: 'Home → Receive. Copy or inspect the public account address and QR code.',
            kind: 'sheet',
            route: 'mobile-receive.html',
            examples: [
                { label: 'Copy failure', labelEn: 'Copy failure', route: 'mobile-receive.html?scenario=copy-failed' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W32',
            group: 'send',
            title: '创建收款链接',
            titleEn: 'Create a payment request link',
            entry: 'Receive 的 Create request link',
            entryEn: 'Receive → Create request link. Edit the public asset, amount, Memo and message.',
            kind: 'state',
            route: 'mobile-request.html',
            examples: [
                {
                    label: 'Asset read fallback',
                    labelEn: 'Asset read fallback',
                    route: 'mobile-request.html?scenario=asset-read-failed',
                },
                { label: 'Copy failure', labelEn: 'Copy failure', route: 'mobile-request.html?scenario=copy-failed' },
                {
                    label: 'Share failure',
                    labelEn: 'Share failure',
                    route: 'mobile-request.html?scenario=share-failed',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W33',
            group: 'send',
            title: '粘贴付款请求与解析结果',
            titleEn: 'Paste and parse a payment request',
            entry: 'Request 表单 Paste request',
            entryEn: 'Request → Paste request. Inspect parse results before applying supported fields.',
            kind: 'state',
            route: 'mobile-request.html?view=paste&scenario=paste-ready',
            examples: [
                {
                    label: 'paste-ready',
                    labelEn: 'paste-ready',
                    route: 'mobile-request.html?view=paste&scenario=paste-ready',
                },
                {
                    label: 'paste-unsupported',
                    labelEn: 'paste-unsupported',
                    route: 'mobile-request.html?view=paste&scenario=paste-unsupported',
                },
                {
                    label: 'paste-invalid',
                    labelEn: 'paste-invalid',
                    route: 'mobile-request.html?view=paste&scenario=paste-invalid',
                },
                {
                    label: 'clipboard-failed',
                    labelEn: 'clipboard-failed',
                    route: 'mobile-request.html?view=paste&scenario=clipboard-failed',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W34',
            group: 'send',
            title: '扫描二维码与相册导入',
            titleEn: 'Scan QR or import an image',
            entry: 'Request 表单 Scan；Actions 通用 Scan 直接进入',
            entryEn: 'Request or Actions → Scan. Camera and image import use controlled samples.',
            kind: 'state',
            route: 'mobile-request.html?view=scan&from=actions',
            examples: [
                {
                    label: 'camera-denied',
                    labelEn: 'camera-denied',
                    route: 'mobile-request.html?view=scan&scenario=camera-denied',
                },
                {
                    label: 'camera-blocked',
                    labelEn: 'camera-blocked',
                    route: 'mobile-request.html?view=scan&scenario=camera-blocked',
                },
                {
                    label: 'camera-unavailable',
                    labelEn: 'camera-unavailable',
                    route: 'mobile-request.html?view=scan&scenario=camera-unavailable',
                },
                {
                    label: 'camera-error',
                    labelEn: 'camera-error',
                    route: 'mobile-request.html?view=scan&scenario=camera-error',
                },
                {
                    label: 'camera-failed',
                    labelEn: 'camera-failed',
                    route: 'mobile-request.html?view=scan&scenario=camera-failed',
                },
                {
                    label: 'photo-empty',
                    labelEn: 'photo-empty',
                    route: 'mobile-request.html?view=scan&scenario=photo-empty',
                },
                {
                    label: 'photo-failed',
                    labelEn: 'photo-failed',
                    route: 'mobile-request.html?view=scan&scenario=photo-failed',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W35',
            group: 'send',
            title: '外部付款链接审阅',
            titleEn: 'Review an external payment link',
            entry: '操作系统传入受支持的付款 Deep Link',
            entryEn: 'Review a supported external payment link before continuing to Send.',
            kind: 'page',
            route: 'mobile-request.html?view=external',
            examples: [
                { label: 'invalid', labelEn: 'invalid', route: 'mobile-request.html?view=external&scenario=invalid' },
                {
                    label: 'unsupported',
                    labelEn: 'unsupported',
                    route: 'mobile-request.html?view=external&scenario=unsupported',
                },
                {
                    label: 'network-mismatch',
                    labelEn: 'network-mismatch',
                    route: 'mobile-request.html?view=external&scenario=network-mismatch',
                },
                {
                    label: 'no-account',
                    labelEn: 'no-account',
                    route: 'mobile-request.html?view=external&scenario=no-account',
                },
                {
                    label: 'account-ineligible',
                    labelEn: 'account-ineligible',
                    route: 'mobile-request.html?view=external&scenario=account-ineligible',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W36',
            group: 'swap',
            title: 'Actions 兑换来源选择',
            titleEn: 'Choose a Swap source asset',
            entry: 'Actions Swap→可支出来源选择；一个来源自动form；多个列Spendable；History可进入独立核查。',
            entryEn: 'Actions → Swap → choose an asset with spendable balance.',
            kind: 'state',
            route: 'mobile-swap.html?entry=actions',
            examples: [
                {
                    label: '无可用来源',
                    labelEn: 'Empty assets',
                    route: 'mobile-swap.html?entry=actions&scenario=empty-assets',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W37',
            group: 'swap',
            title: '兑换金额与报价',
            titleEn: 'Swap amount and quote',
            entry: '输入Pay为Exact send或Receive为Exact receive；Max/交换方向；Get quotes；改输入作废旧quote。',
            entryEn: 'Swap → Pay/Receive assets and amount → inspect the quote.',
            kind: 'state',
            route: 'mobile-swap.html',
            examples: [
                { label: '没有路径', labelEn: 'No route', route: 'mobile-swap.html?scenario=no-route' },
                { label: '报价过期', labelEn: 'Quote expired', route: 'mobile-swap.html?scenario=quote-expired' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W38',
            group: 'swap',
            title: '兑换滑点与路径设置',
            titleEn: 'Slippage and route settings',
            entry: '获取报价后Settings；0.1/0.5/1%或自定义0–1000 bps；选择路径；Done关闭。',
            entryEn: 'Swap → settings → slippage and route options.',
            kind: 'state',
            route: 'mobile-swap.html?reviewSurface=W38',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W39',
            group: 'swap',
            title: '兑换交易审查',
            titleEn: 'Review a Swap',
            entry: '获取报价→Review swap；核对模式、两个资产/账户、quoted/min/max、path、fee、expires；Requote作废；Back Home。',
            entryEn: 'An available quote → review amounts, minimum received, route and fees.',
            kind: 'state',
            route: 'mobile-swap.html',
            examples: [{ label: '未决交易阻止新提交', labelEn: 'Pending', route: 'mobile-swap.html?scenario=pending' }],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W40',
            group: 'swap',
            title: '兑换交易授权',
            titleEn: 'Authorize a Swap',
            entry: '完成W39滑动；独立root口令sheet；取消回Review；过期丢弃quote回form。',
            entryEn: 'Swap review → fresh App Passphrase → authorization.',
            kind: 'state',
            route: 'mobile-swap.html',
            examples: [
                { label: '错误口令', labelEn: 'Wrong passphrase', route: 'mobile-swap.html?scenario=wrong-passphrase' },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W41',
            group: 'swap',
            title: '兑换结果',
            titleEn: 'Swap result',
            entry: '完成Swap授权；显示账户/状态/哈希/ledger/授权方式或原因；Copy/Explorer有失败反馈；Done Home。',
            entryEn: 'Complete Swap review and authorization to reach its controlled result.',
            kind: 'state',
            route: 'mobile-swap.html',
            examples: [
                { label: '不确定', labelEn: 'Uncertain', route: 'mobile-swap.html?scenario=uncertain' },
                {
                    label: 'Explorer打开失败',
                    labelEn: 'External open failed',
                    route: 'mobile-swap.html?scenario=external-open-failed',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W42',
            group: 'swap',
            title: '兑换历史与提交核查',
            titleEn: 'Swap history and submission status',
            entry: '独立历史视图或Swap内嵌区；无记录不补假记录；uncertain/submitting点Check pending，更新同一记录。',
            entryEn: 'Swap → history. Inspect an operation or refresh its submission status.',
            kind: 'state',
            route: 'mobile-swap.html?view=history',
            examples: [
                {
                    label: '明确预置未决样例',
                    labelEn: 'Pending',
                    route: 'mobile-swap.html?view=history&scenario=pending',
                },
                {
                    label: '核查失败入口（先完成一次Swap）',
                    labelEn: 'History error',
                    route: 'mobile-swap.html?scenario=history-error',
                },
                {
                    label: '无兑换记录',
                    labelEn: 'No swaps',
                    route: 'mobile-swap.html?view=history&review=empty-personal',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W43',
            group: 'swap',
            title: '交易活动列表',
            titleEn: 'Activity list',
            entry: '独立Activity页头；账户切换；搜索随列表滚动；点击记录/Load older；搜索重置其他筛选保留hideDust。',
            entryEn: 'Activity → search, refresh, load older records or open an operation.',
            kind: 'state',
            route: 'mobile-activity.html',
            examples: [
                { label: '空列表', labelEn: 'Empty', route: 'mobile-activity.html?scenario=empty' },
                { label: '离线缓存', labelEn: 'Offline', route: 'mobile-activity.html?scenario=offline' },
                {
                    label: '加载更多失败',
                    labelEn: 'Load more error',
                    route: 'mobile-activity.html?scenario=load-more-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W44',
            group: 'swap',
            title: '活动筛选',
            titleEn: 'Activity filters',
            entry: '点页头Filter；Type/Asset/Quantity选择子界面；方向/比较可取消；隐藏资产排除XLM；Apply清空搜索，Cancel丢草稿，Refresh关闭。',
            entryEn: 'Activity → category, asset, amount and hidden-activity controls.',
            kind: 'sheet',
            route: 'mobile-activity.html',
            examples: [],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W45',
            group: 'swap',
            title: '操作详情',
            titleEn: 'Operation details',
            entry: 'Activity行→专属操作字段；可直接使用已声明fixture ID；参与方菜单、Copy hash、Explorer、Refresh；未知ID不回退默认交易。',
            entryEn: 'Activity → an operation. Scenario entries use explicit operation fixtures.',
            kind: 'page',
            route: 'mobile-transaction-details.html?tx=received-usdc',
            examples: [
                {
                    label: 'received-usdc',
                    labelEn: 'received-usdc',
                    route: 'mobile-transaction-details.html?tx=received-usdc',
                },
                { label: 'sent-xlm', labelEn: 'sent-xlm', route: 'mobile-transaction-details.html?tx=sent-xlm' },
                {
                    label: 'swapped-xlm',
                    labelEn: 'swapped-xlm',
                    route: 'mobile-transaction-details.html?tx=swapped-xlm',
                },
                { label: 'trust-usdc', labelEn: 'trust-usdc', route: 'mobile-transaction-details.html?tx=trust-usdc' },
                { label: 'offer-usdc', labelEn: 'offer-usdc', route: 'mobile-transaction-details.html?tx=offer-usdc' },
                { label: 'pool-exit', labelEn: 'pool-exit', route: 'mobile-transaction-details.html?tx=pool-exit' },
                {
                    label: 'account-create',
                    labelEn: 'account-create',
                    route: 'mobile-transaction-details.html?tx=account-create',
                },
                {
                    label: 'contract-call',
                    labelEn: 'contract-call',
                    route: 'mobile-transaction-details.html?tx=contract-call',
                },
                {
                    label: 'failed-payment',
                    labelEn: 'failed-payment',
                    route: 'mobile-transaction-details.html?tx=failed-payment',
                },
                {
                    label: 'claim-created',
                    labelEn: 'claim-created',
                    route: 'mobile-transaction-details.html?tx=claim-created',
                },
                {
                    label: 'claim-received',
                    labelEn: 'claim-received',
                    route: 'mobile-transaction-details.html?tx=claim-received',
                },
                {
                    label: 'claim-unknown',
                    labelEn: 'claim-unknown',
                    route: 'mobile-transaction-details.html?tx=claim-unknown',
                },
                {
                    label: 'claim-clawback',
                    labelEn: 'claim-clawback',
                    route: 'mobile-transaction-details.html?tx=claim-clawback',
                },
                { label: 'clawback', labelEn: 'clawback', route: 'mobile-transaction-details.html?tx=clawback' },
                {
                    label: 'trust-authorized',
                    labelEn: 'trust-authorized',
                    route: 'mobile-transaction-details.html?tx=trust-authorized',
                },
                {
                    label: 'trust-flags',
                    labelEn: 'trust-flags',
                    route: 'mobile-transaction-details.html?tx=trust-flags',
                },
                {
                    label: 'sponsorship-begin',
                    labelEn: 'sponsorship-begin',
                    route: 'mobile-transaction-details.html?tx=sponsorship-begin',
                },
                {
                    label: 'sponsorship-end',
                    labelEn: 'sponsorship-end',
                    route: 'mobile-transaction-details.html?tx=sponsorship-end',
                },
                {
                    label: 'account-options',
                    labelEn: 'account-options',
                    route: 'mobile-transaction-details.html?tx=account-options',
                },
                {
                    label: 'account-merge',
                    labelEn: 'account-merge',
                    route: 'mobile-transaction-details.html?tx=account-merge',
                },
                {
                    label: 'sponsorship-revoked',
                    labelEn: 'sponsorship-revoked',
                    route: 'mobile-transaction-details.html?tx=sponsorship-revoked',
                },
                {
                    label: 'historical-inflation',
                    labelEn: 'historical-inflation',
                    route: 'mobile-transaction-details.html?tx=historical-inflation',
                },
                {
                    label: 'data-change',
                    labelEn: 'data-change',
                    route: 'mobile-transaction-details.html?tx=data-change',
                },
                { label: 'extend-ttl', labelEn: 'extend-ttl', route: 'mobile-transaction-details.html?tx=extend-ttl' },
                {
                    label: 'restore-entries',
                    labelEn: 'restore-entries',
                    route: 'mobile-transaction-details.html?tx=restore-entries',
                },
                {
                    label: 'sequence-bump',
                    labelEn: 'sequence-bump',
                    route: 'mobile-transaction-details.html?tx=sequence-bump',
                },
                {
                    label: 'contract-create',
                    labelEn: 'contract-create',
                    route: 'mobile-transaction-details.html?tx=contract-create',
                },
                {
                    label: 'contract-constructor',
                    labelEn: 'contract-constructor',
                    route: 'mobile-transaction-details.html?tx=contract-constructor',
                },
                {
                    label: 'contract-upload',
                    labelEn: 'contract-upload',
                    route: 'mobile-transaction-details.html?tx=contract-upload',
                },
                {
                    label: 'contract-events-unavailable',
                    labelEn: 'contract-events-unavailable',
                    route: 'mobile-transaction-details.html?tx=contract-events-unavailable',
                },
                {
                    label: 'unsupported-shape',
                    labelEn: 'unsupported-shape',
                    route: 'mobile-transaction-details.html?tx=unsupported-shape',
                },
                { label: '未找到', labelEn: 'Missing', route: 'mobile-transaction-details.html?tx=missing' },
                {
                    label: '账户不相关',
                    labelEn: 'Not associated',
                    route: 'mobile-transaction-details.html?tx=received-usdc&scenario=not-associated',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W46',
            group: 'contacts',
            title: '通讯录列表',
            titleEn: 'Address book',
            entry: '联系人本地共享；点击行直接编辑。',
            entryEn: 'Settings → Address book. Search names, addresses and Memo types.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=contacts',
            examples: [
                {
                    label: 'contacts-empty',
                    labelEn: 'contacts-empty',
                    route: 'mobile-settings-detail.html?view=contacts&scenario=contacts-empty',
                },
                {
                    label: 'storage-error',
                    labelEn: 'storage-error',
                    route: 'mobile-settings-detail.html?view=contacts&scenario=storage-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W47',
            group: 'contacts',
            title: '添加或编辑联系人',
            titleEn: 'Add or edit a contact',
            entry: '保存公开联系人样例；扫描保留名称草稿；分享只展示公开 URI。',
            entryEn: 'Address book → Add contact, or select an existing contact to edit directly.',
            kind: 'sheet',
            route: 'mobile-settings-detail.html?view=contact-details',
            examples: [
                {
                    label: 'save-error',
                    labelEn: 'save-error',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=save-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W48',
            group: 'contacts',
            title: '删除联系人确认',
            titleEn: 'Delete a contact',
            entry: '编辑器内删除确认；删除成功实际更新样例列表。',
            entryEn: 'Contact editor → Delete → Keep or Delete in the inline confirmation.',
            kind: 'sheet',
            route: 'mobile-settings-detail.html?view=contact-details&contact=contact-exchange',
            examples: [
                {
                    label: 'delete-error',
                    labelEn: 'delete-error',
                    route: 'mobile-settings-detail.html?view=contact-details&contact=contact-exchange&scenario=delete-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W49',
            group: 'contacts',
            title: '联系人二维码扫描',
            titleEn: 'Scan a contact QR code',
            entry: '点击 Scan 打开同一共享扫描组件；自动填入受控公开地址和 Memo。',
            entryEn: 'Contact editor → Scan. Success preserves the name draft and fills public address/Memo.',
            kind: 'sheet',
            route: 'mobile-settings-detail.html?view=contact-details',
            examples: [
                {
                    label: 'camera-checking',
                    labelEn: 'camera-checking',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=camera-checking',
                },
                {
                    label: 'camera-granted',
                    labelEn: 'camera-granted',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=camera-granted',
                },
                {
                    label: 'camera-denied',
                    labelEn: 'camera-denied',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=camera-denied',
                },
                {
                    label: 'camera-blocked',
                    labelEn: 'camera-blocked',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=camera-blocked',
                },
                {
                    label: 'camera-error',
                    labelEn: 'camera-error',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=camera-error',
                },
                {
                    label: 'scan-invalid',
                    labelEn: 'scan-invalid',
                    route: 'mobile-settings-detail.html?view=contact-details&scenario=scan-invalid',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'W50',
            group: 'swap',
            title: '参与方账户菜单',
            titleEn: 'Participant account menu',
            entry: '点参与方卡片→本地身份/Memo/公开地址；Copy/Share；editable时Add/Edit调用A；Send review只复制分享。',
            entryEn: 'Operation details → participant account → copy, share or contact actions.',
            kind: 'sheet',
            route: 'mobile-transaction-details.html?tx=received-usdc',
            examples: [
                {
                    label: '联系人存储失败',
                    labelEn: 'Contact error',
                    route: 'mobile-transaction-details.html?tx=received-usdc&scenario=contact-error',
                },
                {
                    label: '受控分享成功',
                    labelEn: 'Share success',
                    route: 'mobile-transaction-details.html?tx=received-usdc&scenario=share-success',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS01',
            group: 'dapps',
            title: 'Actions 操作面板',
            titleEn: 'Actions sheet',
            entry: '任一主标签根页面的中央 Actions 按钮；需要已选账户',
            entryEn: 'Any main tab → central Actions button. The sheet preserves the current account context.',
            kind: 'sheet',
            route: 'mobile-demo-1-1.html?panel=actions',
            examples: [
                {
                    label: 'read-only',
                    labelEn: 'read-only',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=read-only',
                },
                {
                    label: 'inactive',
                    labelEn: 'inactive',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=inactive',
                },
                { label: 'loading', labelEn: 'loading', route: 'mobile-demo-1-1.html?panel=actions&scenario=loading' },
                {
                    label: 'unavailable',
                    labelEn: 'unavailable',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=unavailable',
                },
                {
                    label: 'catalog-empty',
                    labelEn: 'catalog-empty',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=catalog-empty',
                },
                {
                    label: 'catalog-loading',
                    labelEn: 'catalog-loading',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=catalog-loading',
                },
                {
                    label: 'catalog-offline',
                    labelEn: 'catalog-offline',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=catalog-offline',
                },
                {
                    label: 'catalog-error',
                    labelEn: 'catalog-error',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=catalog-error',
                },
                {
                    label: 'catalog-cached',
                    labelEn: 'catalog-cached',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=catalog-cached',
                },
                {
                    label: 'recent-load-failed',
                    labelEn: 'recent-load-failed',
                    route: 'mobile-demo-1-1.html?panel=actions&scenario=recent-load-failed',
                },
                {
                    label: '无最近使用',
                    labelEn: 'No recent apps',
                    route: 'mobile-demo-1-1.html?panel=actions&review=empty-personal',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS02',
            group: 'dapps',
            title: 'dApps 目录首页',
            titleEn: 'dApp catalog',
            entry: '底部 dApps 标签；我的应用 → 管理进入已连接的 dApp',
            entryEn: 'dApps → browse the catalog; My apps → Manage opens Connected dApps.',
            kind: 'state',
            route: 'mobile-dapps.html',
            examples: [
                { label: '默认流程', labelEn: 'Scenario', route: 'mobile-dapps.html' },
                {
                    label: 'catalog-offline',
                    labelEn: 'catalog-offline',
                    route: 'mobile-dapps.html?scenario=catalog-offline',
                },
                {
                    label: 'catalog-loading',
                    labelEn: 'catalog-loading',
                    route: 'mobile-dapps.html?scenario=catalog-loading',
                },
                {
                    label: 'catalog-unavailable',
                    labelEn: 'catalog-unavailable',
                    route: 'mobile-dapps.html?scenario=catalog-unavailable',
                },
                {
                    label: 'catalog-unavailable-dev',
                    labelEn: 'catalog-unavailable-dev',
                    route: 'mobile-dapps.html?scenario=catalog-unavailable-dev',
                },
                { label: 'catalog-error', labelEn: 'catalog-error', route: 'mobile-dapps.html?scenario=catalog-error' },
                { label: 'catalog-stale', labelEn: 'catalog-stale', route: 'mobile-dapps.html?scenario=catalog-stale' },
                { label: 'catalog-empty', labelEn: 'catalog-empty', route: 'mobile-dapps.html?scenario=catalog-empty' },
                {
                    label: '无个人应用记录',
                    labelEn: 'No saved or recent apps',
                    route: 'mobile-dapps.html?review=empty-personal',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS03',
            group: 'dapps',
            title: 'dApps 最近访问及清空确认',
            titleEn: 'Recent dApps and clear confirmation',
            entry: 'dApps → Recent',
            entryEn: 'dApps → Recent → remove one record or confirm clearing the network-scoped list.',
            kind: 'sheet',
            route: 'mobile-dapps.html?tab=recent',
            examples: [
                { label: '默认流程', labelEn: 'Recent', route: 'mobile-dapps.html?tab=recent' },
                {
                    label: 'recent-load-failed',
                    labelEn: 'recent-load-failed',
                    route: 'mobile-dapps.html?tab=recent&scenario=recent-load-failed',
                },
                {
                    label: '无最近访问',
                    labelEn: 'No recent visits',
                    route: 'mobile-dapps.html?tab=recent&review=empty-personal',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS04',
            group: 'dapps',
            title: '自定义网址输入和网站核对',
            titleEn: 'Custom website and website review',
            entry: 'dApps 顶部地球图标；Recent、扫码链接、Actions 推荐和最近访问也可直达核对步骤',
            entryEn: 'dApps → enter a custom URL, or review the supplied scanned website.',
            kind: 'sheet',
            route: 'mobile-dapps.html?scannedUrl=https%3A%2F%2Fpublic.example',
            examples: [
                {
                    label: '默认流程',
                    labelEn: 'Scenario',
                    route: 'mobile-dapps.html?scannedUrl=https%3A%2F%2Fpublic.example',
                },
                {
                    label: 'browser-unavailable',
                    labelEn: 'browser-unavailable',
                    route: 'mobile-dapps.html?scannedUrl=https%3A%2F%2Fpublic.example&scenario=browser-unavailable',
                },
                {
                    label: 'external-open-failed',
                    labelEn: 'external-open-failed',
                    route: 'mobile-dapps.html?scannedUrl=https%3A%2F%2Fpublic.example&scenario=external-open-failed',
                },
                { label: 'FEX 固定手动浏览器', labelEn: 'Scenario', route: 'mobile-dapps.html?openFex=1' },
                {
                    label: 'FEX 不可用回审阅',
                    labelEn: 'Fex browser unavailable',
                    route: 'mobile-dapps.html?openFex=1&scenario=fex-browser-unavailable',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS05',
            group: 'dapps',
            title: '应用内 dApp 浏览器',
            titleEn: 'In-app dApp browser',
            entry: '目录行、允许的手动 URL 或 FEX 快捷入口',
            entryEn: 'Browse the controlled website; test history, reload and context invalidation.',
            kind: 'page',
            route: 'mobile-dapp-browser.html?url=https%3A%2F%2Forbit.example%2Fswap',
            examples: [
                {
                    label: '默认流程',
                    labelEn: 'Scenario',
                    route: 'mobile-dapp-browser.html?url=https%3A%2F%2Forbit.example%2Fswap',
                },
                {
                    label: 'browser-unavailable',
                    labelEn: 'browser-unavailable',
                    route: 'mobile-dapp-browser.html?url=https%3A%2F%2Forbit.example%2Fswap&scenario=browser-unavailable',
                },
                {
                    label: 'browser-origin-change',
                    labelEn: 'browser-origin-change',
                    route: 'mobile-dapp-browser.html?url=https%3A%2F%2Forbit.example%2Fswap&scenario=browser-origin-change',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS06',
            group: 'dapps',
            title: 'dApp 网站连接菜单与账户切换',
            titleEn: 'Website connection and account menu',
            entry: '浏览器顶部省略号按钮',
            entryEn: 'dApp browser → connection menu → account, network, share or disconnect.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?catalog=orbit',
            examples: [
                { label: '默认流程', labelEn: 'Scenario', route: 'mobile-dapp-browser.html?catalog=orbit' },
                {
                    label: 'share-failed',
                    labelEn: 'share-failed',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=share-failed',
                },
                {
                    label: 'account-switch-failed',
                    labelEn: 'account-switch-failed',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=account-switch-failed',
                },
                {
                    label: 'permission-revoke-failed',
                    labelEn: 'permission-revoke-failed',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=permission-revoke-failed',
                },
            ],
            prerequisite: '打开浏览器右上网站连接菜单。',
            prerequisiteEn: '',
        },
        {
            id: 'DS07',
            group: 'dapps',
            title: 'dApp 公开详情',
            titleEn: 'Public dApp details',
            entry: '目录应用浏览器 → 网站连接菜单 → About this dApp',
            entryEn: 'dApp browser → website details → inspect and refresh public information.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?catalog=orbit',
            examples: [
                { label: '默认流程', labelEn: 'Scenario', route: 'mobile-dapp-browser.html?catalog=orbit' },
                {
                    label: 'details-cached',
                    labelEn: 'details-cached',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=details-cached',
                },
                {
                    label: 'details-offline',
                    labelEn: 'details-offline',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=details-offline',
                },
                {
                    label: 'details-error',
                    labelEn: 'details-error',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=details-error',
                },
                {
                    label: 'details-url-changed',
                    labelEn: 'details-url-changed',
                    route: 'mobile-dapp-browser.html?catalog=orbit&scenario=details-url-changed',
                },
            ],
            prerequisite: '打开浏览器右上网站连接菜单。',
            prerequisiteEn: '',
        },
        {
            id: 'DS08',
            group: 'dapps',
            title: '网站账户连接请求',
            titleEn: 'Website account connection request',
            entry: '当前网站请求账户读取，且没有当前可用授权',
            entryEn: 'A website requests account access. Allow once, allow always or cancel.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=connect',
            examples: [
                { label: '默认流程', labelEn: 'Connect', route: 'mobile-dapp-browser.html?request=connect' },
                {
                    label: 'permission-save-failed',
                    labelEn: 'permission-save-failed',
                    route: 'mobile-dapp-browser.html?request=connect&scenario=permission-save-failed',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS09',
            group: 'dapps',
            title: 'dApp 交易签名审阅',
            titleEn: 'Review a dApp transaction',
            entry: '当前网站发起受支持的交易签名或添加发行资产请求',
            entryEn: 'Allow a connection if requested, then inspect the transaction before signing.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=transaction',
            examples: [
                { label: '默认流程', labelEn: 'Transaction', route: 'mobile-dapp-browser.html?request=transaction' },
                {
                    label: 'memo-required',
                    labelEn: 'memo-required',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=memo-required',
                },
                {
                    label: 'memo-unchecked',
                    labelEn: 'memo-unchecked',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=memo-unchecked',
                },
                {
                    label: 'memo-changed',
                    labelEn: 'memo-changed',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=memo-changed',
                },
                {
                    label: 'dapp-expired',
                    labelEn: 'dapp-expired',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=dapp-expired',
                },
                {
                    label: 'create-account',
                    labelEn: 'create-account',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=create-account',
                },
                {
                    label: 'path-payment',
                    labelEn: 'path-payment',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=path-payment',
                },
                {
                    label: 'path-payment-send',
                    labelEn: 'path-payment-send',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=path-payment-send',
                },
                {
                    label: 'trustline',
                    labelEn: 'trustline',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=trustline',
                },
                {
                    label: 'contract-transfer',
                    labelEn: 'contract-transfer',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=contract-transfer',
                },
                {
                    label: 'collateral',
                    labelEn: 'collateral',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=collateral',
                },
                {
                    label: '信任线提交未确认',
                    labelEn: 'Trustline uncertain',
                    route: 'mobile-dapp-browser.html?request=transaction&operation=trustline&scenario=trustline-uncertain',
                },
            ],
            prerequisite: '',
            prerequisiteEn:
                'Some dApp requests first require account connection. Allow once to continue to the requested review.',
        },
        {
            id: 'DS10',
            group: 'dapps',
            title: 'dApp 消息签名审阅',
            titleEn: 'Review a message signature',
            entry: '网站发起受支持消息签名请求',
            entryEn: 'Allow a connection if requested, then review the quoted message to sign.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=message',
            examples: [
                { label: '默认流程', labelEn: 'Message', route: 'mobile-dapp-browser.html?request=message' },
                {
                    label: 'dapp-expired',
                    labelEn: 'dapp-expired',
                    route: 'mobile-dapp-browser.html?request=message&scenario=dapp-expired',
                },
                {
                    label: 'signing-failed',
                    labelEn: 'signing-failed',
                    route: 'mobile-dapp-browser.html?request=message&scenario=signing-failed',
                },
            ],
            prerequisite: '',
            prerequisiteEn:
                'Some dApp requests first require account connection. Allow once to continue to the requested review.',
        },
        {
            id: 'DS11',
            group: 'dapps',
            title: 'dApp 合约授权审阅',
            titleEn: 'Review contract authorization',
            entry: '网站发起可检查的独立合约授权请求',
            entryEn: 'Allow a connection if requested, then review contract authorization details.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=authorization',
            examples: [
                {
                    label: '默认流程',
                    labelEn: 'Authorization',
                    route: 'mobile-dapp-browser.html?request=authorization',
                },
                {
                    label: 'contract-unsupported',
                    labelEn: 'contract-unsupported',
                    route: 'mobile-dapp-browser.html?request=authorization&scenario=contract-unsupported',
                },
                {
                    label: 'dapp-expired',
                    labelEn: 'dapp-expired',
                    route: 'mobile-dapp-browser.html?request=authorization&scenario=dapp-expired',
                },
            ],
            prerequisite: '',
            prerequisiteEn:
                'Some dApp requests first require account connection. Allow once to continue to the requested review.',
        },
        {
            id: 'DS12',
            group: 'dapps',
            title: 'dApp 签名应用密码',
            titleEn: 'Authorize a dApp signature',
            entry: '交易、消息或合约授权审阅后点击 Sign',
            entryEn: 'Review the dApp request first, then open its separate App Passphrase prompt.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=transaction',
            examples: [
                { label: '默认流程', labelEn: 'Transaction', route: 'mobile-dapp-browser.html?request=transaction' },
                {
                    label: 'wrong-passphrase',
                    labelEn: 'wrong-passphrase',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=wrong-passphrase',
                },
                {
                    label: 'signing-failed',
                    labelEn: 'signing-failed',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=signing-failed',
                },
                {
                    label: 'expired',
                    labelEn: 'expired',
                    route: 'mobile-dapp-browser.html?request=transaction&scenario=expired',
                },
            ],
            prerequisite: '',
            prerequisiteEn:
                'Some dApp requests first require account connection. Allow once to continue to the requested review.',
        },
        {
            id: 'DS13',
            group: 'dapps',
            title: 'dApp 跟踪合约代币确认',
            titleEn: 'Confirm tracking a contract token',
            entry: '网站通过桥发起跟踪合约代币请求',
            entryEn: 'A website asks to track a contract token. Confirm, cancel or inspect an already tracked token.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=track',
            examples: [
                { label: '默认流程', labelEn: 'Track', route: 'mobile-dapp-browser.html?request=track' },
                {
                    label: 'contract-error',
                    labelEn: 'contract-error',
                    route: 'mobile-dapp-browser.html?request=track&scenario=contract-error',
                },
                {
                    label: 'track-timeout',
                    labelEn: 'track-timeout',
                    route: 'mobile-dapp-browser.html?request=track&scenario=track-timeout',
                },
            ],
            prerequisite: '',
            prerequisiteEn:
                'Some dApp requests first require account connection. Allow once to continue to the requested review.',
        },
        {
            id: 'DS14',
            group: 'dapps',
            title: 'dApp 单次系统通知确认',
            titleEn: 'Confirm a one-time notification',
            entry: 'Android 活跃网站通过允许的桥请求一条系统通知',
            entryEn: 'Android-only request for a single system notification; no actual OS notification is sent.',
            kind: 'sheet',
            route: 'mobile-dapp-browser.html?request=notification&platform=android',
            examples: [
                {
                    label: '默认流程',
                    labelEn: 'Notification',
                    route: 'mobile-dapp-browser.html?request=notification&platform=android',
                },
                {
                    label: 'notification-expired',
                    labelEn: 'notification-expired',
                    route: 'mobile-dapp-browser.html?request=notification&platform=android&scenario=notification-expired',
                },
                {
                    label: 'notification-unavailable',
                    labelEn: 'notification-unavailable',
                    route: 'mobile-dapp-browser.html?request=notification&platform=android&scenario=notification-unavailable',
                },
            ],
            prerequisite: '',
            prerequisiteEn:
                'Some dApp requests first require account connection. Allow once to continue to the requested review.',
        },
        {
            id: 'DS15',
            group: 'dapps',
            title: '已连接的 dApp',
            titleEn: 'Connected dApps',
            entry: '设置 → 已连接的 dApp；或 dApps → 我的应用 → 管理',
            entryEn: 'Settings → Connected dApps or dApps → My apps → Manage; revoke a specific grant.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=connected-dapps',
            examples: [
                {
                    label: '默认/空列表',
                    labelEn: 'Connected dapps',
                    route: 'mobile-settings-detail.html?view=connected-dapps',
                },
                {
                    label: 'permissions-loading',
                    labelEn: 'permissions-loading',
                    route: 'mobile-settings-detail.html?view=connected-dapps&scenario=permissions-loading',
                },
                {
                    label: 'connected-load-failed',
                    labelEn: 'connected-load-failed',
                    route: 'mobile-settings-detail.html?view=connected-dapps&scenario=connected-load-failed',
                },
                {
                    label: 'connected-revoke-failed',
                    labelEn: 'connected-revoke-failed',
                    route: 'mobile-settings-detail.html?view=connected-dapps&scenario=connected-revoke-failed&review=connected',
                },
                {
                    label: '空列表',
                    labelEn: 'Empty list',
                    route: 'mobile-settings-detail.html?view=connected-dapps&review=empty',
                },
                {
                    label: '已连接应用',
                    labelEn: 'Connected apps',
                    route: 'mobile-settings-detail.html?view=connected-dapps&review=connected',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS16',
            group: 'settings',
            title: '设置首页',
            titleEn: 'Settings Home',
            entry: '原生 Settings Home 分组与条件 Lock；锁定直接进入 SessionGate。',
            entryEn: 'Settings root → native menu groups, account count and conditional Lock now.',
            kind: 'state',
            route: 'mobile-settings.html',
            examples: [
                {
                    label: 'support-error',
                    labelEn: 'support-error',
                    route: 'mobile-settings.html?scenario=support-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS17',
            group: 'settings',
            title: '通用设置',
            titleEn: 'General settings',
            entry: 'Settings → General',
            entryEn: 'Settings → General → edit and save application preferences.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=general',
            examples: [
                { label: '默认流程', labelEn: 'General', route: 'mobile-settings-detail.html?view=general' },
                {
                    label: 'preferences-unavailable',
                    labelEn: 'preferences-unavailable',
                    route: 'mobile-settings-detail.html?view=general&scenario=preferences-unavailable',
                },
                {
                    label: 'preferences-save-failed',
                    labelEn: 'preferences-save-failed',
                    route: 'mobile-settings-detail.html?view=general&scenario=preferences-save-failed',
                },
                {
                    label: 'quote-unavailable',
                    labelEn: 'quote-unavailable',
                    route: 'mobile-settings-detail.html?view=general&scenario=quote-unavailable',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS18',
            group: 'settings',
            title: '主题选择',
            titleEn: 'Appearance and theme',
            entry: 'General → Theme',
            entryEn: 'General → Appearance → Light, Dark, System or the controlled image palette option.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=appearance',
            examples: [
                { label: '默认流程', labelEn: 'Appearance', route: 'mobile-settings-detail.html?view=appearance' },
                {
                    label: 'saved-palette',
                    labelEn: 'saved-palette',
                    route: 'mobile-settings-detail.html?view=appearance&scenario=saved-palette',
                },
                {
                    label: 'image-unavailable',
                    labelEn: 'image-unavailable',
                    route: 'mobile-settings-detail.html?view=appearance&scenario=image-unavailable',
                },
                {
                    label: 'image-error',
                    labelEn: 'image-error',
                    route: 'mobile-settings-detail.html?view=appearance&scenario=image-error',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS19',
            group: 'settings',
            title: '语言选择',
            titleEn: 'Language selection',
            entry: 'General → Language',
            entryEn:
                'General → Language. English, Simplified Chinese and Traditional Chinese contain full native copy.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=language',
            examples: [
                { label: '默认流程', labelEn: 'Language', route: 'mobile-settings-detail.html?view=language' },
                { label: '简体中文', labelEn: 'Language', route: 'mobile-settings-detail.html?view=language&lang=zh' },
                {
                    label: '繁体中文',
                    labelEn: 'Language',
                    route: 'mobile-settings-detail.html?view=language&lang=zh-TW',
                },
                {
                    label: 'Afrikaans / English fallback',
                    labelEn: 'Afrikaans / English fallback',
                    route: 'mobile-settings-detail.html?view=language&lang=af',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS20',
            group: 'settings',
            title: '高级设置',
            titleEn: 'Advanced settings',
            entry: 'Settings → Advanced',
            entryEn: 'Settings → Advanced → Developer Mode, network details and session information.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=advanced',
            examples: [
                { label: '默认流程', labelEn: 'Advanced', route: 'mobile-settings-detail.html?view=advanced' },
                {
                    label: 'network-readonly',
                    labelEn: 'network-readonly',
                    route: 'mobile-settings-detail.html?view=advanced&scenario=network-readonly',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS21',
            group: 'settings',
            title: '开发者模式确认',
            titleEn: 'Developer Mode confirmation',
            entry: 'Advanced → Developer Mode 开关',
            entryEn: 'Advanced → change Developer Mode → warning, fresh authorization and confirmation.',
            kind: 'sheet',
            route: 'mobile-settings-detail.html?view=advanced',
            examples: [
                { label: '默认流程', labelEn: 'Advanced', route: 'mobile-settings-detail.html?view=advanced' },
                {
                    label: 'node-unavailable',
                    labelEn: 'node-unavailable',
                    route: 'mobile-settings-detail.html?view=advanced&scenario=node-unavailable',
                },
                {
                    label: 'network-context-changed',
                    labelEn: 'network-context-changed',
                    route: 'mobile-settings-detail.html?view=advanced&scenario=network-context-changed',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS22',
            group: 'settings',
            title: '网络设置和节点列表',
            titleEn: 'Network settings and node status',
            entry: 'Advanced → Network；启动阶段也可无返回按钮使用',
            entryEn: 'Settings → Network, or first-use network selection. Inspect managed nodes and status.',
            kind: 'sheet',
            route: 'mobile-settings-detail.html?view=network',
            examples: [
                { label: '默认流程', labelEn: 'Network', route: 'mobile-settings-detail.html?view=network' },
                {
                    label: 'network-readonly',
                    labelEn: 'network-readonly',
                    route: 'mobile-settings-detail.html?view=network&scenario=network-readonly',
                },
                {
                    label: 'network-checking',
                    labelEn: 'network-checking',
                    route: 'mobile-settings-detail.html?view=network&scenario=network-checking',
                },
                {
                    label: 'network-cooldown',
                    labelEn: 'network-cooldown',
                    route: 'mobile-settings-detail.html?view=network&scenario=network-cooldown',
                },
                {
                    label: 'network-wrong-network',
                    labelEn: 'network-wrong-network',
                    route: 'mobile-settings-detail.html?view=network&scenario=network-wrong-network',
                },
                {
                    label: '首次网络确认（无返回按钮）',
                    labelEn: 'Network',
                    route: 'mobile-settings-detail.html?view=network&context=first',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS23',
            group: 'settings',
            title: '网络和节点切换弹层',
            titleEn: 'Switch network or node',
            entry: 'Home 网络入口；dApp 网站连接菜单 → Switch network',
            entryEn: 'Home → tap the network name to open the shared network/node sheet.',
            kind: 'state',
            route: 'mobile-demo-1-1.html',
            examples: [{ label: '默认流程', labelEn: 'Scenario', route: 'mobile-demo-1-1.html' }],
            prerequisite: '点击 Home 顶部网络按钮。',
            prerequisiteEn: '',
        },
        {
            id: 'DS24',
            group: 'settings',
            title: '添加选择和删除节点确认',
            titleEn: 'Add, select or remove a node',
            entry: '网络列表添加、选择或删除操作',
            entryEn: 'Network settings → nodes → add, select or remove a custom endpoint.',
            kind: 'sheet',
            route: 'mobile-network-nodes.html',
            examples: [
                { label: '默认流程', labelEn: 'Scenario', route: 'mobile-network-nodes.html' },
                {
                    label: 'node-wrong-network',
                    labelEn: 'node-wrong-network',
                    route: 'mobile-network-nodes.html?scenario=node-wrong-network',
                },
                {
                    label: 'node-unavailable',
                    labelEn: 'node-unavailable',
                    route: 'mobile-network-nodes.html?scenario=node-unavailable',
                },
                {
                    label: '待备份优先进入恢复备份',
                    labelEn: 'Pending backup opens recovery first',
                    route: 'mobile-network-nodes.html?scenario=pending-backup',
                },
                {
                    label: 'pending-submission',
                    labelEn: 'pending-submission',
                    route: 'mobile-network-nodes.html?scenario=pending-submission',
                },
            ],
            prerequisite: 'SessionGate 上层优先分流：有待备份账户时先进入恢复备份流程，不显示节点页内错误。',
            prerequisiteEn:
                'The pending-backup scenario opens recovery first through SessionGate, before the node page.',
        },
        {
            id: 'DS25',
            group: 'settings',
            title: '隐私设置',
            titleEn: 'Privacy settings',
            entry: 'Settings → Privacy',
            entryEn: 'Settings → Privacy. Token images, account avatars and dApp logos are independent choices.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=privacy',
            examples: [
                { label: '默认流程', labelEn: 'Privacy', route: 'mobile-settings-detail.html?view=privacy' },
                {
                    label: 'privacy-unavailable',
                    labelEn: 'privacy-unavailable',
                    route: 'mobile-settings-detail.html?view=privacy&scenario=privacy-unavailable',
                },
                {
                    label: 'privacy-save-failed',
                    labelEn: 'privacy-save-failed',
                    route: 'mobile-settings-detail.html?view=privacy&scenario=privacy-save-failed',
                },
                {
                    label: 'dapp-logos-unavailable',
                    labelEn: 'dapp-logos-unavailable',
                    route: 'mobile-settings-detail.html?view=privacy&scenario=dapp-logos-unavailable',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS26',
            group: 'settings',
            title: '启用外部账户头像确认',
            titleEn: 'External account avatar consent',
            entry: '尝试开启账户头像，且未接受当前披露版本 2',
            entryEn: 'Privacy → enable external account avatars → review the consent prompt.',
            kind: 'page',
            route: 'mobile-settings-detail.html?view=privacy',
            examples: [
                { label: '默认流程', labelEn: 'Privacy', route: 'mobile-settings-detail.html?view=privacy' },
                {
                    label: 'privacy-save-failed',
                    labelEn: 'privacy-save-failed',
                    route: 'mobile-settings-detail.html?view=privacy&scenario=privacy-save-failed',
                },
            ],
            prerequisite: '首次开启账户头像，或将 consentVersion 控制为旧版本；当前 v2 再启用不弹窗。',
            prerequisiteEn: '',
        },
        {
            id: 'DS27',
            group: 'settings',
            title: '会话日志',
            titleEn: 'Session logs',
            entry: 'Advanced 开启 Developer Mode → Session logs',
            entryEn: 'Advanced → Session logs. Developer Mode is required; refresh, download or clear local logs.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=logs',
            examples: [
                { label: '默认流程', labelEn: 'Logs', route: 'mobile-settings-detail.html?view=logs' },
                {
                    label: 'logs-read-failed',
                    labelEn: 'logs-read-failed',
                    route: 'mobile-settings-detail.html?view=logs&scenario=logs-read-failed',
                },
                {
                    label: 'logs-export-failed',
                    labelEn: 'logs-export-failed',
                    route: 'mobile-settings-detail.html?view=logs&scenario=logs-export-failed',
                },
                {
                    label: 'logs-clear-failed',
                    labelEn: 'logs-clear-failed',
                    route: 'mobile-settings-detail.html?view=logs&scenario=logs-clear-failed',
                },
            ],
            prerequisite: '先在 Advanced 启用开发者模式，再打开日志分支。',
            prerequisiteEn: 'Enable Developer Mode in Advanced settings to inspect this page.',
        },
        {
            id: 'DS28',
            group: 'settings',
            title: '条款与条件',
            titleEn: 'Terms and conditions',
            entry: 'Settings → Terms & Conditions',
            entryEn: 'Settings → Terms. The current document state does not invent an acceptance action.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=terms',
            examples: [
                { label: '默认流程', labelEn: 'Terms', route: 'mobile-settings-detail.html?view=terms' },
                {
                    label: 'terms-invalid',
                    labelEn: 'terms-invalid',
                    route: 'mobile-settings-detail.html?view=terms&scenario=terms-invalid',
                },
            ],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS29',
            group: 'settings',
            title: '问题与支持及打开失败页',
            titleEn: 'Support and opening failure',
            entry: 'Settings → Questions & Support',
            entryEn: 'Settings → Support. The fallback page handles an unavailable external website.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=support',
            examples: [{ label: '默认流程', labelEn: 'Support', route: 'mobile-settings-detail.html?view=support' }],
            prerequisite: '',
            prerequisiteEn: '',
        },
        {
            id: 'DS30',
            group: 'settings',
            title: '关于 Fresnica',
            titleEn: 'About Fresnica',
            entry: 'Settings → About；Advanced → About',
            entryEn: 'Settings → About. Project, wallet tagline and current network.',
            kind: 'state',
            route: 'mobile-settings-detail.html?view=about',
            examples: [{ label: '默认流程', labelEn: 'About', route: 'mobile-settings-detail.html?view=about' }],
            prerequisite: '',
            prerequisiteEn: '',
        },
    ];
    /* COVERAGE_DATA_END */
    const prefix = 'fresnica-flow-20261130:';
    const params = new URLSearchParams(location.search);
    let group = params.get('group') || 'all',
        search = params.get('q') || '',
        noticeTimer;
    let theme = params.get('theme') || S.settings().themeMode || 'light';
    if (!['light', 'dark'].includes(theme))
        theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    const copy = {
        skip: ['Skip to page list', '跳到页面列表', '跳到頁面清單'],
        edition: ['Interface Flow 1.1', '界面流程1.1', '界面流程1.1'],
        browse: ['BROWSE FLOWS', '浏览流程', '瀏覽流程'],
        old: ['Interface Flow 1.0', '界面流程1.0', '界面流程1.0'],
        preserved: ['Original preview preserved', '旧版内容完整保留', '舊版內容完整保留'],
        pageIndex: ['Pages & flows', '页面与流程', '頁面與流程'],
        light: ['Light', '浅色', '淺色'],
        dark: ['Dark', '深色', '深色'],
        eyebrow: ['DOCUMENT-ALIGNED INTERACTIVE PREVIEW', '按核验文档还原的交互预览', '按核驗文件還原的互動預覽'],
        headline: [
            'Start at the beginning. Explore every flow.',
            '从入口开始，走完每条流程。',
            '從入口開始，走完每條流程。',
        ],
        description: [
            'The existing visual style, with accounts, assets, transactions, dApps and settings organized around the audited native screens and copy.',
            '延续现有视觉风格，按原生页面与文案组织账户、资产、交易、dApps 和设置。',
            '延續現有視覺風格，依原生頁面與文案組織帳戶、資產、交易、dApps 與設定。',
        ],
        start: ['Start first-use flow', '开始首次使用流程', '開始首次使用流程'],
        openWallet: ['Open wallet Home', '进入钱包首页', '進入錢包首頁'],
        entries: ['Pages and conditional states', '页面与条件状态条目', '頁面與條件狀態條目'],
        groupCount: ['8 flow groups', '8 个流程分组', '8 個流程分組'],
        sampleNotice: [
            'This preview uses controlled public samples for UI and navigation only. It does not create real keys, sign or submit transactions. Do not enter real recovery phrases, private keys or passphrases.',
            '本版本使用受控公开样例，只模拟页面信息、交互与跳转；不生成真实密钥，不执行真实签名或提交交易。请勿输入真实助记词、私钥或口令。',
            '本版本使用受控公開樣例，僅模擬頁面資訊、互動與跳轉；不產生真實金鑰，不執行真實簽署或提交交易。請勿輸入真實恢復短語、私鑰或口令。',
        ],
        allPages: ['All pages & states', '全部页面与状态', '全部頁面與狀態'],
        reset: ['Reset this preview', '重置本版本样例', '重設本版本樣例'],
        searchLabel: ['Search pages or audit IDs', '搜索页面或核验编号', '搜尋頁面或核驗編號'],
        searchPlaceholder: [
            'Search pages, audit IDs or scenarios…',
            '搜索页面、核验编号或场景…',
            '搜尋頁面、核驗編號或情境…',
        ],
        clearSearch: ['Clear search', '清除搜索', '清除搜尋'],
        groupLabel: ['Flow group', '流程分组', '流程分組'],
        scopeTitle: ['Scope', '范围说明', '範圍說明'],
        scopeBody: [
            'AS26 WalletReady and W51 legacy full asset details are not connected to native business navigation. They are explicitly out of scope, with no placeholder pages. Sheets, authorization and result states follow their actual entry actions.',
            'AS26 WalletReady 与 W51 旧版资产完整详情屏未接入原生业务导航，明确不适用，不另建伪页面。弹层、授权和结果状态沿实际入口操作进入。',
            'AS26 WalletReady 與 W51 舊版資產完整詳情頁未接入原生業務導航，明確不適用，不另建偽頁面。彈層、授權和結果狀態沿實際入口操作進入。',
        ],
        stateNote: [
            'This version keeps its account, network and preference samples between visits. Reset them manually when starting a new check; the original V3 remains unaffected.',
            '样例会保留本版本的账户、网络与偏好状态。需要从头检查时，可手动重置；该操作不会影响旧版 V3。',
            '樣例會保留本版本的帳戶、網路與偏好狀態。需要從頭檢查時，可手動重設；此操作不會影響舊版 V3。',
        ],
        resetTitle: ['Reset this preview’s samples?', '重置本版本的样例状态？', '重設本版本的樣例狀態？'],
        resetBody: [
            'Remove this version’s saved account, contact, network, preference and flow samples, then restore the initial fixtures. The original V3 content and state will remain unchanged.',
            '清除本版本保存的账户、联系人、网络、偏好和流程进度，再恢复初始样例。旧版 V3 的内容与状态不受影响。',
            '清除本版本儲存的帳戶、聯絡人、網路、偏好和流程進度，再恢復初始樣例。舊版 V3 的內容與狀態不受影響。',
        ],
        cancel: ['Cancel', '取消', '取消'],
        resetConfirm: ['Reset samples', '确认重置样例', '確認重設樣例'],
        resetDone: [
            'Preview samples reset. The original V3 was not changed.',
            '本版本样例已重置，旧版 V3 未改变。',
            '本版本樣例已重設，舊版 V3 未變更。',
        ],
        resetFailed: [
            'Browser storage is unavailable. The samples could not be reset.',
            '浏览器存储不可用，未能完成样例重置。',
            '瀏覽器儲存空間無法使用，未能完成樣例重設。',
        ],
        open: ['Open flow', '打开流程', '開啟流程'],
        sample: ['UI sample', '交互样例', '互動樣例'],
        scenes: ['Scenario entries', '场景入口', '情境入口'],
        noMatch: ['No matching entries', '没有匹配的条目', '沒有符合的條目'],
        noMatchHint: [
            'Try a title, AS / W / DS / RT ID, or another flow group.',
            '试试页面名称、AS / W / DS / RT 编号，或其他流程分组。',
            '試試頁面名稱、AS / W / DS / RT 編號，或其他流程分組。',
        ],
        pending: ['Entry pending integration', '入口待集成', '入口待整合'],
        results: ['entries shown', '个条目', '個條目'],
        linked: ['linked entries', '个已接入入口', '個已接入入口'],
        prerequisites: ['Entry condition', '进入条件', '進入條件'],
        defaultEntry: [
            'Open the entry screen and follow the controls to this state.',
            '打开入口页面后，沿对应控件进入此状态。',
            '開啟入口頁面後，沿對應控制項進入此狀態。',
        ],
        page: ['Screen', '页面', '頁面'],
        sheet: ['Sheet / dialog', '弹层 / 确认', '彈層 / 確認'],
        state: ['Flow state', '流程状态', '流程狀態'],
    };
    const text = (key) => {
        const value = copy[key] || [key, key, key];
        return value[I.locale() === 'zh-TW' ? 2 : I.locale() === 'zh' ? 1 : 0];
    };
    Object.assign(copy, {
        sampleGuide: ['Public samples for checking the flows', '用于检查的样例输入', '用於檢查的樣例輸入'],
        sampleGuideHint: [
            'These are public test strings. For backup verification, enter the words at the positions shown on the page. The same samples can be used for import.',
            '下面均为公开测试文本。备份验证请按页面随机提示的词位填写；导入也可使用这些样例。',
            '以下均為公開測試文字。備份驗證請依頁面隨機提示的詞位填寫；匯入也可使用這些樣例。',
        ],
        samplePassphrase: ['Sample App Passphrase', '样例 App 口令', '樣例 App 口令'],
        samplePhrase: ['Invalid BIP39 display labels', '无效 BIP39 展示标签', '無效 BIP39 展示標籤'],
        sampleSecret: ['Secret placeholder marker', '私钥占位标记', '私鑰佔位標記'],
        sampleAddress: [
            'Existing account address (duplicate-add check)',
            '已有账户地址（重复添加校验）',
            '已有帳戶地址（重複新增檢查）',
        ],
        sampleNewAddress: [
            'New watch-only address (first addition)',
            '新增只读账户地址（首次添加）',
            '新增唯讀帳戶地址（首次新增）',
        ],
    });
    const local = (en, zh, tw = zh) => (I.locale() === 'en' ? en : I.locale() === 'zh-TW' ? tw : zh);
    const esc = (value) =>
        String(value ?? '').replace(
            /[&<>"']/g,
            (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
        );
    const paths = {
        grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
        start: '<path d="m9 5 11 7-11 7V5Z"/><path d="M4 5v14"/>',
        accounts: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M16 15h2"/>',
        assets: '<circle cx="12" cy="12" r="9"/><path d="M8 9h8l-8 6h8"/>',
        send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
        swap: '<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
        contacts: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 3v18M11 9h6M11 13h6"/>',
        dapps: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z"/>',
        settings: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6"/>',
        home: '<path d="m3 10 9-7 9 7v10H3V10Z"/><path d="M9 20v-7h6v7"/>',
    };
    const icon = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || paths.grid) + '</svg>';
    const groups = [
        { id: 'all', icon: 'grid', en: 'All flows', zh: '全部流程', tw: '全部流程' },
        { id: 'start', icon: 'start', en: 'First use & session', zh: '首次使用与会话', tw: '首次使用與工作階段' },
        { id: 'accounts', icon: 'accounts', en: 'Accounts & security', zh: '账户与安全', tw: '帳戶與安全' },
        { id: 'assets', icon: 'assets', en: 'Wallet & assets', zh: '钱包与资产', tw: '錢包與資產' },
        { id: 'send', icon: 'send', en: 'Send & receive', zh: '发送与收款', tw: '傳送與收款' },
        { id: 'swap', icon: 'swap', en: 'Swap & activity', zh: '兑换与活动', tw: '兌換與活動' },
        { id: 'contacts', icon: 'contacts', en: 'Contacts', zh: '通讯录', tw: '通訊錄' },
        { id: 'dapps', icon: 'dapps', en: 'dApps & Actions', zh: 'dApps 与 Actions', tw: 'dApps 與 Actions' },
        { id: 'settings', icon: 'settings', en: 'Settings', zh: '设置', tw: '設定' },
    ];
    if (!groups.some((item) => item.id === group)) group = 'all';
    const groupName = (item) => local(item.en, item.zh, item.tw);
    const routeUrl = (route, audit) => {
        const target = new URL(route, location.href);
        if (!target.searchParams.has('lang')) target.searchParams.set('lang', I.chosenLocale());
        if (audit) target.searchParams.set('audit', audit);
        target.searchParams.set('theme', theme);
        target.searchParams.delete('quick');
        return target.href;
    };
    const labels = {
        'received-usdc': ['Received USDC', '收到 USDC', '收到 USDC'],
        'sent-xlm': ['Sent XLM', '发送 XLM', '傳送 XLM'],
        'swapped-xlm': ['Swap', '兑换', '兌換'],
        'trust-usdc': ['Trustline change', '信任线变更', '信任線變更'],
        'offer-usdc': ['Sell order change', '卖单变更', '賣單變更'],
        'pool-exit': ['Liquidity pool withdrawal', '流动性池取出', '流動性池提領'],
        'account-create': ['Account funding', '账户入资', '帳戶入資'],
        'contract-call': ['Contract invocation', '合约调用', '合約呼叫'],
        'failed-payment': ['Failed payment', '付款失败', '付款失敗'],
        'claim-created': ['Claimable balance created', '创建可领取余额', '建立可領取餘額'],
        'claim-received': ['Balance claimed', '领取余额', '領取餘額'],
        'claim-unknown': ['Claimed amount unavailable', '领取金额不可用', '領取金額無法取得'],
        'claim-clawback': ['Claimable balance clawed back', '收回可领取余额', '收回可領取餘額'],
        clawback: ['Asset clawback', '资产收回', '資產收回'],
        'trust-authorized': ['Trustline authorization', '信任线授权', '信任線授權'],
        'trust-flags': ['Trustline flag changes', '信任线标志变更', '信任線旗標變更'],
        'sponsorship-begin': ['Sponsorship started', '开启赞助范围', '開啟贊助範圍'],
        'sponsorship-end': ['Sponsorship ended', '结束赞助范围', '結束贊助範圍'],
        'account-options': ['Account options change', '账户配置变更', '帳戶設定變更'],
        'account-merge': ['Account merge', '账户合并', '帳戶合併'],
        'sponsorship-revoked': ['Sponsorship revoked', '撤销赞助', '撤銷贊助'],
        'historical-inflation': ['Historical inflation', '历史通胀操作', '歷史通膨操作'],
        'data-change': ['Account data change', '账户数据变更', '帳戶資料變更'],
        'extend-ttl': ['Ledger lifetime extended', '延长账本条目有效期', '延長帳本項目有效期'],
        'restore-entries': ['Archived entries restored', '恢复归档条目', '還原封存項目'],
        'sequence-bump': ['Sequence number update', '调整序列号', '調整序號'],
        'contract-create': ['Contract creation', '创建合约', '建立合約'],
        'contract-constructor': ['Contract with constructor', '使用构造器创建合约', '使用建構函式建立合約'],
        'contract-upload': ['Contract code upload', '上传合约代码', '上傳合約程式碼'],
        'contract-events-unavailable': ['Contract events unavailable', '合约事件不可用', '合約事件無法取得'],
        'unsupported-shape': ['Unsupported operation format', '不支持的操作格式', '不支援的操作格式'],
        未找到: ['Operation not found', '未找到操作', '找不到操作'],
        账户不相关: ['Unrelated account', '与当前账户无关', '與目前帳戶無關'],
        余额待刷新: ['Cached balances', '余额待刷新', '餘額待更新'],
        默认流程: ['Default', '默认'],
        '新钱包（未入金）': ['New wallet (unfunded)', '新钱包（未入金）', '新錢包（未入金）'],
        有资产: ['With assets', '有资产', '有資產'],
        '默认/空列表': ['Current permissions', '当前授权'],
        简体中文: ['Simplified Chinese', '简体中文'],
        繁体中文: ['Traditional Chinese', '繁体中文'],
        'FEX 固定手动浏览器': ['Manual FEX browser', 'FEX 手动浏览器'],
        '首次网络确认（无返回按钮）': ['First network confirmation', '首次网络确认'],

        'wrong-passphrase': ['Wrong passphrase', '口令错误'],
        'save-error': ['Save failure', '保存失败'],
        'invalid-material': ['Invalid recovery material', '恢复材料无效'],
        'resume-error': ['Resume failure', '恢复备份失败'],
        'system-auth-repair': ['System authentication repair', '系统认证需修复'],
        'biometric-unavailable': ['Biometrics unavailable', '生物识别不可用'],
        'biometric-error': ['Biometric failure', '生物识别失败'],
        'select-error': ['Selection failure', '选择失败'],
        'copy-error': ['Copy failure', '复制失败', '複製失敗'],
        'visibility-error': ['Visibility failure', '可见性保存失败'],
        'rename-error': ['Rename failure', '重命名失败'],
        'pending-transaction': ['Pending transaction', '交易尚未完成'],
        'delete-error': ['Delete failure', '删除失败'],
        'no-source': ['No recovery source', '无恢复来源'],
        'backup-default-error': ['Default selection failure', '默认账户选择失败'],
        'account-exists': ['Account already exists', '账户已存在'],
        'account-hidden': ['Account is hidden', '账户已隐藏'],
        'protected-missing': ['Protected signer missing', '受保护签名器缺失'],
        'default-error': ['Default selection failure', '默认账户选择失败'],
        'source-unavailable': ['Source unavailable', '来源不可用'],
        'security-unavailable': ['Security unavailable', '安全服务不可用'],
        developer: ['Developer Mode', '开发者模式'],
        'multiple-signers': ['Multiple recovery signers', '多个恢复签名器'],
        'recovery-unavailable': ['Recovery unavailable', '无可用恢复材料'],
        'recovery-error': ['Recovery failure', '恢复材料读取失败'],
        'change-error': ['Passphrase change failure', '口令修改失败'],
        'contacts-empty': ['Empty address book', '通讯录为空'],
        'storage-error': ['Storage failure', '本地存储失败'],
        'camera-checking': ['Checking camera', '正在检查相机'],
        'camera-granted': ['Camera available', '相机可用'],
        'camera-denied': ['Camera denied', '相机权限拒绝'],
        'camera-blocked': ['Camera blocked', '相机权限受限'],
        'camera-error': ['Camera failure', '相机错误'],
        'scan-invalid': ['Invalid QR code', '无效二维码'],
        'support-error': ['Support opening failure', '支持网站打开失败'],
        启动错误: ['Startup error', '启动错误'],
        首次完整流程: ['Complete first-use flow', '首次完整流程'],
        锁定: ['Locked', '锁定'],
        待备份: ['Pending backup', '待备份'],
        'Home 空网络': ['Home without accounts', 'Home 空网络'],
        'Activity 空网络': ['Activity without accounts', 'Activity 空网络'],
        'dApps 可浏览': ['Browse dApps', 'dApps 可浏览'],
        'iOS 无截屏设置': ['iOS without screenshot setting', 'iOS 无截屏设置'],
    };
    const sceneLabel = (item) =>
        labels[item.label]
            ? local(...labels[item.label])
            : String(I.locale() === 'en' ? item.labelEn || item.label : item.label).replace(/[_-]/g, ' ');
    const titleLabel = (row) => local(row.titleEn || row.title, row.title, row.id === 'AS11' ? '帳戶清單' : row.title);
    // Reuse the generated coverage data on real examples. Do not boot the directory UI there.
    window.FresnicaFlowScenes = Object.freeze({ records, sceneLabel, titleLabel });
    if (!document.querySelector('#flow-records')) return;
    function syncUrl() {
        const url = new URL(location.href);
        url.searchParams.delete('quick');
        if (group === 'all') url.searchParams.delete('group');
        else url.searchParams.set('group', group);
        if (!search) url.searchParams.delete('q');
        else url.searchParams.set('q', search);
        url.searchParams.set('lang', I.chosenLocale());
        url.searchParams.set('theme', theme);
        history.replaceState(null, '', url.href);
    }
    function renderGroups() {
        const count = (id) => (id === 'all' ? records.length : records.filter((row) => row.group === id).length);
        document.querySelector('#flow-group-nav').innerHTML = groups
            .map(
                (item) =>
                    '<button type="button" data-flow-group="' +
                    item.id +
                    '" aria-pressed="' +
                    (group === item.id) +
                    '">' +
                    icon(item.icon) +
                    '<span>' +
                    esc(groupName(item)) +
                    '</span><small>' +
                    count(item.id) +
                    '</small></button>'
            )
            .join('');
        document.querySelector('#flow-mobile-group').innerHTML = groups
            .map(
                (item) =>
                    '<option value="' +
                    item.id +
                    '"' +
                    (group === item.id ? ' selected' : '') +
                    '>' +
                    esc(groupName(item)) +
                    ' · ' +
                    count(item.id) +
                    '</option>'
            )
            .join('');
    }
    function renderRecords() {
        const term = search.trim().toLowerCase();
        const filtered = records.filter(
            (row) =>
                (group === 'all' || row.group === group) &&
                (!term ||
                    [
                        row.id,
                        row.title,
                        row.titleEn,
                        row.entry,
                        row.entryEn,
                        ...(row.examples || []).map((item) => item.label),
                    ]
                        .join(' ')
                        .toLowerCase()
                        .includes(term))
        );
        document.querySelector('#flow-result-count').textContent =
            filtered.length +
            ' / ' +
            records.length +
            ' ' +
            text('results') +
            ' · ' +
            records.filter((row) => row.route).length +
            ' ' +
            text('linked');
        document.querySelector('#flow-clear-search').hidden = !search;
        const selectedGroup = groups.find((item) => item.id === group);
        document.querySelector('#flow-browser-title').textContent =
            group === 'all' ? text('allPages') : groupName(selectedGroup);
        const container = document.querySelector('#flow-records');
        if (!filtered.length) {
            container.innerHTML =
                '<div class="flow-empty-results"><h3>' +
                esc(text('noMatch')) +
                '</h3><p>' +
                esc(text('noMatchHint')) +
                '</p></div>';
            return;
        }
        const card = (row) => {
            const examples = row.examples || [];
            const entry = local(row.entryEn || text('defaultEntry'), row.entry || text('defaultEntry'));
            const prerequisite = local(row.prerequisiteEn || '', row.prerequisite || '');
            return (
                '<article class="flow-entry" id="audit-' +
                esc(row.id) +
                '"><div class="flow-entry-top"><span class="flow-audit-id">' +
                esc(row.id) +
                '</span><span class="flow-surface-tag">' +
                esc(text(row.kind || 'state')) +
                '</span></div><h4>' +
                esc(titleLabel(row)) +
                '</h4><p class="flow-entry-hint">' +
                esc(entry) +
                '</p><div class="flow-entry-bottom">' +
                (row.route
                    ? '<a class="flow-entry-open" data-flow-route="' +
                      esc(row.id) +
                      '" href="' +
                      esc(routeUrl(row.route, row.id)) +
                      '">' +
                      esc(text('open')) +
                      '<span aria-hidden="true">↗</span></a><small>' +
                      esc(text('sample')) +
                      '</small>'
                    : '<span>' + esc(text('pending')) + '</span>') +
                '</div>' +
                (examples.length
                    ? '<details><summary>' +
                      esc(text('scenes')) +
                      ' <span>(' +
                      examples.length +
                      ')</span></summary><div class="flow-scenario-chips">' +
                      examples
                          .map(
                              (item) =>
                                  '<a href="' +
                                  esc(routeUrl(item.route, row.id)) +
                                  '">' +
                                  esc(sceneLabel(item)) +
                                  '</a>'
                          )
                          .join('') +
                      '</div>' +
                      (prerequisite
                          ? '<p class="flow-entry-prerequisite">' +
                            esc(text('prerequisites')) +
                            ': ' +
                            esc(prerequisite) +
                            '</p>'
                          : '') +
                      '</details>'
                    : prerequisite
                      ? '<p class="flow-entry-prerequisite">' +
                        esc(text('prerequisites')) +
                        ': ' +
                        esc(prerequisite) +
                        '</p>'
                      : '') +
                '</article>'
            );
        };
        container.innerHTML = groups
            .filter((item) => item.id !== 'all')
            .map((item) => {
                const entries = filtered.filter((row) => row.group === item.id);
                return entries.length
                    ? '<section class="flow-entry-group" aria-labelledby="flow-group-' +
                          item.id +
                          '"><header class="flow-group-heading"><h3 id="flow-group-' +
                          item.id +
                          '">' +
                          icon(item.icon) +
                          esc(groupName(item)) +
                          '</h3><small>' +
                          entries.length +
                          ' ' +
                          esc(text('results')) +
                          '</small></header><div class="flow-entry-grid">' +
                          entries.map(card).join('') +
                          '</div></section>'
                    : '';
            })
            .join('');
    }
    function render() {
        document.documentElement.dataset.indexTheme = theme;
        document.documentElement.lang = I.locale() === 'zh' ? 'zh-CN' : I.locale();
        document.title = 'Fresnica — ' + text('edition') + ' · ' + text('pageIndex');
        document.querySelectorAll('[data-copy]').forEach((node) => {
            node.textContent = text(node.dataset.copy);
        });
        document.querySelector('#flow-search').placeholder = text('searchPlaceholder');
        document.querySelector('#flow-clear-search').setAttribute('aria-label', text('clearSearch'));
        document.querySelector('#flow-group-nav').setAttribute('aria-label', text('groupLabel'));
        document.querySelector('#flow-mobile-group').setAttribute('aria-label', text('groupLabel'));
        document.querySelector('#flow-total').textContent = records.length;
        document.querySelectorAll('[data-index-language]').forEach((button) => {
            button.setAttribute('aria-pressed', String(I.locale() === button.dataset.indexLanguage));
        });
        document.querySelectorAll('button[data-index-theme]').forEach((button) => {
            button.setAttribute('aria-pressed', String(theme === button.dataset.indexTheme));
        });
        document.querySelectorAll('[data-quick-route]').forEach((anchor) => {
            anchor.href = routeUrl(anchor.dataset.quickRoute);
        });
        const quick = [
            ['home', 'Home', '首页', '首頁', 'mobile-demo-1-1.html'],
            ['send', 'Send', '发送', '傳送', 'mobile-send.html'],
            ['swap', 'Activity', '活动', '活動', 'mobile-activity.html'],
            ['dapps', 'dApps', 'dApps', 'dApps', 'mobile-dapps.html'],
            ['settings', 'Settings', '设置', '設定', 'mobile-settings.html'],
            ['grid', 'Responsive review', '响应式验收', '響應式驗收', 'responsive-review.html'],
        ];
        document.querySelector('#flow-shortcuts').innerHTML = quick
            .map(
                ([name, en, zh, tw, route]) =>
                    '<a href="' +
                    esc(routeUrl(route)) +
                    '">' +
                    icon(name) +
                    '<span>' +
                    esc(local(en, zh, tw)) +
                    '</span></a>'
            )
            .join('');
        renderGroups();
        renderRecords();
        syncUrl();
    }
    document.querySelector('#flow-search').value = search;
    document.querySelector('#flow-search').addEventListener('input', (event) => {
        search = event.target.value;
        renderRecords();
        syncUrl();
    });
    document.querySelector('#flow-clear-search').addEventListener('click', () => {
        search = '';
        document.querySelector('#flow-search').value = '';
        renderRecords();
        syncUrl();
        document.querySelector('#flow-search').focus();
    });
    document.querySelector('#flow-group-nav').addEventListener('click', (event) => {
        const button = event.target.closest('[data-flow-group]');
        if (!button) return;
        group = button.dataset.flowGroup;
        renderGroups();
        renderRecords();
        syncUrl();
        document.querySelector('[data-flow-group="' + group + '"]')?.focus();
    });
    document.querySelector('#flow-mobile-group').addEventListener('change', (event) => {
        group = event.target.value;
        renderGroups();
        renderRecords();
        syncUrl();
    });
    document.querySelectorAll('[data-index-language]').forEach((button) =>
        button.addEventListener('click', () => {
            I.setLocale(button.dataset.indexLanguage);
        })
    );
    document.querySelectorAll('button[data-index-theme]').forEach((button) =>
        button.addEventListener('click', () => {
            theme = button.dataset.indexTheme;
            S.saveSettings({ themeMode: theme });
            render();
        })
    );
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    const dialog = document.querySelector('#flow-reset-dialog');
    const closeDialog = () => {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
        document.querySelector('#flow-reset-open').focus();
    };
    document.querySelector('#flow-reset-open').addEventListener('click', () => {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
    });
    const notify = (message) => {
        const node = document.querySelector('#flow-index-notice');
        clearTimeout(noticeTimer);
        node.textContent = message;
        node.hidden = false;
        noticeTimer = setTimeout(() => {
            node.hidden = true;
        }, 5000);
    };
    document.querySelector('#flow-reset-confirm').addEventListener('click', () => {
        const language = I.chosenLocale();
        try {
            for (const storage of [localStorage, sessionStorage]) {
                const keys = [];
                for (let i = 0; i < storage.length; i += 1) {
                    const key = storage.key(i);
                    if (key?.startsWith(prefix)) keys.push(key);
                }
                keys.forEach((key) => storage.removeItem(key));
            }
            I.setLocale(language);
            localStorage.setItem(prefix + 'settings', JSON.stringify({ language, themeMode: theme }));
            closeDialog();
            notify(text('resetDone'));
        } catch {
            closeDialog();
            notify(text('resetFailed'));
        }
    });
    window.FresnicaFlowIndex = Object.freeze({
        count: records.length,
        entries: () =>
            records.map(({ id, route, examples, group: category }) => ({ id, route, examples, group: category })),
    });
    render();
})();
