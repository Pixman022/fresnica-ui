/* Document flow: controlled public account fixtures. No signer or credential is persisted. */
(() => {
    const F = window.FresnicaFlow;
    const S = window.FresnicaPreviewState;
    if (!F || !S) return;
    const { t, tx, esc } = F;
    const query = new URLSearchParams(location.search);
    const scenario = () => F.scenario();
    const fail = (...values) => values.includes(scenario());
    const paths = {
        wallet: '<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M16 15h2"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        phrase: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
        key: '<circle cx="8" cy="9" r="5"/><path d="m12 13 9 9M17 18l2-2"/>',
        hd: '<circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="12" cy="19" r="2"/><path d="M8 6.5 11 17M16 6.5 13 17M8 5h8"/>',
        eye: '<path d="M2 12s3-6 10-6 10 6 10 6-3 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        chevron: '<path d="m9 18 6-6-6-6"/>',
        copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
        pencil: '<path d="M16 5l3 3M3 21l4.5-1 13-13a2.1 2.1 0 1 0-3-3l-13 13z"/>',
        close: '<path d="m6 6 12 12M6 18 18 6"/>',
        refresh: '<path d="M20 7v5h-5M20 12a8 8 0 0 0-14-5M4 17v-5h5M4 12a8 8 0 0 0 14 5"/>',
        languages: '<path d="m5 8 6 6m-8 0 6-6 2-5M2 5h12M7 2v3m6 16 5-11 5 11m-9-3h8"/>',
        hash: '<path d="M9 3 5 21M19 3l-4 18M3 9h18M2 15h18"/>',
        cameraOff:
            '<path d="m3 3 18 18M11 5h3l2 3h3a2 2 0 0 1 2 2v6M5 8H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h14M9.5 10.5a4 4 0 0 0 5 5"/>',
        check: '<path d="m5 12 4 4L19 6"/>',
        shieldAlert: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11M12 8v4m0 4h.01"/>',
    };
    const svg = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || paths.wallet) + '</svg>';
    const WORDS = Object.freeze([
        'forest01',
        'harbor02',
        'copper03',
        'meadow04',
        'solar05',
        'canvas06',
        'marble07',
        'bridge08',
        'violet09',
        'lunar10',
        'maple11',
        'breeze12',
    ]);
    const assess = (value) => {
        const chars = Array.from(value);
        const text = value.replace(/[A-Z]/g, (c) => c.toLowerCase()).replace(/[\p{White_Space}\uFEFF]/gu, '');
        const screened = Array.from(text);
        const common = [
            'password',
            'password123',
            'password123!',
            'letmein',
            'qwerty',
            'qwerty123',
            'changeme',
            'iloveyou',
            'admin',
            'welcome',
            'correcthorsebatterystaple',
        ];
        const stripped = text.replace(/^[\p{N}\p{P}\p{S}]+|[\p{N}\p{P}\p{S}]+$/gu, '');
        let repeated = false;
        for (let width = 1; width <= screened.length / 2; width += 1) {
            if (screened.length % width === 0 && screened.every((c, i) => c === screened[i % width])) {
                repeated = true;
                break;
            }
        }
        const sequences = [
            'abcdefghijklmnopqrstuvwxyz',
            'zyxwvutsrqponmlkjihgfedcba',
            'qwertyuiopasdfghjklzxcvbnm',
            'mnbvcxzlkjhgfdsapoiuytrewq',
        ];
        const rejection = !value
            ? 'empty'
            : screened.length < 2
              ? 'predictable'
              : /^\p{N}+$/u.test(text)
                ? 'numeric-only'
                : common.includes(text) ||
                    common.includes(stripped) ||
                    repeated ||
                    (text.length >= 4 && sequences.some((s) => s.includes(text)))
                  ? 'predictable'
                  : null;
        return { count: chars.length, meetsMinimum: chars.length >= 15, rejection };
    };
    const crc = (bytes) => {
        let value = 0;
        for (const byte of bytes) {
            value ^= byte << 8;
            for (let bit = 0; bit < 8; bit += 1) value = ((value << 1) ^ (value & 0x8000 ? 0x1021 : 0)) & 0xffff;
        }
        return value;
    };
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const publicAddress = (index = 1) => {
        const bytes = [48, ...Array.from({ length: 32 }, (_, i) => (i * 17 + index * 29) % 256)];
        const checksum = crc(bytes);
        bytes.push(checksum & 255, checksum >> 8);
        let bits = 0,
            buffer = 0,
            text = '';
        for (const byte of bytes) {
            buffer = (buffer << 8) | byte;
            bits += 8;
            while (bits >= 5) {
                bits -= 5;
                text += alphabet[(buffer >> bits) & 31];
            }
        }
        return text;
    };
    const validAddress = (text, classicOnly = false) => {
        if (!/^[GC][A-Z2-7]{55}$/.test(text) || (classicOnly && text[0] !== 'G')) return false;
        let buffer = 0,
            bits = 0;
        const bytes = [];
        for (const char of text) {
            buffer = (buffer << 5) | alphabet.indexOf(char);
            bits += 5;
            if (bits >= 8) {
                bits -= 8;
                bytes.push((buffer >> bits) & 255);
            }
        }
        const checksum = crc(bytes.slice(0, -2));
        return (
            bytes.length === 35 &&
            [48, 16].includes(bytes[0]) &&
            bytes[33] === (checksum & 255) &&
            bytes[34] === checksum >> 8
        );
    };
    const guidance = (value = '', accepted = false) => {
        const result = assess(value);
        return (
            '<p class="accounts-flow-guidance">' +
            esc(t('passphrase.policy.recommendation')) +
            '</p>' +
            (result.rejection && result.rejection !== 'empty'
                ? '<p class="accounts-flow-error" role="alert">' +
                  esc(t('passphrase.policy.' + result.rejection)) +
                  '</p>'
                : '') +
            (value && !result.rejection && !result.meetsMinimum
                ? '<div class="accounts-short-risk"><p>' +
                  esc(t('passphrase.policy.shortRisk')) +
                  '</p><label><input type="checkbox" data-short-risk ' +
                  (accepted ? 'checked' : '') +
                  '> <span>' +
                  esc(t('passphrase.policy.acceptRisk')) +
                  '</span></label></div>'
                : '')
        );
    };
    window.FresnicaAccountUI = Object.freeze({
        assess,
        guidance,
        words: () => [...WORDS],
        publicAddress,
        validAddress,
    });
    const visible = () => S.accounts().filter((a) => !a.hidden && a.networkId === S.network());
    const label = (a, addressFallback = false) => a.name || (addressFallback ? a.address : 'Stellar account');
    const typeText = (a) =>
        t(
            a.identityKind === 'contract' || a.address?.startsWith('C')
                ? 'accounts.select.kind.contract'
                : a.type === 'watch-only' || a.canSign === false
                  ? 'accounts.add.watchOnly.title'
                  : 'accounts.select.kind.classic'
        );
    const iconButton = (action, title, name, extra = '') =>
        '<button type="button" class="accounts-copy-button" data-account-action="' +
        action +
        '" aria-label="' +
        esc(title) +
        '" ' +
        extra +
        '>' +
        svg(name) +
        '</button>';
    const field = (id, title, placeholder = '', options = {}) =>
        '<div class="settings-detail-field"><label for="' +
        id +
        '">' +
        esc(title) +
        '</label>' +
        (options.multiline
            ? '<textarea id="' +
              id +
              '" rows="3" autocomplete="off" spellcheck="false"' +
              (options.hint ? ' aria-describedby="' + id + '-hint"' : '') +
              ' placeholder="' +
              esc(placeholder) +
              '">' +
              esc(options.value || '') +
              '</textarea>'
            : '<input id="' +
              id +
              '" type="' +
              (options.type || 'text') +
              '" autocomplete="off" spellcheck="false" placeholder="' +
              esc(placeholder) +
              '" value="' +
              esc(options.value ?? '') +
              '" ' +
              (options.hint ? 'aria-describedby="' + id + '-hint" ' : '') +
              (options.inputmode ? 'inputmode="' + options.inputmode + '"' : '') +
              '>') +
        (options.hint ? '<p class="accounts-flow-guidance" id="' + id + '-hint">' + esc(options.hint) + '</p>' : '') +
        '</div>';
    const button = (title, action, muted = false, disabled = false) =>
        '<button type="button" class="settings-detail-cta' +
        (muted ? ' is-muted' : '') +
        '" data-account-action="' +
        action +
        '"' +
        (disabled ? ' disabled' : '') +
        '>' +
        esc(title) +
        '</button>';
    const errorBox = (message) =>
        message ? '<p class="accounts-flow-error" role="alert">' + esc(message) + '</p>' : '';
    const busyDelay = () => new Promise((resolve) => setTimeout(resolve, 220));

    let picker = null;
    function openPicker(options = {}) {
        picker?.close();
        const phone = document.querySelector('.home11-phone');
        if (!phone) return { close() {} };
        const host = document.createElement('div');
        host.className = 'accounts-picker-overlay';
        host.dataset.flowCopy = '';
        let active = true,
            busy = false,
            error = options.reviewSelectionError === true;
        const opener = options.opener || document.activeElement;
        const close = () => {
            if (!active) return;
            active = false;
            host.remove();
            window.removeEventListener('fresnica-flow-20261130:state', invalidate);
            window.removeEventListener('fresnica-flow-20261130:language-change', renderPicker);
            window.removeEventListener('blur', close);
            if (opener?.isConnected) opener.focus();
            options.onClose?.();
        };
        const invalidate = (event) => {
            if (['network', 'session'].includes(event.detail?.type)) close();
            else if (!busy) renderPicker();
        };
        function renderPicker() {
            const rows = options.accounts ? options.accounts() : visible();
            const currentId = S.activeAccount()?.id;
            host.innerHTML =
                '<div class="accounts-picker-backdrop" data-picker-close></div><section class="accounts-picker-sheet" role="dialog" aria-modal="true" aria-labelledby="accounts-picker-title"><div class="accounts-picker-heading"><h2 id="accounts-picker-title">' +
                esc(t('accounts.select.title')) +
                '</h2><button type="button" data-picker-close aria-label="' +
                esc(t('common.close')) +
                '"' +
                (busy ? ' disabled' : '') +
                '>' +
                svg('close') +
                '</button></div><p class="accounts-picker-note">' +
                esc(t('accounts.select.description')) +
                '</p><div class="accounts-picker-list">' +
                rows
                    .map((a) => {
                        const name = label(a, true);
                        const current = currentId === a.id;
                        const contract = a.identityKind === 'contract' || a.address?.startsWith('C');
                        const readOnly = !contract && (a.type === 'watch-only' || a.canSign === false);
                        const kind = contract || readOnly ? typeText(a) : '';
                        const badge = readOnly ? tx('Read-only', '只读', '唯讀') : kind;
                        const address = a.address;
                        const shortAddress =
                            address.length > 20 ? `${address.slice(0, 10)}…${address.slice(-10)}` : address;
                        const accessibleName = [name, kind, name !== address ? address : ''].filter(Boolean).join(', ');
                        return (
                            '<button type="button" role="radio" aria-checked="' +
                            current +
                            '" aria-label="' +
                            esc(accessibleName) +
                            '" data-pick-account="' +
                            esc(a.id) +
                            '"' +
                            (busy ? ' disabled' : '') +
                            '><span class="accounts-avatar">' +
                            svg(a.canSign === false ? 'eye' : 'wallet') +
                            '</span><span class="accounts-picker-identity"><span class="accounts-picker-name-row"><b title="' +
                            esc(name) +
                            '">' +
                            esc(name) +
                            '</b>' +
                            (badge ? '<small class="accounts-picker-kind">' + esc(badge) + '</small>' : '') +
                            (current ? '<em>' + esc(t('accounts.select.current')) + '</em>' : '') +
                            '</span><small class="accounts-picker-address" title="' +
                            esc(address) +
                            '">' +
                            esc(shortAddress) +
                            '</small></span></button>'
                        );
                    })
                    .join('') +
                '</div>' +
                errorBox(error ? t('accounts.select.error') : '') +
                (options.onAdd !== false
                    ? '<button type="button" class="accounts-picker-add" data-picker-add' +
                      (busy ? ' disabled' : '') +
                      '>' +
                      svg('plus') +
                      esc(t('accounts.add.title')) +
                      '</button>'
                    : '') +
                '</section>';
        }
        host.addEventListener('click', async (event) => {
            if (event.target.closest('[data-picker-close]')) {
                if (!busy) close();
                return;
            }
            if (event.target.closest('[data-picker-add]')) {
                if (busy) return;
                close();
                if (typeof options.onAdd === 'function') options.onAdd();
                else F.go('mobile-settings-detail.html', { view: 'add-account', from: 'home' });
                return;
            }
            const row = event.target.closest('[data-pick-account]');
            if (!row || busy) return;
            busy = true;
            error = false;
            renderPicker();
            await busyDelay();
            if (!active) return;
            const selected = options.selectAccount
                ? options.selectAccount(row.dataset.pickAccount)
                : !options.reviewSelectionError &&
                  !fail('select-error', 'default-error', 'save-error') &&
                  S.setActiveAccount(row.dataset.pickAccount);
            if (!selected) {
                if (!active) return;
                busy = false;
                error = true;
                renderPicker();
                return;
            }
            const picked = S.activeAccount();
            close();
            options.onSelect?.(picked);
        });
        host.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && !busy) {
                event.preventDefault();
                close();
            }
            if (event.key === 'Tab') {
                const nodes = [...host.querySelectorAll('button:not([disabled])')];
                const first = nodes[0],
                    last = nodes[nodes.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first?.focus();
                }
            }
        });
        phone.append(host);
        renderPicker();
        host.querySelector('button')?.focus();
        window.addEventListener('fresnica-flow-20261130:state', invalidate);
        window.addEventListener('fresnica-flow-20261130:language-change', renderPicker);
        window.addEventListener('blur', close);
        picker = { close };
        return picker;
    }
    window.FresnicaAccounts = Object.freeze({ openPicker });

    const aliases = {
        'account-review': 'accounts',
        'account-sort': 'accounts',
        'account-import': 'add-account',
        'account-import-full': 'add-account',
        'account-created': 'add-account',
        'account-name': 'account-create',
        'account-security': 'account-create',
        'account-congratulations': 'accounts',
    };
    let page = aliases[query.get('view')] || query.get('view');
    const routes = new Set([
        'accounts',
        'account-details',
        'add-account',
        'account-create',
        'account-import-phrase',
        'account-import-secret',
        'account-hd',
        'account-watch-only',
        'account-backup',
        'account-backup-verify',
        'account-backup-pending',
    ]);
    if (!routes.has(page)) return;
    const phone = document.querySelector('.settings-detail-phone');
    if (!phone) return;
    window.FresnicaAccountsFlowActive = true;
    phone.classList.add('accounts-flow-phone');
    phone.dataset.flowCopy = '';
    const content = phone.querySelector('#settings-detail-content');
    const heading = phone.querySelector('#settings-detail-title');
    const back = phone.querySelector('.secondary-back');
    const header = phone.querySelector('.secondary-header-end');
    const overlay = phone.querySelector('.settings-detail-sheet-overlay');
    const sheetTitle = phone.querySelector('#settings-detail-dialog-title');
    const sheetBody = phone.querySelector('#settings-detail-dialog-body');
    const sheetClose = phone.querySelector('.settings-detail-sheet-close');
    const isFirst = query.get('context') === 'first' || (S.accounts().length === 0 && query.get('context') !== 'add');
    const from = query.get('from') || (isFirst ? 'home' : 'settings');
    let accountId = query.get('account') || S.session().pendingAccountId || S.activeAccount()?.id;
    let busy = false,
        error = '',
        opener = null,
        challenge = [],
        answers = ['', '', ''];
    let shortAccepted = false;
    let passphraseDialog = false;
    let accountDialogErrorKey = '';
    let backupOrigin = page === 'account-backup-pending' || query.get('resume') === 'true';
    let generation = 0;
    const formDraft = {};
    // Only public display fixtures; settings contain no recovery material.
    const backupLanguages = Object.entries({ english: 'English', zh: '简体中文', 'zh-TW': '繁體中文' });
    const extendedWords = [
        ...WORDS,
        'cedar13',
        'ocean14',
        'silver15',
        'ember16',
        'cloud17',
        'stone18',
        'river19',
        'saffron20',
        'dawn21',
        'mint22',
        'summit23',
        'north24',
    ];
    const exampleChinese = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥初末'.split('');
    const savedBackupPreview = S.session().backupPreview;
    const matchingPreview =
        !isFirst && S.session().pendingAccountId === accountId && savedBackupPreview?.accountId === accountId
            ? savedBackupPreview
            : null;
    let backupLanguage = backupLanguages.some(([value]) => value === matchingPreview?.language)
        ? matchingPreview.language
        : 'english';
    let backupLength = matchingPreview?.length === 24 ? 24 : 12;
    let backupOffset =
        Number.isInteger(matchingPreview?.offset) && matchingPreview.offset >= 0 && matchingPreview.offset < 24
            ? matchingPreview.offset
            : 0;
    let backupPicker = '';
    const additionalBackup = () => !isFirst && !backupOrigin;
    const additionalPresentation = () => page === 'account-backup' && additionalBackup();
    const backupWords = () =>
        isFirst
            ? WORDS
            : Array.from({ length: backupLength }, (_, index) => {
                  const position = (index + backupOffset) % 24;
                  return backupLanguage === 'english'
                      ? extendedWords[position]
                      : (backupLanguage === 'zh-TW' ? '範' : '例') + exampleChinese[position];
              });
    const rememberBackupPreview = () => {
        if (isFirst || S.session().pendingAccountId !== accountId) return;
        S.saveSession({
            backupPreview: { accountId, language: backupLanguage, length: backupLength, offset: backupOffset },
        });
    };
    const backupLengthLabel = (length) => tx(length + ' words', length + ' 词', length + ' 詞');
    const backupPickerTitle = (kind) =>
        kind === 'language'
            ? tx('Recovery phrase language', '助记词语言', '助記詞語言')
            : tx('Recovery phrase length', '助记词数量', '助記詞數量');
    const getAccount = () => S.accounts().find((a) => a.id === accountId) || S.activeAccount();
    const hasProtected = () =>
        !isFirst && S.accounts().some((a) => a.canSign !== false && ['mnemonic', 'secret'].includes(a.recoveryKind));
    const hdSources = () =>
        fail('no-source')
            ? []
            : visible().filter(
                  (a) => a.recoveryKind === 'mnemonic' && ['confirmed', 'complete', 'imported'].includes(a.backupStatus)
              );
    const selectedHdSource = () => hdSources().find((a) => a.id === content.querySelector('#account-source')?.value);
    const link = (view, params = {}) => {
        const p = new URLSearchParams({ view, from, context: isFirst ? 'first' : 'add', ...params });
        return './mobile-settings-detail.html?' + p;
    };
    const navigate = (view, params = {}) =>
        F.go('mobile-settings-detail.html', { view, from, context: isFirst ? 'first' : 'add', ...params });
    const complete = () => {
        clearInputs();
        if (isFirst || from === 'home') F.home();
        else F.go('mobile-settings-detail.html', { view: 'accounts' });
    };
    function clearInputs() {
        content.querySelectorAll('input[type="password"],textarea,[data-verification-word]').forEach((node) => {
            node.value = '';
        });
        Object.keys(formDraft).forEach((key) => {
            if (
                !['account-label', 'account-address', 'account-index', 'account-source', 'account-language'].includes(
                    key
                )
            )
                delete formDraft[key];
        });
        answers = ['', '', ''];
        shortAccepted = false;
    }
    const section = (title, html) =>
        (title ? '<h2 class="settings-detail-section-title">' + esc(title) + '</h2>' : '') +
        '<section class="settings-detail-card">' +
        html +
        '</section>';
    const note = (text) => '<p class="accounts-flow-guidance">' + esc(text) + '</p>';
    const pair = (title, value) =>
        '<div class="accounts-pair"><span class="accounts-pair-label">' +
        esc(title) +
        '</span><strong class="accounts-pair-value">' +
        esc(value) +
        '</strong></div>';
    function choice(title, description, view, iconName, disabled = false) {
        return (
            '<a class="accounts-choice' +
            (disabled ? ' is-disabled' : '') +
            '" href="' +
            esc(disabled ? '#' : link(view)) +
            '"' +
            (disabled ? ' aria-disabled="true" tabindex="-1"' : '') +
            '><span class="settings-detail-row-icon">' +
            svg(iconName) +
            '</span><span class="accounts-choice-info"><b>' +
            esc(title) +
            '</b><small>' +
            esc(description) +
            '</small></span><span class="accounts-row-chevron">' +
            svg('chevron') +
            '</span></a>'
        );
    }
    function setStage(next) {
        page = next;
        const params = new URLSearchParams(location.search);
        params.set('view', next);
        if (accountId) params.set('account', accountId);
        if (backupOrigin) params.set('resume', 'true');
        history.replaceState(null, '', '?' + params);
        error = '';
        render();
    }
    function sampleAccount(kind, name, address) {
        const id = 'fixture-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 999).toString(36);
        return {
            id,
            name,
            address: address || publicAddress(S.accounts().length + 9),
            networkId: S.network(),
            identityKind: address?.startsWith('C') ? 'contract' : 'classic',
            type: kind === 'watch-only' ? 'watch-only' : 'sample',
            hidden: false,
            canSign: kind !== 'watch-only',
            recoveryKind: kind === 'watch-only' ? null : kind === 'secret' ? 'secret' : 'mnemonic',
            backupStatus: kind === 'create' ? 'pending' : kind === 'watch-only' ? null : 'imported',
            ...(kind === 'create' && !F.quick() ? { active: false, balance: '0' } : {}),
        };
    }
    const listAddress = (address, keep) =>
        address.length > keep * 2 + 1 ? `${address.slice(0, keep)}…${address.slice(-keep)}` : address;

    function renderAccounts() {
        const accounts = S.accounts();
        return (
            errorBox(error) +
            accounts
                .map(
                    (a) =>
                        '<div class="accounts-native-card' +
                        (a.hidden ? ' is-hidden' : '') +
                        '">' +
                        section(
                            '',
                            '<a class="accounts-row" href="' +
                                esc(link('account-details', { account: a.id })) +
                                '"><span class="accounts-avatar">' +
                                svg(a.canSign === false ? 'eye' : 'wallet') +
                                '</span><span class="accounts-row-info"><span class="accounts-list-heading"><b class="accounts-native-name">' +
                                esc(a.name || t('request.accountFallback')) +
                                '</b><span class="accounts-row-tags"><span class="accounts-tag">' +
                                esc(typeText(a)) +
                                '</span>' +
                                (a.hidden
                                    ? '<span class="accounts-tag">' + esc(tx('Hidden', '已隐藏', '已隱藏')) + '</span>'
                                    : '') +
                                '</span></span><span class="accounts-list-address" title="' +
                                esc(a.address) +
                                '"><span class="accounts-list-address-wide">' +
                                esc(listAddress(a.address, 10)) +
                                '</span><span class="accounts-list-address-narrow">' +
                                esc(listAddress(a.address, 7)) +
                                '</span></span>' +
                                (a.networkId === 'testnet'
                                    ? '<small>' + esc(t('networkManage.name.stellar-testnet')) + '</small>'
                                    : '') +
                                '</span>' +
                                svg('chevron') +
                                '</a>'
                        ) +
                        '</div>'
                )
                .join('') +
            button(t('accounts.add.title'), 'add')
        );
    }
    function renderDetails() {
        const a = getAccount();
        if (!a)
            return (
                note(tx('No account is available on this device.', '此设备上没有账户。')) +
                button(t('accounts.add.title'), 'add')
            );
        const canHide = a.hidden || S.accounts().filter((item) => !item.hidden).length > 1;
        const editLabel = esc(t('accounts.rename.open'));
        const identity = t(
            a.identityKind === 'contract' || a.address?.startsWith('C')
                ? 'accounts.select.kind.contract'
                : 'accounts.select.kind.classic'
        );
        return (
            '<div class="accounts-hero"><span class="accounts-avatar">' +
            svg(a.canSign === false ? 'eye' : 'wallet') +
            '</span><h2>' +
            esc(label(a)) +
            '</h2>' +
            '<button type="button" class="accounts-rename-button" data-account-action="rename" aria-label="' +
            editLabel +
            '" title="' +
            editLabel +
            '">' +
            svg('pencil') +
            '</button>' +
            '</div>' +
            section(
                '',
                pair(tx('Account type', '账户类型', '帳戶類型'), identity) +
                    pair(
                        tx('Visibility', '可见性', '可見性'),
                        a.hidden ? tx('Hidden', '已隐藏', '已隱藏') : tx('Visible', '可见', '可見')
                    ) +
                    '<div class="accounts-address-row"><div class="accounts-address-content"><span class="accounts-pair-label">' +
                    esc(tx('Wallet address', '钱包地址', '錢包地址')) +
                    '</span><span class="accounts-address-value">' +
                    esc(a.address) +
                    '</span></div>' +
                    iconButton('copy', t('accounts.copy.action'), 'copy') +
                    '</div>'
            ) +
            (!a.hidden
                ? '<h2 class="settings-detail-section-title">' +
                  esc(tx('Wallet actions', '钱包操作')) +
                  '</h2><div class="accounts-action-pair">' +
                  button(tx('Send', '发送'), 'send') +
                  button(tx('Manage assets', '管理资产'), 'manage', true) +
                  '</div>'
                : '') +
            button(t('recovery.title'), 'recovery', true) +
            '<h2 class="settings-detail-section-title">' +
            esc(t('accounts.localActions')) +
            '</h2>' +
            button(
                t(a.hidden ? 'accounts.visibility.restore' : 'accounts.visibility.hide'),
                'visibility',
                true,
                busy || !canHide
            ) +
            (!canHide ? note(t('accounts.visibility.lastVisible')) : '') +
            errorBox(error) +
            button(t('accounts.delete.open'), 'remove', true)
        );
    }
    function renderForm() {
        const create = page === 'account-create',
            watch = page === 'account-watch-only',
            phrase = page === 'account-import-phrase',
            derive = page === 'account-hd';
        const firstMnemonicImport = isFirst && phrase;
        const newPassphrase = !hasProtected();
        const intro = create
            ? isFirst
                ? ''
                : t(
                      newPassphrase
                          ? 'accounts.add.create.newPassphraseIntro'
                          : 'accounts.add.create.existingPassphraseIntro'
                  )
            : phrase
              ? t('accounts.add.importMnemonic.intro')
              : derive
                ? t('accounts.add.deriveHd.intro')
                : t(
                      watch
                          ? 'accounts.add.watchOnly.subtitle'
                          : isFirst
                            ? 'accounts.add.importSecret.subtitle'
                            : 'accounts.add.importSecret.intro'
                  );
        const firstCreate = isFirst && create;
        let fields = field(
            'account-label',
            t('accounts.add.label'),
            firstCreate
                ? tx('Name this account', '请为账户命名', '請為帳戶命名')
                : isFirst
                  ? tx('Primary account', '主要账户')
                  : t('accounts.add.labelPlaceholder'),
            firstCreate
                ? {
                      hint: tx(
                          'Use this name to tell your accounts apart. It appears only on this device and can be changed in Settings.',
                          '用于区分你的账户，仅在此设备上显示，可在设置中修改。',
                          '用於區分你的帳戶，僅在此裝置上顯示，可在設定中修改。'
                      ),
                  }
                : {}
        );
        if (watch) fields += field('account-address', t('accounts.add.watchOnly.address'), 'G... or C...');
        if (phrase)
            fields += field(
                'account-material',
                t('accounts.add.import.mnemonic'),
                t('accounts.add.import.mnemonicPlaceholder'),
                {
                    multiline: true,
                    hint: firstMnemonicImport
                        ? tx(
                              'Enter the recovery words in their original order.',
                              '按原顺序输入助记词',
                              '依原順序輸入助記詞'
                          )
                        : '',
                }
            );
        if (!create && !watch && !phrase && !derive)
            fields += field('account-material', t('accounts.add.import.secret'), 'S...', { type: 'password' });
        if (derive) {
            const sources = hdSources();
            fields +=
                '<div class="settings-detail-field"><label for="account-source">' +
                esc(t('accounts.add.deriveHd.source')) +
                '</label><select id="account-source">' +
                (sources.length
                    ? sources
                          .map((a) => '<option value="' + esc(a.id) + '">' + esc(label(a, true)) + '</option>')
                          .join('')
                    : '<option value="">' + esc(t('accounts.add.deriveHd.chooseSource')) + '</option>') +
                '</select></div>' +
                field('account-index', t('accounts.add.deriveHd.index'), '', { value: '1', inputmode: 'numeric' }) +
                '<p class="accounts-flow-guidance" data-hd-path></p>' +
                (!sources.length ? note(t('accounts.add.deriveHd.unavailableSubtitle')) : '');
        }
        if (phrase && !isFirst)
            fields +=
                field(
                    'account-mnemonic-passphrase',
                    t('accounts.add.import.mnemonicPassphrase'),
                    t('accounts.add.import.mnemonicPassphrasePlaceholder'),
                    { type: 'password' }
                ) +
                field('account-index', t('accounts.add.import.mnemonicIndex'), '', {
                    value: '0',
                    inputmode: 'numeric',
                }) +
                field(
                    'account-language',
                    t('accounts.add.import.mnemonicLanguage'),
                    t('accounts.add.import.mnemonicLanguagePlaceholder')
                );
        const action = isFirst
            ? watch
                ? tx('Add account', '添加账户')
                : tx('Continue', '继续')
            : t(
                  create
                      ? 'accounts.add.create.action'
                      : watch
                        ? 'accounts.add.watchOnly.action'
                        : derive
                          ? 'accounts.add.deriveHd.action'
                          : phrase
                            ? 'accounts.add.importMnemonic.action'
                            : 'accounts.add.importSecret.action'
              );
        const form =
            (firstMnemonicImport || !intro ? '' : note(intro)) +
            section(
                '',
                '<form class="accounts-native-form" id="account-form" autocomplete="off">' + fields + '</form>'
            ) +
            '<div data-account-error>' +
            errorBox(error) +
            '</div>';
        const submit = button(action, 'submit', false, busy);
        return create && isFirst
            ? '<div class="secondary-scroll accounts-first-create-scroll">' +
                  form +
                  '</div><footer class="secondary-footer">' +
                  submit +
                  '</footer>'
            : form + submit;
    }
    function backupTitle() {
        return backupOrigin
            ? tx('Finish recovery phrase backup', '完成恢复短语备份')
            : isFirst
              ? tx('Back up your recovery phrase', '备份你的恢复短语')
              : t('accounts.add.backup.title');
    }
    function pendingReviewExit() {
        if (!F.quick()) return '';
        const url = new URL('./index.html', location.href);
        url.searchParams.set('lang', window.FresnicaI18n.chosenLocale());
        url.searchParams.set('theme', S.settings().themeMode);
        return (
            '<a class="settings-detail-cta is-muted" data-review-controls data-account-review-exit href="' +
            esc(url.href) +
            '">' +
            esc(tx('Back to examples', '返回示例目录', '返回範例清單')) +
            '</a>'
        );
    }
    const firstVerification = () => page === 'account-backup-verify' && isFirst && !backupOrigin;
    function backupWordGrid(words) {
        const classes = additionalPresentation() && backupLanguage !== 'english' ? ' is-chinese' : '';
        const tiles = words.map(
            (word, i) =>
                '<div class="accounts-backup-word"><small>' + (i + 1) + '</small><b>' + esc(word) + '</b></div>'
        );
        return section('', '<div class="accounts-backup-words' + classes + '">' + tiles.join('') + '</div>');
    }
    function backupChip(kind, icon, value) {
        return (
            '<button type="button" class="accounts-backup-chip" data-account-action="backup-picker" data-picker-kind="' +
            kind +
            '" aria-haspopup="dialog" aria-expanded="false" aria-label="' +
            esc(backupPickerTitle(kind) + ': ' + value) +
            '"><span>' +
            svg(icon) +
            '<b>' +
            esc(value) +
            '</b></span></button>'
        );
    }
    function renderAdditionalBackup() {
        return (
            '<div class="accounts-backup-warning">' +
            svg('cameraOff') +
            '<div><strong>' +
            esc(tx('Do not take screenshots or record this screen.', '请勿截图或录屏', '請勿截圖或錄影')) +
            '</strong><p>' +
            esc(
                tx(
                    'Write each word down in order, store the phrase offline, then verify a few word positions.',
                    '按顺序抄写助记词并离线保存，然后验证指定位置的单词。',
                    '依序抄寫助記詞並離線保存，然後驗證指定位置的單字。'
                )
            ) +
            '</p></div></div>' +
            '<div class="accounts-backup-toolbar"><span>' +
            esc(tx('Recovery phrase', '助记词', '助記詞')) +
            '</span><div>' +
            backupChip('language', 'languages', backupLanguages.find(([value]) => value === backupLanguage)[1]) +
            backupChip('length', 'hash', backupLengthLabel(backupLength)) +
            '</div></div>' +
            backupWordGrid(backupWords()) +
            '<div class="accounts-backup-refresh">' +
            '<button type="button" class="accounts-backup-regenerate" data-account-action="backup-regenerate"' +
            ' aria-haspopup="dialog" aria-expanded="false">' +
            svg('refresh') +
            esc(tx('Regenerate recovery phrase', '换一组助记词', '換一組助記詞')) +
            '</button></div>' +
            (fail('system-auth-repair') ? note(t('accounts.add.systemAuthRepair')) : '') +
            errorBox(error) +
            '<div class="accounts-backup-actions">' +
            button(t('backup.verify.start'), 'verify-start', false, busy) +
            button(tx('Verify later', '稍后验证', '稍後驗證'), 'verify-later', true, busy) +
            '</div>'
        );
    }
    function renderBackup() {
        if (additionalPresentation()) return renderAdditionalBackup();
        const pending = page === 'account-backup-pending';
        const verifyFirst = firstVerification();
        const intro = verifyFirst
            ? ''
            : '<div class="accounts-backup-hero"><h2>' +
              esc(backupTitle()) +
              '</h2></div>' +
              (pending
                  ? note(t('onboarding.resumeBackup'))
                  : backupOrigin
                    ? note(t('onboarding.backupStoreOffline'))
                    : '<p class="accounts-flow-guidance accounts-backup-guidance">' +
                      esc(t('accounts.add.backup.body')) +
                      '</p>');
        const html = intro + (fail('system-auth-repair') ? note(t('accounts.add.systemAuthRepair')) : '');
        if (pending)
            return (
                html +
                section(
                    '',
                    '<div class="accounts-native-form">' +
                        field(
                            'account-resume-passphrase',
                            tx('App passphrase', 'App 口令'),
                            tx('Enter your app passphrase', '输入你的 App 口令'),
                            { type: 'password' }
                        ) +
                        '</div>'
                ) +
                errorBox(error) +
                button(tx('Reveal recovery phrase', '显示恢复短语'), 'resume', false, busy || !F.quick()) +
                pendingReviewExit()
            );
        if (page === 'account-backup')
            return (
                html +
                backupWordGrid(backupWords()) +
                note(t('backup.verify.presentationHint')) +
                errorBox(error) +
                button(t('backup.verify.start'), 'verify-start', false, busy)
            );
        if (!challenge.length)
            challenge = [...Array(backupWords().length).keys()]
                .sort(() => Math.random() - 0.5)
                .slice(0, 3)
                .sort((a, b) => a - b);
        return (
            html +
            section(
                '',
                '<div class="accounts-native-form">' +
                    (verifyFirst ? '' : '<h3>' + esc(t('backup.verify.title')) + '</h3>') +
                    note(t(verifyFirst ? 'backup.verify.first.body' : 'backup.verify.body')) +
                    challenge
                        .map(
                            (position, i) =>
                                '<div class="settings-detail-field"><label for="backup-word-' +
                                i +
                                '">' +
                                esc(t('backup.verify.wordLabel', { position: position + 1 })) +
                                '</label><input id="backup-word-' +
                                i +
                                '" data-verification-word="' +
                                i +
                                '" aria-label="' +
                                esc(t('backup.verify.wordAccessibilityLabel', { position: position + 1 })) +
                                '" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="' +
                                esc(t('backup.verify.wordPlaceholder')) +
                                '" value="' +
                                esc(answers[i]) +
                                '"></div>'
                        )
                        .join('') +
                    '</div>'
            ) +
            '<div data-account-error>' +
            errorBox(error) +
            '</div>' +
            button(t('backup.verify.showPhrase'), 'show-phrase', true, busy) +
            button(
                t('backup.verify.submit'),
                'verify-submit',
                false,
                busy || (!F.quick() && answers.some((a) => !a.trim()))
            )
        );
    }
    function render() {
        const titles = {
            accounts: t('settings.accounts'),
            'account-details': tx('Account', '账户'),
            'add-account': isFirst ? 'Fresnica' : t('accounts.add.title'),
            'account-create': t('accounts.add.create.title'),
            'account-import-phrase': t('accounts.add.importMnemonic.title'),
            'account-import-secret': t('accounts.add.importSecret.title'),
            'account-hd': t('accounts.add.deriveHd.title'),
            'account-watch-only': t('accounts.add.watchOnly.title'),
            'account-backup': backupOrigin
                ? 'Fresnica'
                : isFirst
                  ? tx('Recovery phrase', '恢复短语')
                  : tx('Back up recovery phrase', '备份助记词', '備份助記詞'),
            'account-backup-verify': backupOrigin
                ? 'Fresnica'
                : firstVerification()
                  ? t('backup.verify.first.title')
                  : t('accounts.add.backup.title'),
            'account-backup-pending': 'Fresnica',
        };
        heading.textContent = titles[page];
        document.title = 'Fresnica — ' + titles[page];
        header.replaceChildren();
        back.setAttribute('aria-label', t('common.back'));
        back.hidden =
            (page.startsWith('account-backup') && !additionalPresentation()) || (page === 'add-account' && isFirst);
        header.setAttribute('aria-hidden', 'true');
        back.href =
            page === 'accounts'
                ? './mobile-settings.html'
                : page === 'account-details'
                  ? link('accounts')
                  : page === 'add-account'
                    ? from === 'home'
                        ? './mobile-demo-1-1.html'
                        : link('accounts')
                    : link('add-account');
        phone.classList.toggle('accounts-setup-phone', !['accounts', 'account-details'].includes(page));
        let html;
        if (page === 'accounts') html = renderAccounts();
        else if (page === 'account-details') html = renderDetails();
        else if (page === 'add-account')
            html =
                (isFirst
                    ? '<div class="accounts-first-intro"><p>' +
                      esc(tx('STELLAR WALLET', 'STELLAR 钱包', 'STELLAR 錢包')) +
                      '</p><h2>' +
                      esc(tx('Set up Fresnica', '设置 Fresnica', '設定 Fresnica')) +
                      '</h2></div>'
                    : '') +
                (isFirst ? note(t('onboarding.chooseMethod')) : '') +
                section(
                    '',
                    choice(
                        t('accounts.add.create.title'),
                        t('accounts.add.create.subtitle'),
                        'account-create',
                        'plus'
                    ) +
                        choice(
                            t('accounts.add.importMnemonic.title'),
                            t('accounts.add.importMnemonic.subtitle'),
                            'account-import-phrase',
                            'phrase'
                        ) +
                        choice(
                            t('accounts.add.importSecret.title'),
                            t('accounts.add.importSecret.subtitle'),
                            'account-import-secret',
                            'key'
                        ) +
                        (!isFirst
                            ? choice(
                                  t('accounts.add.deriveHd.title'),
                                  t(
                                      hdSources().length
                                          ? 'accounts.add.deriveHd.subtitle'
                                          : 'accounts.add.deriveHd.unavailableSubtitle'
                                  ),
                                  'account-hd',
                                  'hd',
                                  !hdSources().length
                              )
                            : '') +
                        choice(
                            t('accounts.add.watchOnly.title'),
                            t('accounts.add.watchOnly.subtitle'),
                            'account-watch-only',
                            'eye'
                        )
                );
        else if (page.startsWith('account-backup')) html = renderBackup();
        else html = renderForm();
        content.classList.toggle('accounts-first-create-layout', page === 'account-create' && isFirst);
        content.classList.toggle('accounts-as17-backup', additionalPresentation());
        content.innerHTML = html;
        for (const [id, value] of Object.entries(formDraft)) {
            const node = content.querySelector('#' + id);
            if (node) node.value = value;
        }
        updateReadiness();
    }
    function updateReadiness() {
        if (page === 'account-backup-pending') {
            const node = content.querySelector('[data-account-action="resume"]');
            const input = content.querySelector('#account-resume-passphrase');
            if (input) input.disabled = busy;
            if (node) {
                node.disabled = busy || (!F.quick() && !input?.value);
                node.setAttribute('aria-busy', String(busy));
            }
            return;
        }
        if (page === 'account-backup-verify') {
            const node = content.querySelector('[data-account-action="verify-submit"]');
            content.querySelectorAll('[data-verification-word]').forEach((input) => {
                input.disabled = busy;
            });
            if (node) {
                node.disabled = busy || (!F.quick() && answers.some((value) => !value.trim()));
                node.setAttribute('aria-busy', String(busy));
            }
            return;
        }
        const submit = content.querySelector('[data-account-action="submit"]');
        if (!submit) return;
        const value = (id) => content.querySelector('#' + id)?.value || '';
        const watch = page === 'account-watch-only';
        const derive = page === 'account-hd';
        let ready = !watch || isFirst || !!value('account-address').trim();
        if (!isFirst && ['account-import-phrase', 'account-import-secret'].includes(page))
            ready = ready && !!value('account-material').trim();
        if (derive) {
            const index = Number(value('account-index'));
            const valid =
                /^\d+$/.test(value('account-index').trim()) &&
                Number.isSafeInteger(index) &&
                index >= 0 &&
                index <= 2147483647;
            content.querySelector('[data-hd-path]').textContent = valid
                ? t('accounts.add.deriveHd.path') + ': m/44′/148′/' + index + '′'
                : t('accounts.add.deriveHd.invalidPath');
            ready = ready && valid;
        }
        submit.disabled = busy || passphraseDialog || (derive && !selectedHdSource()) || (!ready && !F.quick());
        submit.setAttribute('aria-busy', String(busy));
        content.querySelectorAll('#account-form input,#account-form textarea,#account-form select').forEach((input) => {
            input.disabled = busy || passphraseDialog;
        });
    }
    function showError(message) {
        error = message;
        const slot = content.querySelector('[data-account-error]');
        if (slot) slot.innerHTML = errorBox(error);
        else render();
    }
    function openBackupPicker(kind, trigger) {
        if (!additionalPresentation() || !['language', 'length'].includes(kind) || busy) return;
        backupPicker = kind;
        opener = trigger;
        trigger.setAttribute('aria-expanded', 'true');
        sheetTitle.textContent = backupPickerTitle(kind);
        sheetClose.setAttribute('aria-label', t('common.close'));
        const lengths = [12, 24].map((value) => [value, backupLengthLabel(value)]);
        const options = kind === 'language' ? backupLanguages : lengths;
        const selected = kind === 'language' ? backupLanguage : backupLength;
        sheetBody.innerHTML =
            '<div class="accounts-backup-options" role="radiogroup" aria-labelledby="settings-detail-dialog-title">' +
            options
                .map(
                    ([value, label]) =>
                        '<button type="button" class="accounts-backup-option" role="radio" aria-checked="' +
                        String(value === selected) +
                        '" data-account-action="backup-option" data-backup-value="' +
                        esc(String(value)) +
                        '"><span>' +
                        esc(label) +
                        '</span>' +
                        (value === selected ? svg('check') : '') +
                        '</button>'
                )
                .join('') +
            '</div>';
        overlay.dataset.backupPicker = kind;
        overlay.hidden = false;
        content.inert = true;
        header.parentElement.inert = true;
        sheetBody.querySelector('[aria-checked="true"]')?.focus();
    }
    function openBackupConfirmation(kind, trigger) {
        if (!additionalPresentation() || busy || backupPicker) return;
        backupPicker = kind;
        opener = trigger;
        trigger.setAttribute('aria-expanded', 'true');
        let title = tx('Skip backup verification?', '跳过备份验证？', '跳過備份驗證？');
        let risk = tx(
            'Without a secure recovery phrase backup, losing access to your wallet could mean losing this account permanently.',
            '如果尚未安全备份助记词，一旦失去钱包访问权限，你可能永久失去此账户。',
            '如果尚未安全備份助記詞，一旦失去錢包存取權限，你可能永久失去此帳戶。'
        );
        let keep = tx('Continue backup', '继续备份', '繼續備份');
        let confirm = tx('Confirm skip', '确认跳过', '確認跳過');
        let action = 'verify-later-confirm';
        if (kind === 'regenerate') {
            title = tx('Regenerate recovery phrase?', '换一组助记词？', '換一組助記詞？');
            risk = tx(
                'This replaces the current recovery phrase. Write down and securely back up the new words.',
                '更换后，当前这组助记词将不再用于新建账户。请重新抄写并安全备份新的助记词。',
                '更換後，目前這組助記詞將不再用於新建帳戶。請重新抄寫並安全備份新的助記詞。'
            );
            keep = tx('Keep current phrase', '保留当前助记词', '保留目前助記詞');
            confirm = tx('Confirm change', '确认更换', '確認更換');
            action = 'backup-regenerate-confirm';
        }
        sheetTitle.textContent = title;
        sheetClose.setAttribute('aria-label', t('common.close'));
        sheetBody.innerHTML =
            '<div class="accounts-backup-skip"><span class="accounts-backup-skip-icon">' +
            svg('shieldAlert') +
            '</span><p class="accounts-backup-risk">' +
            esc(risk) +
            '</p>' +
            button(keep, 'dialog-close') +
            button(confirm, action, true) +
            '</div>';
        overlay.dataset.backupPicker = kind;
        overlay.hidden = false;
        content.inert = true;
        header.parentElement.inert = true;
        sheetBody.querySelector('[data-account-action="dialog-close"]')?.focus();
    }
    function regenerateBackup() {
        backupOffset = (backupOffset + 1) % 24;
        challenge = [];
        answers = ['', '', ''];
        error = '';
        rememberBackupPreview();
    }
    function deferBackup() {
        if (!additionalPresentation() || busy) return;
        const a = getAccount();
        if (!a) {
            complete();
            return;
        }
        const pending = S.accounts().map((row) => (row.id === a.id ? { ...row, backupStatus: 'pending' } : row));
        if (!S.saveAccounts(pending)) {
            showError(t('accounts.add.defaultError'));
            return;
        }
        accountId = a.id;
        S.saveSession({ pendingAccountId: a.id, returnTo: from === 'home' ? 'home' : 'accounts' });
        rememberBackupPreview();
        complete();
    }
    function closeDialog() {
        if (busy) return;
        if (backupPicker) {
            backupPicker = '';
            delete overlay.dataset.backupPicker;
            content.inert = false;
            header.parentElement.inert = false;
            opener?.setAttribute('aria-expanded', 'false');
        }
        const wasPassphrase = passphraseDialog;
        passphraseDialog = false;
        overlay.hidden = true;
        delete overlay.dataset.reviewSurface;
        sheetBody.replaceChildren();
        if (wasPassphrase) {
            shortAccepted = false;
            sheetClose.disabled = false;
            updateReadiness();
        }
        if (opener?.isConnected) opener.focus();
    }
    function updatePassphraseDialog() {
        const input = sheetBody.querySelector('#account-passphrase');
        const confirm = sheetBody.querySelector('#account-confirm');
        const submit = sheetBody.querySelector('[data-account-action="authorize-form"]');
        if (!input || !submit) return;
        let ready = !!input.value;
        if (confirm) {
            const result = assess(input.value);
            const guidanceNode = sheetBody.querySelector('[data-passphrase-guidance]');
            const focused = guidanceNode.contains(document.activeElement);
            guidanceNode.innerHTML = guidance(input.value, shortAccepted);
            if (focused) guidanceNode.querySelector('[data-short-risk]')?.focus();
            const count = sheetBody.querySelector('[data-passphrase-count]');
            count.hidden = isFirst && result.count === 0;
            count.textContent = count.hidden
                ? ''
                : t('onboarding.passphraseCount', { count: result.count, minimum: 15 });
            sheetBody.querySelector('[data-passphrase-match]').textContent =
                confirm.value && confirm.value === input.value ? t('onboarding.confirmationMatches') : '';
            ready = !result.rejection && (result.meetsMinimum || shortAccepted) && confirm.value === input.value;
        }
        submit.disabled = busy || (!ready && !F.quick());
        submit.setAttribute('aria-busy', String(busy));
        sheetClose.disabled = busy;
    }
    function requestSubmit() {
        if (busy || passphraseDialog) return;
        if (page === 'account-watch-only') {
            submitForm();
            return;
        }
        const derive = page === 'account-hd';
        if (derive && !selectedHdSource()) return;
        const newPassphrase = !derive && !hasProtected();
        opener = document.activeElement;
        passphraseDialog = true;
        shortAccepted = false;
        showError('');
        sheetTitle.textContent = newPassphrase
            ? tx('Set App Passphrase', '设置 App 口令', '設定 App 口令')
            : tx('Verify App Passphrase', '验证 App 口令', '驗證 App 口令');
        sheetBody.innerHTML =
            '<form id="account-passphrase-dialog" class="accounts-native-form" autocomplete="off">' +
            (isFirst && page === 'account-create' && newPassphrase ? note(t('onboarding.createDescription')) : '') +
            field(
                'account-passphrase',
                t(newPassphrase ? 'accounts.add.newPassphrase' : 'accounts.add.currentPassphrase'),
                t(
                    newPassphrase
                        ? 'accounts.add.newPassphrasePlaceholder'
                        : 'accounts.add.currentPassphrasePlaceholder'
                ),
                { type: 'password' }
            ) +
            (newPassphrase
                ? field(
                      'account-confirm',
                      t('accounts.add.confirmPassphrase'),
                      t('accounts.add.confirmPassphrasePlaceholder'),
                      { type: 'password' }
                  ) +
                  '<div class="accounts-passphrase-notes">' +
                  note(t('security.policy.keys')) +
                  '<div data-passphrase-guidance></div></div>' +
                  '<p class="accounts-flow-guidance" data-passphrase-count></p>' +
                  '<p class="accounts-flow-guidance" data-passphrase-match></p>'
                : '') +
            '<div data-dialog-error></div><div class="accounts-action-pair">' +
            button(t('common.cancel'), 'dialog-close', true) +
            button(
                newPassphrase ? tx('Set and continue', '设置并继续', '設定並繼續') : tx('Verify', '验证', '驗證'),
                'authorize-form'
            ) +
            '</div></form>';
        overlay.hidden = false;
        updateReadiness();
        updatePassphraseDialog();
        sheetBody.querySelector('#account-passphrase')?.focus();
    }
    function authorizeForm() {
        const submit = sheetBody.querySelector('[data-account-action="authorize-form"]');
        if (!passphraseDialog || busy || !submit || submit.disabled) return;
        if (fail('wrong-passphrase')) {
            sheetBody.querySelector('[data-dialog-error]').innerHTML = errorBox(
                t('accounts.add.import.invalidPassphrase')
            );
            const input = sheetBody.querySelector('#account-passphrase');
            input.value = '';
            if (sheetBody.querySelector('#account-confirm')) sheetBody.querySelector('#account-confirm').value = '';
            shortAccepted = false;
            updatePassphraseDialog();
            input.focus();
            return;
        }
        closeDialog();
        submitForm();
    }
    function openDialog(kind) {
        opener = document.activeElement;
        const a = getAccount();
        if (!a) return;
        accountDialogErrorKey = '';
        sheetTitle.textContent = t(kind === 'rename' ? 'accounts.rename.title' : 'accounts.delete.title');
        sheetClose.setAttribute('aria-label', t('common.close'));
        sheetBody.innerHTML =
            kind === 'rename'
                ? note(t('accounts.rename.description')) +
                  field('account-rename', t('accounts.rename.field'), t('accounts.rename.placeholder'), {
                      value: a.name,
                  }) +
                  '<div data-dialog-error></div><div class="accounts-action-pair">' +
                  button(t('accounts.rename.cancel'), 'dialog-close', true) +
                  button(t('accounts.rename.save'), 'rename-save') +
                  '</div>'
                : note(t('accounts.delete.description')) +
                  '<div data-dialog-error></div><div class="accounts-action-pair">' +
                  button(t('accounts.delete.cancel'), 'dialog-close', true) +
                  button(t('accounts.delete.confirm'), 'remove-confirm') +
                  '</div>';
        overlay.dataset.reviewSurface = kind === 'rename' ? 'AS13' : 'AS14';
        overlay.hidden = false;
        (sheetBody.querySelector('input') || sheetBody.querySelector('button'))?.focus();
    }
    function localizeAccountDialog(isRename) {
        const key = isRename ? 'accounts.rename.' : 'accounts.delete.';
        sheetTitle.textContent = t(key + 'title');
        sheetClose.setAttribute('aria-label', t('common.close'));
        sheetBody.querySelector('.accounts-flow-guidance').textContent = t(key + 'description');
        if (isRename) {
            sheetBody.querySelector('label[for="account-rename"]').textContent = t(key + 'field');
            sheetBody.querySelector('#account-rename').placeholder = t(key + 'placeholder');
        }
        sheetBody.querySelector('[data-account-action="dialog-close"]').textContent = t(key + 'cancel');
        const confirm = sheetBody.querySelector(
            isRename ? '[data-account-action="rename-save"]' : '[data-account-action="remove-confirm"]'
        );
        confirm.textContent = t(
            key + (isRename ? (confirm.disabled ? 'saving' : 'save') : confirm.disabled ? 'deleting' : 'confirm')
        );
        const alert = sheetBody.querySelector('[data-dialog-error] [role="alert"]');
        if (alert && accountDialogErrorKey) alert.textContent = t(accountDialogErrorKey);
        opener = content.querySelector(isRename ? '[data-account-action="rename"]' : '[data-account-action="remove"]');
    }
    async function submitForm() {
        if (busy) return;
        const val = (id) => content.querySelector('#' + id)?.value || '';
        const create = page === 'account-create',
            watch = page === 'account-watch-only',
            phrase = page === 'account-import-phrase',
            derive = page === 'account-hd';
        const material = val('account-material').trim();
        const name = val('account-label').trim() || (F.quick() ? 'Wallet ' + (S.accounts().length + 1) : '');
        let address = val('account-address').trim().toUpperCase();
        if (F.quick() && watch && (!validAddress(address) || S.accounts().some((a) => a.address === address))) {
            let index = S.accounts().length + 9;
            do {
                address = publicAddress(index++);
            } while (S.accounts().some((a) => a.address === address));
        }
        let invalid = '';
        if (watch && !validAddress(address)) invalid = t('contacts.error.address');
        if (phrase && (!material || ![12, 15, 18, 21, 24].includes(material.split(/\s+/).length)))
            invalid = t('accounts.add.import.invalidMaterial');
        if (!create && !watch && !phrase && !derive && !/^S[A-Z0-9_-]{8,}$/i.test(material))
            invalid = t('accounts.add.import.invalidMaterial');
        if (
            phrase &&
            !isFirst &&
            (!/^\d+$/.test(val('account-index').trim()) ||
                !Number.isSafeInteger(Number(val('account-index'))) ||
                Number(val('account-index')) < 0)
        )
            invalid = t('accounts.add.import.invalidIndex');
        if (invalid && !F.quick()) {
            showError(invalid);
            return;
        }
        busy = true;
        error = '';
        updateReadiness();
        const owner = ++generation;
        const action = content.querySelector('[data-account-action="submit"]');
        action?.setAttribute('aria-busy', 'true');
        await busyDelay();
        if (owner !== generation) return;
        busy = false;
        const errors = {
            'wrong-passphrase': 'accounts.add.import.invalidPassphrase',
            'invalid-material': 'accounts.add.import.invalidMaterial',
            'account-exists': derive ? 'accounts.add.deriveHd.accountExists' : 'accounts.add.import.accountExists',
            'account-hidden': derive ? 'accounts.add.deriveHd.accountHidden' : 'accounts.add.import.accountHidden',
            'protected-missing': 'accounts.add.import.protectedSignerMissing',
            'default-error': 'accounts.add.defaultError',
            'save-error': 'accounts.add.error',
            'source-unavailable': 'accounts.add.deriveHd.sourceUnavailable',
        };
        if (errors[scenario()] && !(create && scenario() === 'default-error')) {
            showError(t(errors[scenario()]));
            updateReadiness();
            return;
        }
        const source = derive ? selectedHdSource() : null;
        if (derive && !source) {
            showError(t('accounts.add.deriveHd.sourceUnavailable'));
            updateReadiness();
            return;
        }
        if (watch && S.accounts().some((a) => a.networkId === S.network() && a.address === address)) {
            showError(t('accounts.add.error'));
            updateReadiness();
            return;
        }
        const record = sampleAccount(
            create ? 'create' : watch ? 'watch-only' : phrase || derive ? 'mnemonic' : 'secret',
            name,
            watch ? address : undefined
        );
        if (derive) {
            record.sourceId = source.id;
            const index = Number(val('account-index'));
            record.derivationIndex = F.quick() && (!Number.isSafeInteger(index) || index < 0) ? 1 : index;
            record.backupStatus = 'confirmed';
            if (!F.quick()) {
                record.active = false;
                record.balance = '0';
            }
        }
        if (!S.saveAccounts([...S.accounts(), record])) {
            showError(t('accounts.add.error'));
            updateReadiness();
            return;
        }
        accountId = record.id;
        clearInputs();
        if (create) {
            S.saveSession({
                pendingAccountId: record.id,
                returnTo: isFirst || from === 'home' ? 'home' : 'accounts',
                backupPreview: null,
            });
            backupLanguage = 'english';
            backupLength = 12;
            backupOffset = 0;
            backupOrigin = false;
            challenge = [];
            setStage('account-backup');
        } else {
            if (!watch && !S.setActiveAccount(record.id)) {
                showError(t('accounts.add.defaultError'));
                return;
            }
            if (isFirst) S.saveSession({ networkConfirmed: true, pendingAccountId: null, onboardingFixture: false });
            complete();
        }
    }
    async function confirmBackup() {
        if (busy || (!F.quick() && answers.some((value) => !value.trim()))) return;
        // Initial wallet creation in this preview uses display fixtures, not recovery material.
        // Verify only that the review inputs are filled; retain strict matching for add/resume.
        if (
            !F.quick() &&
            (!isFirst || backupOrigin) &&
            !challenge.every((position, i) => answers[i].trim().toLowerCase() === backupWords()[position].toLowerCase())
        ) {
            showError(t('backup.verify.mismatch'));
            return;
        }
        busy = true;
        answers = ['', '', ''];
        clearInputs();
        content.innerHTML = note(tx('Saving…', '正在保存…'));
        const owner = ++generation;
        await busyDelay();
        if (owner !== generation) return;
        busy = false;
        const a = getAccount();
        if (fail('default-error', 'backup-default-error', 'backup-error', 'save-error') || !a) {
            if (a) {
                S.saveAccounts(
                    S.accounts().map((row) => (row.id === a.id ? { ...row, backupStatus: 'pending' } : row))
                );
                S.saveSession({ pendingAccountId: a.id });
            }
            backupOrigin = true;
            setStage('account-backup-pending');
            error = t('accounts.add.defaultError');
            render();
            return;
        }
        const saved = S.saveAccounts(
            S.accounts().map((row) => (row.id === a.id ? { ...row, backupStatus: 'confirmed' } : row))
        );
        if (!saved || !S.setActiveAccount(a.id)) {
            S.saveAccounts(S.accounts().map((row) => (row.id === a.id ? { ...row, backupStatus: 'pending' } : row)));
            backupOrigin = true;
            setStage('account-backup-pending');
            error = t('accounts.add.defaultError');
            render();
            return;
        }
        S.saveSession({
            pendingAccountId: null,
            networkConfirmed: true,
            onboardingFixture: false,
            fixturePendingComplete: true,
            backupPreview: null,
        });
        complete();
    }
    content.addEventListener('input', (event) => {
        const node = event.target;
        if (node.id && node.id !== 'account-resume-passphrase' && !node.matches('[data-verification-word]'))
            formDraft[node.id] = node.value;
        if (node.matches('[data-verification-word]')) answers[Number(node.dataset.verificationWord)] = node.value;
        if (node.id === 'account-passphrase') shortAccepted = false;
        updateReadiness();
    });
    content.addEventListener('change', (event) => {
        if (event.target.id && event.target.matches('select')) formDraft[event.target.id] = event.target.value;
        if (event.target.matches('[data-short-risk]')) shortAccepted = event.target.checked;
        updateReadiness();
    });
    content.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!content.querySelector('[data-account-action="submit"]')?.disabled) requestSubmit();
    });
    back.addEventListener('click', (event) => {
        if (!additionalPresentation()) return;
        event.preventDefault();
        openBackupConfirmation('skip', back);
    });
    phone.addEventListener('click', async (event) => {
        const node = event.target.closest('[data-account-action]');
        if (!node || node.disabled) return;
        const action = node.dataset.accountAction;
        const a = getAccount();
        if (action === 'add') {
            navigate('add-account');
            return;
        }
        if (action === 'submit') {
            requestSubmit();
            return;
        }
        if (action === 'authorize-form') {
            authorizeForm();
            return;
        }
        if (action === 'backup-picker') {
            openBackupPicker(node.dataset.pickerKind, node);
            return;
        }
        if (action === 'backup-option' && backupPicker && additionalPresentation()) {
            const kind = backupPicker;
            const value = node.dataset.backupValue;
            let changed = false;
            if (kind === 'language' && backupLanguages.some(([language]) => language === value)) {
                changed = backupLanguage !== value;
                backupLanguage = value;
            } else if (kind === 'length' && ['12', '24'].includes(value)) {
                changed = backupLength !== Number(value);
                backupLength = Number(value);
            }
            closeDialog();
            if (changed) {
                regenerateBackup();
                render();
                content.querySelector('[data-picker-kind="' + kind + '"]')?.focus();
            }
            return;
        }
        if (action === 'backup-regenerate' && additionalPresentation()) {
            openBackupConfirmation('regenerate', node);
            return;
        }
        if (action === 'backup-regenerate-confirm' && backupPicker === 'regenerate' && additionalPresentation()) {
            closeDialog();
            regenerateBackup();
            render();
            content.querySelector('[data-account-action="backup-regenerate"]')?.focus();
            return;
        }
        if (action === 'verify-later') {
            openBackupConfirmation('skip', node);
            return;
        }
        if (action === 'verify-later-confirm' && backupPicker === 'skip' && additionalPresentation()) {
            closeDialog();
            deferBackup();
            return;
        }
        if (action === 'verify-start') {
            challenge = [];
            answers = ['', '', ''];
            setStage('account-backup-verify');
            return;
        }
        if (action === 'show-phrase') {
            answers = ['', '', ''];
            challenge = [];
            setStage('account-backup');
            return;
        }
        if (action === 'verify-submit') {
            confirmBackup();
            return;
        }
        if (action === 'resume') {
            if (busy) return;
            busy = true;
            updateReadiness();
            const owner = ++generation;
            const input = content.querySelector('#account-resume-passphrase');
            if (input) input.value = '';
            await busyDelay();
            if (owner !== generation) return;
            busy = false;
            if (fail('wrong-passphrase', 'resume-error')) {
                error = t('accounts.add.import.invalidPassphrase');
                render();
            } else {
                backupOrigin = true;
                setStage('account-backup');
            }
            return;
        }
        if (action === 'copy') {
            const target = S.accounts().find((item) => item.id === node.dataset.id) || a;
            const copied = target && !fail('copy-error') && (await F.copy(target.address));
            F.notify(t(copied ? 'accounts.copy.success' : 'accounts.copy.error'));
            return;
        }
        if (action === 'rename' || action === 'remove') {
            openDialog(action === 'rename' ? 'rename' : 'remove');
            return;
        }
        if (action === 'dialog-close') {
            closeDialog();
            return;
        }
        if (action === 'rename-save' || action === 'remove-confirm') {
            if (busy || !a) return;
            busy = true;
            const name = sheetBody.querySelector('#account-rename')?.value.trim() || '';
            sheetBody.querySelectorAll('button,input').forEach((el) => {
                el.disabled = true;
            });
            sheetClose.disabled = true;
            node.textContent = t(action === 'rename-save' ? 'accounts.rename.saving' : 'accounts.delete.deleting');
            await busyDelay();
            busy = false;
            sheetClose.disabled = false;
            if (action === 'remove-confirm') {
                const remaining = S.accounts().filter((item) => item.id !== a.id);
                if (
                    fail('pending-transaction') ||
                    (Array.isArray(a.pendingTransactions) ? a.pendingTransactions.length > 0 : !!a.pendingTransactions)
                )
                    accountDialogErrorKey = 'accounts.delete.pendingError';
                else if (!a.hidden && remaining.length && remaining.every((item) => item.hidden))
                    accountDialogErrorKey = 'accounts.delete.visibleRequired';
                else if (fail('delete-error', 'save-error') || !S.saveAccounts(remaining))
                    accountDialogErrorKey = 'accounts.delete.error';
                else {
                    closeDialog();
                    if (!remaining.length) {
                        S.saveSession({ pendingAccountId: null, locked: false });
                        F.go('mobile-settings-detail.html', { view: 'add-account', context: 'first' });
                    } else F.go('mobile-settings.html');
                    return;
                }
            } else if (
                fail('rename-error', 'save-error') ||
                !S.saveAccounts(S.accounts().map((item) => (item.id === a.id ? { ...item, name } : item)))
            )
                accountDialogErrorKey = 'accounts.rename.error';
            else {
                closeDialog();
                render();
                return;
            }
            sheetBody.querySelectorAll('button,input').forEach((el) => {
                el.disabled = false;
            });
            node.textContent = t(action === 'rename-save' ? 'accounts.rename.save' : 'accounts.delete.confirm');
            sheetBody.querySelector('[data-dialog-error]').innerHTML = errorBox(t(accountDialogErrorKey));
            return;
        }
        if (action === 'visibility' && a && !busy) {
            busy = true;
            error = '';
            render();
            await busyDelay();
            busy = false;
            if (
                fail('visibility-error', 'save-error') ||
                !S.saveAccounts(
                    S.accounts().map((item) => (item.id === a.id ? { ...item, hidden: !item.hidden } : item))
                )
            )
                error = t('accounts.visibility.error');
            render();
            return;
        }
        if (action === 'send' || action === 'manage') {
            if (!a || !S.setActiveAccount(a.id)) {
                showError(t('accounts.select.error'));
                return;
            }
            F.go(action === 'send' ? 'mobile-send.html' : 'mobile-manage-assets.html', {
                account: a.id,
                from: 'account-detail',
            });
            return;
        }
        if (action === 'recovery')
            F.go('mobile-settings-detail.html', { view: 'account-recovery', account: a?.id, from: 'account-detail' });
    });
    sheetBody.addEventListener('input', (event) => {
        if (!passphraseDialog || !['account-passphrase', 'account-confirm'].includes(event.target.id)) return;
        if (event.target.id === 'account-passphrase') shortAccepted = false;
        const slot = sheetBody.querySelector('[data-dialog-error]');
        if (slot) slot.replaceChildren();
        updatePassphraseDialog();
    });
    sheetBody.addEventListener('change', (event) => {
        if (!passphraseDialog || !event.target.matches('[data-short-risk]')) return;
        shortAccepted = event.target.checked;
        updatePassphraseDialog();
    });
    sheetBody.addEventListener('keydown', (event) => {
        if (!passphraseDialog || event.key !== 'Enter' || event.target.type !== 'password') return;
        event.preventDefault();
        authorizeForm();
    });
    sheetBody.addEventListener('submit', (event) => {
        if (!passphraseDialog) return;
        event.preventDefault();
        authorizeForm();
    });
    sheetClose?.addEventListener('click', closeDialog);
    overlay?.addEventListener('click', (event) => {
        if (event.target === overlay) closeDialog();
    });
    overlay?.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            closeDialog();
        }
        if (event.key === 'Tab' && !overlay.hidden) {
            const nodes = [...overlay.querySelectorAll('button:not([disabled]),input:not([disabled])')];
            if (event.shiftKey && document.activeElement === nodes[0]) {
                event.preventDefault();
                nodes[nodes.length - 1]?.focus();
            } else if (!event.shiftKey && document.activeElement === nodes[nodes.length - 1]) {
                event.preventDefault();
                nodes[0]?.focus();
            }
        }
    });
    function retire() {
        generation += 1;
        busy = false;
        if (passphraseDialog || backupPicker) closeDialog();
        clearInputs();
        if (page === 'account-backup' || page === 'account-backup-verify') {
            backupOrigin = true;
            challenge = [];
            setStage('account-backup-pending');
        } else if (page !== 'account-backup-pending') updateReadiness();
    }
    window.addEventListener('blur', retire);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) retire();
    });
    window.addEventListener('pagehide', () => {
        if (passphraseDialog || backupPicker) closeDialog();
        clearInputs();
    });
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        if (passphraseDialog || backupPicker) closeDialog();
        render();
        const surface = overlay.dataset.reviewSurface;
        if (!overlay.hidden && (surface === 'AS13' || surface === 'AS14')) localizeAccountDialog(surface === 'AS13');
    });
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (event.detail?.type === 'network') retire();
        if (
            !busy &&
            ['accounts', 'network'].includes(event.detail?.type) &&
            ['accounts', 'account-details', 'add-account'].includes(page)
        )
            render();
    });
    render();
    if (page === 'account-details') {
        const surface = query.get('reviewSurface');
        if (surface === 'AS13') openDialog('rename');
        if (surface === 'AS14') openDialog('remove');
    }
})();
