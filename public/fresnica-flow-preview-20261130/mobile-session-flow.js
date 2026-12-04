/* Root routing and visibility simulation for the audited native SessionGate. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState;
    if (!F || !S) return;
    const { t, esc } = F;
    const phone = document.querySelector('.home11-phone');
    if (!phone) return;
    const params = new URLSearchParams(location.search);
    const filename = location.pathname.split('/').pop();
    const page = () => new URLSearchParams(location.search).get('view');
    const scenario = F.scenario();
    let rootScreen = null,
        redirecting = false,
        startupComplete = false,
        hiddenAt = null,
        scheduled = false;
    const hasSoftware = () =>
        S.accounts().some((a) => a.canSign !== false && ['mnemonic', 'secret'].includes(a.recoveryKind));
    const visible = () => S.accounts().filter((a) => !a.hidden && a.networkId === S.network());
    const move = (file, values) => {
        if (redirecting) return;
        redirecting = true;
        F.go(file, values);
    };
    const isAccountFlow = () =>
        filename === 'mobile-settings-detail.html' && (page()?.startsWith('account-') || page() === 'add-account');
    const isBackup = () => ['account-backup', 'account-backup-verify', 'account-backup-pending'].includes(page());
    function rootMessage(kind) {
        rootScreen?.remove();
        rootScreen = document.createElement('div');
        rootScreen.className = 'session-root-screen';
        rootScreen.dataset.flowCopy = '';
        rootScreen.setAttribute('role', kind === 'error' ? 'alert' : 'status');
        rootScreen.innerHTML =
            kind === 'error'
                ? '<h1>' + esc(t('app.startErrorTitle')) + '</h1><p>' + esc(t('app.unknownStartError')) + '</p>'
                : '<svg class="session-opening-spinner" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.6"/></svg><p>' +
                  esc(t('app.opening')) +
                  '</p>';
        phone.append(rootScreen);
    }
    function renderEmpty() {
        phone.dataset.emptyNetwork = 'true';
        if (filename !== 'mobile-demo-1-1.html' && filename !== 'mobile-activity.html') return;
        const scroll = phone.querySelector('.home11-scroll');
        if (!scroll) return;
        if (scroll.querySelector('.session-empty-network')) return;
        scroll.innerHTML =
            '<section class="session-empty-network" data-flow-copy><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="15" rx="2"/><path d="M3 10h18M16 15h2"/></svg><h1>' +
            esc(t('nav.emptyNetworkTitle')) +
            '</h1><p>' +
            esc(t('nav.emptyNetworkMessage')) +
            '</p><a class="session-empty-action" href="./mobile-settings-detail.html?view=accounts">' +
            esc(t('settings.accounts')) +
            '</a></section>';
    }
    function resolve() {
        if (redirecting || document.hidden) return;
        const session = S.session();
        if (scenario === 'startup-error') {
            rootMessage('error');
            return;
        }
        if (scenario === 'startup-loading' && !startupComplete) {
            if (!rootScreen) {
                rootMessage('loading');
                if (params.get('hold') !== '1')
                    setTimeout(() => {
                        startupComplete = true;
                        rootScreen?.remove();
                        rootScreen = null;
                        resolve();
                    }, 800);
            }
            return;
        }
        if (session.locked && F.quick()) {
            S.saveSession({ locked: false, fixtureLockComplete: true });
        } else if (session.locked) {
            if (page() !== 'lock') move('mobile-settings-detail.html', { view: 'lock' });
            return;
        }
        if (page() === 'lock') return;
        const pending = session.pendingAccountId || S.accounts().find((a) => a.backupStatus === 'pending')?.id;
        if (pending) {
            // A review interruption must not trap navigation or mark the fixture backed up.
            // Keep forced recovery for the explicit pending-backup example and full-input mode.
            if (F.quick() && scenario !== 'pending-backup') return;
            if (!isBackup())
                move('mobile-settings-detail.html', {
                    view: 'account-backup-pending',
                    account: pending,
                    from: session.returnTo === 'accounts' ? 'settings' : 'home',
                    context: session.onboardingFixture ? 'first' : 'add',
                });
            return;
        }
        if (!session.networkConfirmed) {
            if (!(page() === 'network' && params.get('context') === 'first'))
                move('mobile-settings-detail.html', { view: 'network', context: 'first' });
            return;
        }
        if (session.onboardingFixture || S.accounts().length === 0) {
            if (!isAccountFlow()) move('mobile-settings-detail.html', { view: 'add-account', context: 'first' });
            return;
        }
        if (!visible().length) {
            if (
                !S.get('empty-network-seen:' + S.network(), false) &&
                ['mobile-demo-1-1.html', 'mobile-activity.html'].includes(filename) &&
                params.get('tab') !== 'home' &&
                params.get('tab') !== 'activity'
            ) {
                S.set('empty-network-seen:' + S.network(), true);
                move('mobile-settings.html', { scenario: 'empty-network' });
                return;
            }
            renderEmpty();
        } else delete phone.dataset.emptyNetwork;
    }
    const schedule = () => {
        if (scheduled) return;
        scheduled = true;
        setTimeout(() => {
            scheduled = false;
            resolve();
        }, 0);
    };
    function beginFirstUse() {
        S.saveSession({
            locked: false,
            pendingAccountId: null,
            networkConfirmed: false,
            onboardingFixture: true,
            returnTo: 'home',
        });
    }
    function beginEmptyNetwork() {
        S.setNetwork('testnet');
        S.set('empty-network-seen:testnet', false);
    }
    window.FresnicaSession = Object.freeze({ resolve, beginFirstUse, beginEmptyNetwork });
    if (
        ['first-use', 'first-network'].includes(scenario) &&
        (params.get('start') === '1' || S.session().onboardingFixture === undefined)
    ) {
        beginFirstUse();
        params.delete('start');
        history.replaceState(null, '', '?' + params);
    }
    if (
        scenario === 'empty-network' &&
        (params.get('start') === '1' || (S.network() === 'mainnet' && !S.get('empty-network-scenario-started', false)))
    ) {
        beginEmptyNetwork();
        S.set('empty-network-scenario-started', true);
        params.delete('start');
        history.replaceState(null, '', '?' + params);
    }
    if (!F.quick() && scenario === 'locked' && S.session().fixtureLockComplete !== true && page() !== 'lock')
        S.saveSession({ locked: true, returnTo: filename === 'mobile-settings.html' ? 'settings' : 'home' });
    if (
        scenario === 'pending-backup' &&
        !S.session().pendingAccountId &&
        !isBackup() &&
        S.session().fixturePendingComplete !== true
    ) {
        const account = S.accounts().find((a) => a.recoveryKind === 'mnemonic');
        if (account) {
            S.saveAccounts(S.accounts().map((a) => (a.id === account.id ? { ...a, backupStatus: 'pending' } : a)));
            S.saveSession({ pendingAccountId: account.id, returnTo: 'home' });
        }
    }
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['accounts', 'network', 'session', 'active-account'].includes(event.detail?.type)) schedule();
    });
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        if (rootScreen) rootMessage(scenario === 'startup-error' ? 'error' : 'loading');
        if (!visible().length) {
            phone.querySelector('.session-empty-network')?.remove();
            renderEmpty();
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            hiddenAt = Date.now();
            phone.classList.add('session-background');
            phone.setAttribute('aria-hidden', 'true');
        } else {
            phone.classList.remove('session-background');
            phone.removeAttribute('aria-hidden');
            const timeout = Number(S.security().autoLock ?? 30) * 1000;
            if (!F.quick() && hiddenAt !== null && Date.now() - hiddenAt >= timeout && hasSoftware())
                S.saveSession({ locked: true, returnTo: filename + location.search });
            hiddenAt = null;
            resolve();
        }
    });
    schedule();
})();
