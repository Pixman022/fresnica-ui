/* Native-aligned security UI with controlled material and local preference fixtures. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        A = window.FresnicaAccountUI;
    if (!F || !S) return;
    const { t, tx, esc } = F;
    const query = new URLSearchParams(location.search);
    const page = query.get('view');
    const scenario = () => F.scenario();
    const fail = (...values) => values.includes(scenario());
    const lock = ({ returnTo = 'settings' } = {}) => {
        S.saveSession({ locked: !F.quick(), returnTo });
        F.go('mobile-settings-detail.html', { view: 'lock' });
    };
    window.FresnicaSecurity = Object.freeze({ lock });
    if (!['security', 'recovery', 'account-recovery', 'passphrase', 'lock'].includes(page)) return;
    const phone = document.querySelector('.settings-detail-phone');
    if (!phone) return;
    window.FresnicaSecurityFlowActive = true;
    phone.classList.add('security-flow-phone');
    phone.dataset.flowCopy = '';
    const content = phone.querySelector('#settings-detail-content'),
        heading = phone.querySelector('#settings-detail-title');
    const back = phone.querySelector('.secondary-back'),
        overlay = phone.querySelector('.settings-detail-sheet-overlay');
    const sheetTitle = phone.querySelector('#settings-detail-dialog-title'),
        sheetBody = phone.querySelector('#settings-detail-dialog-body'),
        closeButton = phone.querySelector('.settings-detail-sheet-close');
    if (page === 'lock') {
        phone.classList.add('security-lock-screen');
        phone.querySelector('.secondary-header').hidden = true;
        const backdrop = document.createElement('iframe');
        backdrop.className = 'security-lock-backdrop';
        backdrop.title = 'Fresnica home preview';
        backdrop.setAttribute('sandbox', '');
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.setAttribute('inert', '');
        backdrop.tabIndex = -1;
        content.before(backdrop);
        // Reuse the public Home markup and styles, never the live account state or scripts.
        if (typeof fetch === 'function')
            fetch('./mobile-demo-1-1.html')
                .then((response) => {
                    if (!response.ok) throw new Error('Home preview unavailable');
                    return response.text();
                })
                .then((html) => {
                    const source = new DOMParser().parseFromString(html, 'text/html');
                    const home = source.querySelector('.home11-phone');
                    if (!home) return;
                    const styles = [...source.head.querySelectorAll('style, link[rel="stylesheet"]')]
                        .map((node) => node.outerHTML)
                        .join('');
                    const layers = [...home.children]
                        .filter((node) => node.matches('.phone-header, .home11-scroll, .phone-tabs'))
                        .map((node) => node.outerHTML)
                        .join('');
                    backdrop.srcdoc = `<!doctype html><html lang="en" data-demo-theme="dark"><head><meta name="viewport" content="width=device-width, initial-scale=1">${styles}<style>html,body{width:100%;height:100%;margin:0;overflow:hidden}.home11-phone{width:100%!important;height:100%!important;min-height:0!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important}.home11-scroll{overflow:hidden!important}</style></head><body data-wallet-page="home"><div class="home11-phone" inert>${layers}</div></body></html>`;
                })
                .catch(() => {
                    // The fixed dark surface remains usable if the static preview cannot load.
                });
    }
    const accountId = query.get('account') || S.activeAccount()?.id;
    const currentAccount = () => S.accounts().find((item) => item.id === accountId) || S.activeAccount();
    const hasProtected = () =>
        S.accounts().some((item) => item.canSign !== false && ['mnemonic', 'secret'].includes(item.recoveryKind));
    const platform = query.get('platform') || (fail('platform-ios') ? 'ios' : 'android');
    const developer = () => S.settings().developer === true || fail('developer', 'capture-warning');
    const saved = () => ({
        biometric: true,
        autoLock: 30,
        screenshotProtection: true,
        biometricAvailable: true,
        biometricEnrolled: true,
        ...S.security(),
    });
    let patch = {},
        busy = false,
        error = '',
        revealText = '',
        copied = false,
        accepted = false,
        generation = 0,
        selectedSignerId = '';
    let revealTimer = null,
        clipboardTimer = null,
        lastCopied = '',
        opener = null,
        securityAuthorization = null;
    const delays = () => new Promise((resolve) => setTimeout(resolve, 240));
    const timeoutKeys = {
        0: 'security.settings.timeout0',
        30: 'security.settings.timeout30000',
        60: 'security.settings.timeout60000',
        300: 'security.settings.timeout300000',
    };
    const paths = {
        finger: '<path d="M8 13V9a4 4 0 0 1 8 0v5M5 11V9a7 7 0 0 1 14 0v3M12 9v8M9 16c0 2 1 4 3 5m3-5c0 2-1 4-3 5"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
        lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        key: '<circle cx="8" cy="9" r="5"/><path d="m12 13 9 9M17 18l2-2"/>',
        chevron: '<path d="m9 18 6-6-6-6"/>',
    };
    const svg = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';
    const note = (text) => '<p class="security-footnote">' + esc(text) + '</p>';
    const alert = () => (error ? '<p class="security-error" role="alert">' + esc(error) + '</p>' : '');
    const section = (body) => '<section class="settings-detail-card">' + body + '</section>';
    const button = (label, action, muted = false, disabled = false) =>
        '<button type="button" class="settings-detail-cta' +
        (muted ? ' is-muted' : '') +
        '" data-security-action="' +
        action +
        '"' +
        (disabled ? ' disabled' : '') +
        '>' +
        esc(label) +
        '</button>';
    const field = (id, label, hint = '') =>
        '<div class="security-field"><label for="' +
        id +
        '">' +
        esc(label) +
        '</label><input id="' +
        id +
        '" type="password" autocomplete="off" spellcheck="false"' +
        (busy ? ' disabled' : '') +
        '>' +
        (hint ? note(hint) : '') +
        '</div>';
    const value = (id) => content.querySelector('#' + id)?.value || '';
    const switchRow = (key, label, hint, icon, on, disabled = false) =>
        '<div class="security-row"><span class="security-row-icon">' +
        svg(icon) +
        '</span><span class="security-row-copy"><b>' +
        esc(label) +
        '</b><small>' +
        esc(hint) +
        '</small></span><button type="button" class="security-switch" data-security-toggle="' +
        key +
        '" role="switch" aria-label="' +
        esc(label) +
        '" aria-checked="' +
        on +
        '"' +
        (disabled ? ' disabled' : '') +
        '></button></div>';
    const linkRow = (label, view, account) =>
        '<a class="security-row" href="./mobile-settings-detail.html?' +
        esc(new URLSearchParams({ view, ...(account ? { account } : {}) }).toString()) +
        '"><span class="security-row-icon">' +
        svg(view === 'passphrase' ? 'lock' : 'key') +
        '</span><span class="security-row-copy"><b>' +
        esc(label) +
        '</b></span><span class="security-chevron">' +
        svg('chevron') +
        '</span></a>';
    const eligible = () => {
        const a = currentAccount();
        return (
            !fail('recovery-unavailable', 'no-material') &&
            a &&
            a.canSign !== false &&
            a.type !== 'hardware' &&
            ['mnemonic', 'secret'].includes(a.recoveryKind) &&
            a.backupStatus !== 'pending'
        );
    };
    const recoverySigners = () => {
        const a = currentAccount();
        if (!eligible()) return [];
        if (Array.isArray(a.signers) && a.signers.length) return a.signers;
        const primary = {
            id: a.id,
            publicKey: a.address,
            recoveryKind: a.recoveryKind,
            derivationIndex: a.derivationIndex ?? 0,
        };
        return fail('multiple-signers')
            ? [
                  primary,
                  { id: a.id + '-secondary', publicKey: A?.publicAddress(96) || a.address, recoveryKind: 'secret' },
              ]
            : [primary];
    };
    function clearPasswords() {
        content.querySelectorAll('input[type="password"]').forEach((node) => {
            node.value = '';
        });
    }
    async function clearClipboard() {
        const owned = lastCopied;
        lastCopied = '';
        clearTimeout(clipboardTimer);
        if (!owned || !navigator.clipboard?.readText) return;
        try {
            if ((await navigator.clipboard.readText()) === owned) await navigator.clipboard.writeText('');
        } catch {
            /* Browser permission may restrict clipboard cleanup. */
        }
    }
    function hideMaterial(renderPage = true) {
        clearTimeout(revealTimer);
        revealText = '';
        copied = false;
        clearPasswords();
        clearClipboard();
        if (renderPage) render();
    }
    function returnAfterUnlock() {
        const target = S.session().returnTo;
        if (target === 'settings') F.go('mobile-settings.html');
        else if (target === 'accounts') F.go('mobile-settings-detail.html', { view: 'accounts' });
        else if (typeof target === 'string' && /^mobile-[a-z0-9-]+\.html(?:\?[^#]*)?$/.test(target)) {
            const parsed = new URL(target, location.href);
            F.go(parsed.pathname.split('/').pop(), Object.fromEntries(parsed.searchParams));
        } else F.home();
    }
    function render() {
        const recovery = page === 'recovery' || page === 'account-recovery';
        const title =
            page === 'security'
                ? t('security.policy.title')
                : recovery
                  ? t('recovery.title')
                  : page === 'lock'
                    ? t('session.locked')
                    : t('recovery.change');
        heading.textContent = title;
        document.title = 'Fresnica — ' + title;
        phone.querySelector('.secondary-header-end').replaceChildren();
        back.hidden = page === 'lock';
        back.setAttribute('aria-label', t('common.back'));
        back.href =
            page === 'security'
                ? './mobile-settings.html'
                : page === 'account-recovery' || query.get('from') === 'account-detail'
                  ? './mobile-settings-detail.html?view=account-details&account=' + encodeURIComponent(accountId || '')
                  : './mobile-settings-detail.html?view=security';
        let html = '';
        if (page === 'security') {
            const setting = { ...saved(), ...patch };
            const unavailable = fail('security-unavailable');
            html =
                note(t('security.policy.keys')) +
                section(
                    switchRow(
                        'biometric',
                        t('security.settings.biometric'),
                        t('security.settings.biometricNote'),
                        'finger',
                        setting.biometric,
                        busy || unavailable
                    ) +
                        '<div class="security-row"><span class="security-row-icon">' +
                        svg('clock') +
                        '</span><label class="security-row-copy" for="security-timeout"><b>' +
                        esc(t('security.settings.timeout')) +
                        '</b></label><select id="security-timeout" aria-label="' +
                        esc(t('security.settings.timeout')) +
                        '"' +
                        (busy || unavailable ? ' disabled' : '') +
                        '>' +
                        [0, 30, 60, 300]
                            .map(
                                (timeout) =>
                                    '<option value="' +
                                    timeout +
                                    '"' +
                                    (Number(setting.autoLock) === timeout ? ' selected' : '') +
                                    '>' +
                                    esc(t(timeoutKeys[timeout])) +
                                    '</option>'
                            )
                            .join('') +
                        '</select></div>' +
                        (platform === 'android'
                            ? switchRow(
                                  'screenshotProtection',
                                  t('security.settings.capture'),
                                  t('security.settings.captureNote'),
                                  'shield',
                                  !developer() || setting.screenshotProtection,
                                  busy || unavailable || !developer()
                              )
                            : '')
                ) +
                (Object.keys(securityDraft()).length
                    ? button(t('security.settings.save'), 'save', false, busy || unavailable)
                    : '') +
                alert() +
                '<div class="security-recovery-links">' +
                section(linkRow(tx('Change App Passphrase', '修改应用口令', '變更應用程式口令'), 'passphrase')) +
                '</div>';
        } else if (recovery) {
            const a = currentAccount();
            html = '<div class="security-message is-warning">' + esc(t('recovery.warning')) + '</div>';
            if (!eligible()) html += note(t('recovery.unavailable'));
            else {
                const signers = recoverySigners();
                if (signers.length > 1)
                    html +=
                        '<div class="security-signer-options">' +
                        signers
                            .map(
                                (signer) =>
                                    '<button type="button" class="settings-detail-cta is-muted security-signer-option" data-security-signer="' +
                                    esc(signer.id) +
                                    '" aria-pressed="' +
                                    (selectedSignerId === signer.id) +
                                    '"' +
                                    (busy ? ' disabled' : '') +
                                    '>' +
                                    (selectedSignerId === signer.id ? '✓ ' : '') +
                                    esc(signer.publicKey || a.address) +
                                    '</button>'
                            )
                            .join('') +
                        '</div>';
                html +=
                    '<div class="security-protected">' +
                    field('security-recovery-current', t('recovery.current'), t('recovery.fresh')) +
                    '</div>' +
                    button(t('recovery.reveal'), 'reveal', false, true);
            }
            html +=
                '<textarea class="security-material-output" readonly aria-label="' +
                esc(t('recovery.title')) +
                '" rows="4">' +
                esc(revealText) +
                '</textarea>' +
                (revealText
                    ? button(t('recovery.copy'), 'copy', true, busy) + (copied ? note(t('recovery.copied')) : '')
                    : '') +
                alert() +
                button(t('recovery.hide'), 'hide', true, busy);
        } else if (page === 'passphrase') {
            html =
                note(t('recovery.changeNote')) +
                section(
                    '<div class="security-protected">' +
                        field('security-change-current', t('recovery.current'), t('recovery.fresh')) +
                        field('security-change-new', t('recovery.new')) +
                        field('security-change-confirm', t('recovery.confirm')) +
                        '<div data-security-guidance></div></div>'
                ) +
                alert() +
                button(t('recovery.change'), 'change', false, true);
        } else {
            const setting = saved();
            const biometric =
                setting.biometric &&
                setting.biometricAvailable !== false &&
                setting.biometricEnrolled !== false &&
                !fail('biometric-unavailable');
            html =
                '<div class="security-lock-hero"><img src="./fresnica-lock-logo.svg" alt="" width="86" height="86"><h2>Fresnica</h2><p class="security-lock-subtitle">' +
                esc(t('session.lockSubtitle')) +
                '</p></div><div class="security-lock-actions">';
            if (!F.quick()) {
                html += note(t('session.explanation'));
                html += section(
                    '<div class="security-protected">' + field('security-unlock', t('session.passphrase')) + '</div>'
                );
            }
            html += button(t(busy ? 'session.unlocking' : 'session.unlock'), 'unlock', false, true);
            if (!F.quick() && biometric) html += button(t('session.biometricUnlock'), 'biometric', true, busy);
            html += alert() + '</div>';
        }
        content.innerHTML = html;
        readiness();
    }
    function readiness() {
        const disable = (action, condition) => {
            const button = content.querySelector('[data-security-action="' + action + '"]');
            if (button) button.disabled = busy || condition;
        };
        if (page === 'security')
            disable(
                'save',
                fail('security-unavailable') || !Object.keys(securityDraft()).length || !!securityAuthorization
            );
        if (page === 'recovery' || page === 'account-recovery')
            disable('reveal', !F.quick() && !value('security-recovery-current'));
        if (page === 'lock') disable('unlock', !F.quick() && !value('security-unlock'));
        if (page === 'passphrase') {
            const text = value('security-change-new');
            const result = A?.assess(text);
            const guide = content.querySelector('[data-security-guidance]');
            if (guide && A) {
                const focused = guide.contains(document.activeElement);
                guide.innerHTML = A.guidance(text, accepted);
                if (focused) guide.querySelector('[data-short-risk]')?.focus();
            }
            disable(
                'change',
                !F.quick() &&
                    (!value('security-change-current') ||
                        !result ||
                        result.rejection ||
                        (!result.meetsMinimum && !accepted) ||
                        text !== value('security-change-confirm') ||
                        text === value('security-change-current'))
            );
        }
    }
    function closeSheet() {
        if (busy) return;
        overlay.hidden = true;
        sheetBody.replaceChildren();
        if (opener?.isConnected) opener.focus();
    }
    function captureWarning() {
        opener = document.activeElement;
        sheetTitle.textContent = t('security.settings.allowCapture');
        closeButton.setAttribute('aria-label', t('common.close'));
        sheetBody.innerHTML =
            note(t('security.settings.captureWarning')) +
            '<div class="security-dialog-actions"><button type="button" class="is-muted" data-security-action="cancel-capture">' +
            esc(t('common.cancel')) +
            '</button><button type="button" data-security-action="allow-capture">' +
            esc(t('security.settings.allowCapture')) +
            '</button></div>';
        overlay.hidden = false;
        sheetBody.querySelector('button')?.focus();
    }
    function securityDraft() {
        const current = saved();
        return Object.fromEntries(Object.entries(patch).filter(([key, value]) => current[key] !== value));
    }
    function saveSecuritySettings() {
        const draft = securityDraft();
        if (
            page !== 'security' ||
            busy ||
            securityAuthorization ||
            fail('security-unavailable') ||
            !Object.keys(draft).length
        )
            return;
        const captured = F.contextKey();
        const commit = async () => {
            const owner = ++generation;
            busy = true;
            error = '';
            render();
            await delays();
            if (owner !== generation) return false;
            if (captured !== F.contextKey() || document.hidden) {
                retire();
                return false;
            }
            busy = false;
            if (fail('save-error', 'wrong-passphrase', 'security-error') || !S.saveSecurity(draft)) {
                S.saveSecurity({ screenshotProtection: true });
                patch.screenshotProtection = true;
                if (!securityAuthorization) error = t('security.settings.error');
                render();
                return false;
            }
            patch = {};
            securityAuthorization = null;
            render();
            return true;
        };
        if (!hasProtected()) {
            void commit();
            return;
        }
        securityAuthorization = F.requestPassphrase({
            reviewSurface: 'AS22',
            title: t('security.settings.save'),
            compact: true,
            showPasswordToggle: true,
            inputLabel: tx('Current App Passphrase', '当前应用口令', '目前的應用程式口令'),
            failureMessage: t('security.settings.error'),
            contextKey: captured,
            onConfirm: commit,
            onCancel() {
                securityAuthorization = null;
                readiness();
                content.querySelector('[data-security-action="save"]:not([disabled])')?.focus();
            },
        });
        readiness();
    }
    async function perform(action) {
        if (busy) return;
        if (action === 'save') {
            saveSecuritySettings();
            return;
        }
        if (action === 'hide') {
            hideMaterial();
            return;
        }
        if (action === 'cancel-capture') {
            closeSheet();
            return;
        }
        if (action === 'allow-capture') {
            patch.screenshotProtection = false;
            closeSheet();
            render();
            return;
        }
        if (action === 'copy') {
            const text = revealText;
            const ok = text && !fail('copy-error', 'recovery-error') && (await F.copy(text));
            if (!ok) {
                error = t('recovery.error');
                render();
                return;
            }
            lastCopied = text;
            copied = true;
            clearTimeout(clipboardTimer);
            clipboardTimer = setTimeout(clearClipboard, 30000);
            render();
            return;
        }
        busy = true;
        error = '';
        readiness();
        const owner = ++generation;
        const used =
            action === 'change'
                ? {
                      current: value('security-change-current'),
                      next: value('security-change-new'),
                      confirm: value('security-change-confirm'),
                  }
                : null;
        if (action === 'reveal') {
            revealText = '';
            copied = false;
            clearTimeout(revealTimer);
            clearClipboard();
            const output = content.querySelector('.security-material-output');
            if (output) output.value = '';
        }
        clearPasswords();
        content.querySelectorAll('button,input,select').forEach((node) => {
            node.disabled = true;
        });
        const activeButton = content.querySelector('[data-security-action="' + action + '"]');
        activeButton?.setAttribute('aria-busy', 'true');
        if (action === 'unlock' || action === 'biometric') {
            const b = content.querySelector('[data-security-action="unlock"]');
            if (b) b.textContent = t('session.unlocking');
        }
        await delays();
        if (owner !== generation) return;
        busy = false;
        if (action === 'reveal') {
            if (fail('wrong-passphrase', 'recovery-error') || !eligible()) {
                error = t('recovery.error');
                render();
                return;
            }
            const a = currentAccount(),
                signers = recoverySigners(),
                signer = signers.find((item) => item.id === selectedSignerId) || signers[0];
            revealText =
                (signer?.recoveryKind || a.recoveryKind) === 'secret'
                    ? 'SAMPLE_SECRET_NOT_A_STELLAR_KEY'
                    : (A?.words().join(' ') || '') +
                      '\n' +
                      tx('Derivation index: ', '派生索引：') +
                      (signer?.derivationIndex ?? a.derivationIndex ?? 0) +
                      '\n' +
                      tx('Language: english', '语言：english');
            clearTimeout(revealTimer);
            revealTimer = setTimeout(() => hideMaterial(), 60000);
            render();
            return;
        }
        if (action === 'change') {
            const assessment = A?.assess(used.next);
            const pending =
                S.session().pendingAccountId ||
                S.accounts().some(
                    (a) =>
                        a.backupStatus === 'pending' ||
                        (Array.isArray(a.pendingTransactions)
                            ? a.pendingTransactions.length > 0
                            : !!a.pendingTransactions)
                );
            if (
                (!F.quick() &&
                    (!used.current ||
                        used.current === used.next ||
                        used.next !== used.confirm ||
                        assessment?.rejection ||
                        (!assessment?.meetsMinimum && !accepted))) ||
                pending ||
                fail(
                    'wrong-passphrase',
                    'change-error',
                    'pending-transaction',
                    'protected-missing',
                    'concurrent-change',
                    'pending-backup'
                )
            ) {
                accepted = false;
                error = t('recovery.changeError');
                render();
                return;
            }
            accepted = false;
            S.saveSession({ locked: !F.quick(), returnTo: 'settings' });
            F.go('mobile-settings-detail.html', { view: 'lock', from: 'passphrase' });
            return;
        }
        if (action === 'unlock' || action === 'biometric') {
            if (
                !F.quick() &&
                (fail('wrong-passphrase', 'unlock-error') || (action === 'biometric' && fail('biometric-error')))
            ) {
                error = t('session.failed');
                render();
                return;
            }
            S.saveSession({ locked: false, fixtureLockComplete: true });
            returnAfterUnlock();
        }
    }
    phone.addEventListener('click', (event) => {
        if (page === 'security' && securityAuthorization) return;
        const signer = event.target.closest('[data-security-signer]');
        if (signer && !busy) {
            selectedSignerId = signer.dataset.securitySigner;
            generation += 1;
            error = '';
            hideMaterial();
            return;
        }
        const toggle = event.target.closest('[data-security-toggle]');
        if (toggle && !toggle.disabled && !busy) {
            const key = toggle.dataset.securityToggle;
            const current = { ...saved(), ...patch };
            if (key === 'screenshotProtection' && current.screenshotProtection) captureWarning();
            else {
                patch[key] = !current[key];
                render();
            }
            return;
        }
        const action = event.target.closest('[data-security-action]');
        if (action && !action.disabled) perform(action.dataset.securityAction);
    });
    content.addEventListener('input', (event) => {
        if (event.target.id === 'security-change-new') accepted = false;
        readiness();
    });
    content.addEventListener('change', (event) => {
        if (event.target.id === 'security-timeout' && !securityAuthorization && !busy) {
            const timeout = Number(event.target.value);
            if (!Object.hasOwn(timeoutKeys, timeout)) return;
            patch.autoLock = timeout;
            render();
            content.querySelector('#security-timeout')?.focus();
        }
        if (event.target.matches('[data-short-risk]')) {
            accepted = event.target.checked;
            readiness();
        }
    });
    closeButton?.addEventListener('click', closeSheet);
    overlay?.addEventListener('click', (event) => {
        if (event.target === overlay) closeSheet();
    });
    overlay?.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            closeSheet();
        }
        if (event.key === 'Tab' && !overlay.hidden) {
            const nodes = [...overlay.querySelectorAll('button:not([disabled])')];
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
        securityAuthorization?.close('expired');
        busy = false;
        patch = {};
        accepted = false;
        error = '';
        hideMaterial(false);
        overlay.hidden = true;
        render();
    }
    window.addEventListener('blur', retire);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) retire();
    });
    window.addEventListener('pagehide', () => {
        generation += 1;
        securityAuthorization?.close('expired');
        hideMaterial(false);
    });
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        if (securityAuthorization) {
            generation += 1;
            securityAuthorization.close('expired');
            busy = false;
        }
        clearPasswords();
        render();
        if (overlay.hidden) return;
        const allow = sheetBody.querySelector('[data-security-action="allow-capture"]');
        if (!allow) return;
        const title = t('security.settings.allowCapture');
        sheetTitle.textContent = title;
        closeButton.setAttribute('aria-label', t('common.close'));
        sheetBody.querySelector('.security-footnote').textContent = t('security.settings.captureWarning');
        sheetBody.querySelector('[data-security-action="cancel-capture"]').textContent = t('common.cancel');
        allow.textContent = title;
        opener = content.querySelector('[data-security-toggle="screenshotProtection"]');
    });
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['network', 'active-account'].includes(event.detail?.type)) retire();
    });
    if (!F.quick() && page === 'lock' && !S.session().locked)
        S.saveSession({ locked: true, returnTo: S.session().returnTo || 'settings' });
    render();
})();
