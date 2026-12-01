/* Shared controls for Fresnica's static mobile screen gallery (no wallet operations). */
(() => {
    const pages = [
        {
            file: 'mobile-demo-1-1.html',
            en: 'Home',
            zh: '首页',
            subtitle: 'Wallet overview',
            subtitleZh: '钱包总览',
            kind: 'home',
        },
        {
            file: 'mobile-activity.html',
            en: 'Activity',
            zh: '交易活动',
            subtitle: 'Transaction history',
            subtitleZh: '交易历史',
            kind: 'activity',
        },
        {
            file: 'mobile-dapps.html',
            en: 'dApps',
            zh: '生态应用',
            subtitle: 'App connections',
            subtitleZh: '应用连接',
            kind: 'dapps',
        },
        {
            file: 'mobile-settings.html',
            en: 'Settings',
            zh: '设置',
            subtitle: 'Wallet preferences',
            subtitleZh: '钱包偏好设置',
            kind: 'settings',
        },
        {
            file: 'mobile-asset-details.html?asset=xlm',
            en: 'XLM details',
            zh: 'XLM 资产详情',
            subtitle: 'Native asset',
            subtitleZh: '原生资产',
            kind: 'asset',
        },
        {
            file: 'mobile-asset-details.html?asset=usdc',
            en: 'USDC details',
            zh: 'USDC 资产详情',
            subtitle: 'Issued asset',
            subtitleZh: '发行资产',
            kind: 'asset',
        },
        {
            file: 'mobile-transaction-details.html',
            en: 'Transaction details',
            zh: '交易详情',
            subtitle: 'Activity record',
            subtitleZh: '交易记录',
            kind: 'transaction',
        },
        {
            file: 'mobile-send.html',
            en: 'Send',
            zh: '发送',
            subtitle: 'Payment preview',
            subtitleZh: '付款示例',
            kind: 'send',
        },
        {
            file: 'mobile-receive.html',
            en: 'Receive',
            zh: '接收',
            subtitle: 'Address preview',
            subtitleZh: '地址示例',
            kind: 'receive',
        },
        {
            file: 'mobile-swap.html',
            en: 'Swap',
            zh: '兑换',
            subtitle: 'Exchange preview',
            subtitleZh: '兑换示例',
            kind: 'swap',
        },
        {
            file: 'mobile-network-nodes.html',
            en: 'Network & Nodes',
            zh: '网络与节点',
            subtitle: 'Connection settings',
            subtitleZh: '连接设置',
            kind: 'network',
        },
        {
            file: 'mobile-request.html',
            en: 'Payment requests',
            zh: '付款请求',
            subtitle: 'Request and review',
            subtitleZh: '创建与审阅',
            kind: 'reference',
        },
        {
            file: 'mobile-manage-assets.html',
            en: 'Manage assets',
            zh: '管理资产',
            subtitle: 'Trustlines and contracts',
            subtitleZh: '信任线与合约',
            kind: 'reference',
        },
        {
            file: 'mobile-markets.html',
            en: 'Markets',
            zh: '市场',
            subtitle: 'Orders and pools',
            subtitleZh: '订单与流动性池',
            kind: 'reference',
        },
    ];
    const file = location.pathname.split('/').pop() || 'mobile-demo-1-1.html';
    const assetParam = new URLSearchParams(location.search).get('asset')?.toLowerCase() || 'xlm';
    const route = file === 'mobile-asset-details.html' ? file + '?asset=' + assetParam : file;
    const current =
        pages.find((item) => item.file === route) ||
        (file === 'mobile-settings-detail.html'
            ? { file: 'mobile-settings.html', en: 'Settings', zh: '设置', kind: 'settings' }
            : file === 'mobile-asset-details.html'
              ? { file: route, en: 'Asset details', zh: '资产详情', kind: 'asset' }
              : file === 'mobile-dapp-browser.html'
                ? { file: 'mobile-dapps.html', en: 'dApp browser', zh: '应用浏览器', kind: 'dapps' }
                : pages[0]);
    const t = {
        Home: '首页',
        Activity: '活动',
        Actions: '操作',
        dApps: '应用',
        Settings: '设置',
        'Stellar Mainnet': 'Stellar 主网',
        'STELLAR / WALLET': 'STELLAR / 钱包',
        'WALLET / OVERVIEW': '钱包 / 总览',
        'Stellar assets, all in view.': '一览 Stellar 资产。',
        'Your assets': '我的资产',
        Add: '添加',
        'Stellar native asset': 'Stellar 原生资产',
        Reserved: '储备金额',
        Send: '发送',
        Swap: '兑换',
        Receive: '接收',
        'Quick Actions': '快捷操作',
        'Close actions': '关闭操作面板',
        'Native asset': '原生资产',
        'Issued asset': '发行资产',
        'Stellar-issued asset': 'Stellar 发行资产',
        'Transaction ID': '交易 ID',
        From: '支付',
        To: '获得',
        Tokens: '代币',
        Available: '可用',
        Balance: '余额',
        'Wallet Overview': '钱包总览',
        SuperWallet: 'SuperWallet',
        'My wallet': '我的钱包',
        Wallets: '钱包列表',
        'Total balance': '总余额',
        'Create wallet': '新建钱包',
        'Wallet name': '钱包名称',
        'Create demo wallet': '创建账户',
        'Preview only — no wallet keys are created.': '',
        'Wallet main navigation': '钱包主导航',
        FULLSCREEN: '全屏',
        Fullscreen: '全屏',
        'Exit fullscreen': '退出全屏',
        'Activity history': '交易记录',
        'Transaction history': '交易记录',
        'Filter activity': '筛选交易',
        'All activity': '全部记录',
        'Transaction type': '交易类型',
        'Close filter': '关闭筛选',
        'Your wallet activity': '钱包活动记录',
        'Recent activity': '最近活动',
        Today: '今天',
        Yesterday: '昨天',
        Earlier: '更早',
        'Received USDC': '收到 USDC',
        'Sent XLM': '发送 XLM',
        'Swapped XLM to USDC': 'XLM 兑换 USDC',
        'Received XLM': '收到 XLM',
        'Sent USDC': '发送 USDC',
        Received: '已收款',
        Sent: '已发送',
        Swapped: '已兑换',
        'Wallet transactions on Stellar.': 'Stellar 网络上的钱包交易。',
        'dApp connections': '应用连接',
        'Connect to Stellar apps': '连接 Stellar 应用',
        'Connected apps': '已连接的应用',
        'No connected apps': '暂无已连接应用',
        'Connect a dApp': '连接应用',
        'Review before connecting': '连接前查看请求',
        Website: '网站',
        Network: '网络',
        Permissions: '权限',
        'Connection review': '连接请求审阅',
        Close: '关闭',
        'Open a compatible Stellar app and review its request before connecting.':
            '打开兼容的 Stellar 应用，并在连接前审阅请求。',
        'Check the site, network and requested permissions before you approve.': '批准前确认网站、网络和请求的权限。',
        'This is an interface preview. No live app connection is made.': '',
        'Wallet preferences': '钱包偏好设置',
        'Manage your wallet': '管理你的钱包',
        GENERAL: '通用',
        PREFERENCES: '偏好',
        SECURITY: '安全',
        'Network status': '网络状态',
        Language: '语言',
        Appearance: '外观',
        Light: '浅色',
        Dark: '深色',
        English: '英文',
        Chinese: '中文',
        'Review before signing': '签名前确认',
        'Confirm transaction details': '核对交易详情',
        'About Fresnica': '关于 Fresnica',
        About: '关于',
        'Stellar wallet': 'Stellar 钱包',
        'Preview only — no live connection.': '',
        'View preferences from the gallery menu.': '可在左侧示例菜单中调整语言与主题。',
        'Illustrative transactions': '交易记录',
        'Preview only': '暂不可用',
        'Recently used dApps': '最近使用的应用',
        'Official shortcuts': '官方快捷功能',
        History: '交易记录',
        'Scan QR Code': '扫描二维码',
        'Popular apps': '热门应用',
        'Not selected': '未选择',
        'Wallet address': '钱包地址',
        Connect: '连接',
        'WALLET / ACTIVITY': '钱包 / 活动',
        'STELLAR / APPS': 'STELLAR / 应用',
        'WALLET / SETTINGS': '钱包 / 设置',
        Mainnet: '主网',
        'Nov 26': '11月26日',
        'Nov 25': '11月25日',
        'Received · USDC': '收到 · USDC',
        'Sent · XLM': '发送 · XLM',
        'Swapped · XLM / USDC': '兑换 · XLM / USDC',
        'Received · XLM': '收到 · XLM',
        'Wallet actions': '钱包操作',
        'My assets': '我的资产',
        'Recent transactions': '最近交易',
        'No transactions yet': '暂无交易',
        Assets: '资产',
        Explore: '探索',
        xApps: '应用',
        Setting: '设置',
        'FRESNICA / STELLAR WALLET': 'FRESNICA / STELLAR 钱包',
        'FRESNICA / WALLET HOME': 'FRESNICA / 钱包首页',
        'Fresnica home screen preview': 'Fresnica 首页示例',
    };
    // Keep accessible labels and tooltips in the selected gallery language,
    // including legacy bilingual attributes in the static reference markup.
    const accessibleLabels = {
        'Fullscreen preview': '全屏展示界面',
        'Exit fullscreen preview': '退出全屏预览',
        'Screen gallery menu': '示例页面菜单',
        'Switch preview screen': '切换示例页面',
        'Open screen menu': '打开页面菜单',
        'Close screen menu': '关闭页面菜单',
        'Switch wallet': '切换钱包',
        'Close wallet selector': '关闭钱包列表',
        'Back to wallets': '返回钱包列表',
        'Add asset': '添加资产',
        'Filter activity': '筛选交易',
        'Close filter': '关闭筛选',
        'Wallet main navigation': '钱包主导航',
        'Close actions': '关闭操作面板',
        'Connect a dApp': '连接应用',
        Close: '关闭',
        'Network and nodes settings': '网络与节点设置',
        'Back to Home': '返回首页',
        'Back to Activity': '返回交易记录',
        'Back to Settings': '返回设置',
        'Swap asset direction': '切换兑换方向',
        'Transaction type': '交易类型',
        'Connected apps': '已连接应用',
        'Popular apps': '热门应用',
        Preferences: '偏好设置',
        'Home screen 1.1': '首页示例 1.1',
        'Fresnica home screen 1.1 preview': 'Fresnica 首页 1.1 预览',
        'Fresnica home screen preview': 'Fresnica 首页预览',
        'Fresnica mobile wallet interface': 'Fresnica 移动钱包界面',
        'Fresnica SuperWallet homepage sample': 'Fresnica 钱包首页示例',
        'Stellar wallet home screen': 'Stellar 钱包首页',
        'Wallet actions': '钱包操作',
        'Wallet navigation preview': '钱包导航预览',
        'Current wallet': '当前钱包',
        'Token balances': '代币余额',
        'Activity history': '交易记录',
        'Fresnica Activity history preview': 'Fresnica 交易记录预览',
        'dApp connections': '应用连接',
        'Fresnica dApp connections preview': 'Fresnica 应用连接预览',
        'Wallet preferences': '钱包偏好设置',
        'Fresnica Wallet preferences preview': 'Fresnica 钱包偏好设置预览',
        'Swap preview': '兑换预览',
        'Fresnica Swap sample': 'Fresnica 兑换示例',
        'Send preview': '发送预览',
        'Fresnica Send sample': 'Fresnica 发送示例',
        'Receive preview': '接收预览',
        'Fresnica Receive sample': 'Fresnica 接收示例',
        'Asset details preview': '资产详情预览',
        'Fresnica Asset details sample': 'Fresnica 资产详情示例',
        'Transaction details preview': '交易详情预览',
        'Fresnica Transaction details sample': 'Fresnica 交易详情示例',
        'Network & Nodes preview': '网络与节点预览',
        'Fresnica Network & Nodes sample': 'Fresnica 网络与节点示例',
        'Decorative QR-style illustration only. Not scannable.': '二维码不可扫描',
        Today: '今天',
        Yesterday: '昨天',
        Network: '网络',
        'XLM details': 'XLM 资产详情',
        'USDC details': 'USDC 资产详情',
        'AQUA details': 'AQUA 资产详情',
        'received-usdc details': 'USDC 收款详情',
        'sent-xlm details': 'XLM 发送详情',
        'swapped-xlm details': 'XLM 兑换详情',
        'received-xlm details': 'XLM 收款详情',
        'sent-usdc details': 'USDC 发送详情',
    };
    const legacyAccessibleLabels = {
        '切换钱包 / Switch wallet': 'Switch wallet',
        '关闭钱包列表 / Close wallet selector': 'Close wallet selector',
        '返回钱包列表 / Back to wallets': 'Back to wallets',
        '筛选交易 / Filter activity': 'Filter activity',
    };
    const localizedLabels = new Map();
    for (const [en, zh] of Object.entries({ ...t, ...accessibleLabels })) {
        localizedLabels.set(en, { en, zh });
        localizedLabels.set(zh, { en, zh });
    }
    for (const [legacy, en] of Object.entries(legacyAccessibleLabels)) {
        localizedLabels.set(legacy, localizedLabels.get(en));
    }
    const localizeAccessibleLabel = (label) => {
        const pair = localizedLabels.get(label);
        if (pair) return pair[lang];
        const dapp = label.match(/^(Nova|Orbit|Atlas) (?:dApp|应用)$/);
        if (dapp) return dapp[1] + (lang === 'zh' ? ' 应用' : ' dApp');
        return label;
    };
    const ico = {
        home: '<path d="M3 10 12 3l9 7v11h-7v-8h-4v8H3z"/>',
        activity: '<path d="M3 12a9 9 0 1 0 9-9 9.8 9.8 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
        dapps: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
        settings: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6"/>',
        asset: '<path d="m12 2 2.5 6.5L21 11l-6.5 2.6L12 20l-2.5-6.4L3 11l6.5-2.5L12 2z"/>',
        transaction: '<path d="M3 3h18v18H3zM7 8h10M7 12h10M7 16h5"/>',
        send: '<path d="M7 7h10v10M7 17 17 7"/>',
        receive: '<path d="M17 17H7V7M17 7 7 17"/>',
        swap: '<path d="M8 3 4 7l4 4M4 7h16m-4 14 4-4-4-4m4 4H4"/>',
        network:
            '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="19" r="2"/><path d="M7 7l4 10M17 7l-4 10M7 6h10"/>',
        reference: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    };
    const icon = (name) =>
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        ico[name] +
        '</svg>';
    const readSetting = (name, allowed, fallback) => {
        try {
            const value = localStorage.getItem(name);
            return allowed.includes(value) ? value : fallback;
        } catch {
            return fallback;
        }
    };

    let lang = window.FresnicaI18n.locale().startsWith('zh') ? 'zh' : 'en';
    const themeKey = 'fresnica-flow-20261130:settings';
    const readThemePreference = () => {
        try {
            const pref = JSON.parse(localStorage.getItem(themeKey) || '{}');
            const mode = ['light', 'dark', 'system', 'image'].includes(pref.themeMode)
                ? pref.themeMode
                : readSetting('fresnica-flow-20261130:theme', ['light', 'dark'], 'system');
            const palette = /^#[0-9a-fA-F]{6}$/.test(pref.palette) ? pref.palette : '#0f7954';
            return { mode, palette };
        } catch {
            return { mode: 'system', palette: '#0f7954' };
        }
    };
    const resolveTheme = (mode) =>
        mode === 'dark' ||
        (['system', 'image'].includes(mode) && window.matchMedia('(prefers-color-scheme: dark)').matches)
            ? 'dark'
            : 'light';
    let mode = readThemePreference().mode;
    let theme = resolveTheme(mode);
    const originalText = new WeakMap();
    const aside = document.querySelector('.preview-sidebar');
    if (aside) {
        const heading = aside.querySelector('.preview-sidebar-title strong');
        const description = aside.querySelector('.preview-sidebar-title p');
        if (heading) {
            heading.dataset.galleryEn = 'Interface Flow 1.1';
            heading.dataset.galleryZh = '界面流程1.1';
        }
        if (description) {
            description.dataset.galleryEn = 'Fresnica · mobile interface';
            description.dataset.galleryZh = 'Fresnica · 移动端界面';
        }
        const nav = aside.querySelector('.preview-nav');
        if (nav) {
            nav.innerHTML = pages
                .map(
                    (item, index) =>
                        (index === 0
                            ? '<span class="gallery-nav-group-label" data-gallery-en="Main pages" data-gallery-zh="主要页面">Main pages</span>'
                            : item.kind === 'asset' && pages[index - 1]?.kind !== 'asset'
                              ? '<span class="gallery-nav-group-label is-secondary" data-gallery-en="Secondary pages" data-gallery-zh="二级页面">Secondary pages</span>'
                              : item.kind === 'reference' && pages[index - 1]?.kind !== 'reference'
                                ? '<span class="gallery-nav-group-label is-reference" data-gallery-en="More flows" data-gallery-zh="更多流程">More flows</span>'
                                : '') +
                        '<a href="./' +
                        item.file +
                        '"' +
                        (item.file === current.file ? ' class="is-current" aria-current="page"' : '') +
                        '>' +
                        '<span class="preview-nav-icon">' +
                        icon(item.kind) +
                        '</span>' +
                        '<span class="preview-nav-copy"><strong data-gallery-en="' +
                        item.en +
                        '" data-gallery-zh="' +
                        item.zh +
                        '">' +
                        item.en +
                        '</strong>' +
                        '<small data-gallery-en="' +
                        item.subtitle +
                        '" data-gallery-zh="' +
                        item.subtitleZh +
                        '">' +
                        item.subtitle +
                        '</small></span></a>'
                )
                .join('');
        }
        const preferences = document.createElement('section');
        preferences.className = 'gallery-preferences';
        preferences.setAttribute('aria-label', 'Preview preferences');
        preferences.innerHTML =
            '<div class="gallery-preference"><span class="gallery-pref-title" data-gallery-en="Language" data-gallery-zh="语言">Language</span>' +
            '<div class="gallery-switches" role="group" aria-label="Language">' +
            '<button type="button" class="gallery-switch" data-gallery-language="en" aria-pressed="true">EN</button>' +
            '<button type="button" class="gallery-switch" data-gallery-language="zh" aria-pressed="false">中文</button></div></div>' +
            '<div class="gallery-preference"><span class="gallery-pref-title" data-gallery-en="Theme" data-gallery-zh="主题">Theme</span>' +
            '<div class="gallery-switches" role="group" aria-label="Theme">' +
            '<button type="button" class="gallery-switch" data-gallery-theme="light" aria-pressed="true" data-gallery-en="Light" data-gallery-zh="浅色">Light</button>' +
            '<button type="button" class="gallery-switch" data-gallery-theme="dark" aria-pressed="false" data-gallery-en="Dark" data-gallery-zh="深色">Dark</button>' +
            '</div></div>';
        const foot = aside.querySelector('.preview-sidebar-foot');
        if (foot) aside.insertBefore(preferences, foot);
        else aside.appendChild(preferences);
    }
    // On narrow screens the gallery navigation becomes an accessible drawer.
    if (aside) {
        const shell = document.querySelector('.preview-shell');
        if (shell) {
            aside.id = 'gallery-screen-menu';
            const menuButton = document.createElement('button');
            menuButton.type = 'button';
            menuButton.className = 'gallery-menu-toggle';
            menuButton.setAttribute('aria-controls', aside.id);
            menuButton.setAttribute('aria-expanded', 'false');
            menuButton.setAttribute('aria-label', 'Open screen menu');
            menuButton.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
            const backdrop = document.createElement('div');
            backdrop.className = 'gallery-menu-backdrop';
            backdrop.hidden = true;
            backdrop.setAttribute('aria-hidden', 'true');
            shell.insertBefore(menuButton, aside);
            shell.insertBefore(backdrop, aside);
            const isMobile = () => window.matchMedia('(max-width: 760px)').matches;
            const setMenuOpen = (open, restoreFocus = false) => {
                const active = open && isMobile();
                document.documentElement.classList.toggle('gallery-menu-open', active);
                menuButton.setAttribute('aria-expanded', String(active));
                menuButton.setAttribute(
                    'aria-label',
                    localizeAccessibleLabel(active ? 'Close screen menu' : 'Open screen menu')
                );
                menuButton
                    .querySelector('path')
                    .setAttribute('d', active ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16');
                backdrop.hidden = !active;
                if (active) {
                    aside.setAttribute('role', 'dialog');
                    aside.setAttribute('aria-modal', 'true');
                    aside.querySelector('.preview-nav a')?.focus();
                } else {
                    aside.removeAttribute('role');
                    aside.removeAttribute('aria-modal');
                    if (restoreFocus && isMobile()) menuButton.focus();
                }
            };
            menuButton.addEventListener('click', () =>
                setMenuOpen(!document.documentElement.classList.contains('gallery-menu-open'))
            );
            backdrop.addEventListener('click', () => setMenuOpen(false, true));
            aside
                .querySelectorAll('.preview-nav a')
                .forEach((link) => link.addEventListener('click', () => setMenuOpen(false)));
            document.addEventListener(
                'keydown',
                (event) => {
                    if (!document.documentElement.classList.contains('gallery-menu-open')) return;
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        event.stopImmediatePropagation();
                        setMenuOpen(false, true);
                    }
                    if (event.key === 'Tab') {
                        const controls = [menuButton, ...aside.querySelectorAll('a[href],button:not([disabled])')];
                        const first = controls[0],
                            last = controls[controls.length - 1];
                        if (event.shiftKey && document.activeElement === first) {
                            event.preventDefault();
                            last.focus();
                        } else if (!event.shiftKey && document.activeElement === last) {
                            event.preventDefault();
                            first.focus();
                        }
                    }
                },
                true
            );
            window.addEventListener('resize', () => {
                if (!isMobile() && document.documentElement.classList.contains('gallery-menu-open')) setMenuOpen(false);
            });
        }
    }
    // Keep Actions a bottom sheet; only the four destination tabs are pages.
    const tabs = document.querySelector('.home11-phone .phone-tabs');
    if (tabs) {
        const targets = [
            { label: 'Home', href: 'mobile-demo-1-1.html' },
            { label: 'Activity', href: 'mobile-activity.html' },
            { label: 'dApps', href: 'mobile-dapps.html' },
            { label: 'Settings', href: 'mobile-settings.html' },
        ];
        tabs.querySelectorAll('.home11-nav-item').forEach((span) => {
            const name = span.textContent.trim();
            const target = targets.find((entry) => entry.label === name);
            if (!target) return;
            const a = document.createElement('a');
            a.className = 'home11-nav-item' + (file === target.href ? ' is-current' : '');
            a.href = './' + target.href;
            a.innerHTML = span.innerHTML;
            if (file === target.href) a.setAttribute('aria-current', 'page');
            span.replaceWith(a);
        });
    }
    const translatePage = () => {
        const locale = window.FresnicaI18n.locale();
        document.documentElement.lang = locale === 'zh' ? 'zh-CN' : locale;
        document.title = 'Fresnica — ' + (lang === 'zh' ? current.zh : current.en);
        document.querySelectorAll('[data-gallery-en][data-gallery-zh]').forEach((el) => {
            el.textContent = el.getAttribute('data-gallery-' + lang);
        });
        const walker = document.createTreeWalker(
            document.querySelector('.preview-stage') || document.body,
            NodeFilter.SHOW_TEXT
        );
        let node;
        while ((node = walker.nextNode())) {
            if (node.parentElement?.closest('style,script,[data-flow-copy],.home11-phone,.wallet-phone')) continue;
            if (!originalText.has(node)) originalText.set(node, node.nodeValue);
            const source = originalText.get(node);
            const trimmed = source.trim();
            if (!trimmed || !Object.hasOwn(t, trimmed)) continue;
            node.nodeValue = source.replace(trimmed, lang === 'zh' ? t[trimmed] : trimmed);
        }
        // Translate screen-reader labels separately from visible text nodes.
        document.querySelectorAll('[aria-label], [title]').forEach((el) => {
            if (el.closest('[data-flow-copy],.home11-phone,.wallet-phone')) return;
            for (const attr of ['aria-label', 'title']) {
                if (el.hasAttribute(attr)) {
                    el.setAttribute(attr, localizeAccessibleLabel(el.getAttribute(attr)));
                }
            }
        });
        document.querySelectorAll('[data-gallery-placeholder-en][data-gallery-placeholder-zh]').forEach((el) => {
            el.placeholder = el.getAttribute('data-gallery-placeholder-' + lang);
        });
        const newWalletName = document.querySelector('#home11-new-wallet-name');
        if (newWalletName) newWalletName.placeholder = lang === 'zh' ? '我的钱包' : 'My wallet';
        document.querySelectorAll('[data-gallery-value="language"]').forEach((el) => {
            el.textContent = lang === 'zh' ? '中文' : 'English';
        });
        document.querySelectorAll('[data-gallery-value="appearance"]').forEach((el) => {
            const labels = {
                light: ['Light', '浅色'],
                dark: ['Dark', '深色'],
                system: ['System', '跟随系统'],
                image: ['Image', '图片主题'],
            };
            el.textContent = labels[mode][lang === 'zh' ? 1 : 0];
        });
        document
            .querySelectorAll('[data-gallery-language]')
            .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.galleryLanguage === lang)));
        document
            .querySelectorAll('[data-gallery-theme]')
            .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.galleryTheme === theme)));
    };
    const applyTheme = () => {
        const preference = readThemePreference();
        mode = preference.mode;
        theme = resolveTheme(mode);
        document.documentElement.dataset.demoTheme = theme;
        document.documentElement.dataset.previewThemeMode = mode;
        document.documentElement.style.colorScheme = theme;
        const palette = preference.palette;
        const rgb = [1, 3, 5].map((i) => parseInt(palette.slice(i, i + 2), 16));
        const linear = rgb.map((v) => {
            const x = v / 255;
            return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
        const bright = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] > 0.22;
        document.querySelectorAll('.home11-phone,.wallet-phone').forEach((phone) => {
            const css = phone.style;
            const values = [
                '--native-primary',
                '--native-on-primary',
                '--Fresnica-primary-color',
                '--Fresnica-on-primary-color',
                '--Fresnica-primary-color-bg',
                '--native-primary-color-bg',
                '--settings-preview-palette',
            ];
            values.forEach((key) => css.removeProperty(key));
            if (mode !== 'image') return;
            css.setProperty('--native-primary', palette);
            css.setProperty('--Fresnica-primary-color', palette);
            css.setProperty('--native-on-primary', bright ? '#101312' : '#ffffff');
            css.setProperty('--Fresnica-on-primary-color', bright ? '#101312' : '#ffffff');
            css.setProperty('--Fresnica-primary-color-bg', 'rgba(' + rgb.join(',') + ',0.11)');
            css.setProperty('--native-primary-color-bg', 'rgba(' + rgb.join(',') + ',0.11)');
            css.setProperty('--settings-preview-palette', palette);
        });
        translatePage();
    };
    document.querySelectorAll('[data-gallery-language]').forEach((button) =>
        button.addEventListener('click', () => {
            if (!window.FresnicaI18n.setLocale(button.dataset.galleryLanguage)) return;
            lang = window.FresnicaI18n.locale().startsWith('zh') ? 'zh' : 'en';
            translatePage();
        })
    );
    document.querySelectorAll('[data-gallery-theme]').forEach((button) =>
        button.addEventListener('click', () => {
            const selected = button.dataset.galleryTheme;
            window.FresnicaPreviewState.saveSettings({ themeMode: selected });
            applyTheme();
        })
    );
    window.addEventListener('fresnica-flow-20261130:theme-change', applyTheme);
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        lang = window.FresnicaI18n.locale().startsWith('zh') ? 'zh' : 'en';
        translatePage();
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
        if (['system', 'image'].includes(readThemePreference().mode)) applyTheme();
    });
    window.addEventListener('storage', (event) => {
        if (event.key === themeKey || event.key === 'fresnica-flow-20261130:theme') applyTheme();
        if (event.key === 'fresnica-flow-20261130:language') {
            window.dispatchEvent(new CustomEvent('fresnica-flow-20261130:language-change'));
        }
    });
    if (aside) {
        const links = document.createElement('div');
        links.className = 'flow-version-links';
        const samePage = new URL(location.href);
        samePage.pathname = samePage.pathname.replace(
            '/fresnica-flow-preview-20261130/',
            '/fresnica-v3-motion-preview/'
        );
        samePage.searchParams.delete('quick');
        const oldNames = new Set([
            'mobile-demo-1-1.html',
            'mobile-activity.html',
            'mobile-dapps.html',
            'mobile-settings.html',
            'mobile-settings-detail.html',
            'mobile-send.html',
            'mobile-swap.html',
            'mobile-receive.html',
            'mobile-asset-details.html',
            'mobile-transaction-details.html',
            'mobile-network-nodes.html',
        ]);
        if (!oldNames.has(file)) {
            samePage.pathname = samePage.pathname.replace(/[^/]+$/, 'mobile-demo-1-1.html');
            samePage.search = '';
        }
        const oldLink = document.createElement('a');
        oldLink.className = 'flow-version-link';
        oldLink.href = samePage.href;
        oldLink.dataset.galleryEn = 'Interface Flow 1.0';
        oldLink.dataset.galleryZh = '界面流程1.0';
        const indexLink = document.createElement('a');
        indexLink.className = 'flow-version-link';
        indexLink.href = './index.html?quick=' + (window.FresnicaFlow.quick() ? '1' : '0');
        indexLink.dataset.galleryEn = 'Page and state index';
        indexLink.dataset.galleryZh = '页面与状态索引';
        const quickLink = document.createElement('a');
        quickLink.className = 'flow-version-link';
        const quick = window.FresnicaFlow.quick();
        const modeUrl = new URL(location.href);
        modeUrl.searchParams.set('quick', quick ? '0' : '1');
        quickLink.href = modeUrl.href;
        quickLink.dataset.galleryEn = quick ? 'Quick review · switch to strict' : 'Strict review · switch to quick';
        quickLink.dataset.galleryZh = quick ? '快速走查 · 切换严格校验' : '严格校验 · 切换快速走查';
        links.append(oldLink, indexLink, quickLink);
        aside.append(links);
        const disclosure = document.createElement('p');
        disclosure.className = 'flow-preview-disclosure';
        disclosure.dataset.galleryEn =
            'Interactive preview · public sample data. No real signing or blockchain submission.';
        disclosure.dataset.galleryZh = '交互预览 · 公开示例数据。不会执行真实签名或链上交易。';
        aside.append(disclosure);
    }
    applyTheme();
})();
