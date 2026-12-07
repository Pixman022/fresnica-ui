/* Isolated, non-sensitive UI fixture state. No signer, secret or passphrase is stored. */
(() => {
    const prefix = 'fresnica-flow-20261130:';
    const memory = new Map();
    const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
    // Empty-state tabs start with clean personal lists on each visit. Review edits stay
    // in this document; neither switching tabs nor adding a sample clears saved lists.
    const review = new URLSearchParams(location.search).get('review');
    const emptyPersonal = review === 'empty-personal';
    const swapCheckExample = review === 'swap-check-example';
    const transientLists = new Set(['recent', 'recentFailure', 'my-dapps', 'tracked-assets']);
    const transient = (key) =>
        (emptyPersonal && transientLists.has(key)) ||
        (swapCheckExample && /^wallet:[^:]+:[^:]+:(activity|swap-history)$/.test(key));
    const get = (key, fallback = null) => {
        try {
            const raw = transient(key) ? null : localStorage.getItem(prefix + key);
            if (raw !== null) return JSON.parse(raw);
        } catch {
            /* Render fixtures even when storage is unavailable. */
        }
        return memory.has(key) ? clone(memory.get(key)) : clone(fallback);
    };
    const emit = (type) => window.dispatchEvent(new CustomEvent(`${prefix}state`, { detail: { type } }));
    const set = (key, value, type = key) => {
        if (/passphrase|private.?key|mnemonic.?input|secret.?key/i.test(key)) return false;
        try {
            if (!transient(key)) localStorage.setItem(prefix + key, JSON.stringify(value));
            memory.set(key, clone(value));
        } catch {
            return false;
        }
        emit(type);
        return true;
    };
    const fallback = [
        {
            id: 'demo-1',
            name: 'SuperWallet',
            address: 'GA52TUG4YSKW5BIEGSTHK7O2IHE25HUVZQDAUPRWBI55KMTWUT7BC6ZD',
            type: 'sample',
            identityKind: 'classic',
            networkId: 'mainnet',
            hidden: false,
            recoveryKind: 'mnemonic',
            backupStatus: 'confirmed',
            canSign: true,
            active: true,
            protected: true,
        },
        {
            id: 'demo-2',
            name: 'Wallet 2',
            address: 'GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
            type: 'sample',
            identityKind: 'classic',
            networkId: 'mainnet',
            hidden: false,
            recoveryKind: 'secret',
            backupStatus: 'confirmed',
            canSign: true,
            active: true,
            protected: true,
        },
    ];
    const fields = [
        'id',
        'name',
        'address',
        'type',
        'identityKind',
        'networkId',
        'hidden',
        'recoveryKind',
        'backupStatus',
        'canSign',
        'active',
        'protected',
        'hasProtectedSigner',
        'derivationIndex',
        'derivationPath',
        'sourceAccountId',
        'createdAt',
        'backupState',
        'isActive',
        'isWatchOnly',
        'signerType',
        'sourceId',
        'balance',
        'pendingTransactions',
    ];
    const normalizeAccount = (item, index) => {
        if (!item || typeof item !== 'object' || typeof item.address !== 'string') return null;
        const result = {};
        for (const field of fields) if (item[field] !== undefined) result[field] = clone(item[field]);
        result.id = String(item.id || `account-${index}`);
        result.name = String(item.name || '');
        result.address = item.address.slice(0, 128);
        result.networkId = item.networkId || 'mainnet';
        result.type = item.type || 'sample';
        result.identityKind = item.identityKind || 'classic';
        result.hidden = Boolean(item.hidden);
        result.canSign = item.canSign !== false && result.type !== 'watch-only' && result.identityKind !== 'watch-only';
        result.active = item.active !== false;
        return result;
    };
    const accountPartition = () => {
        const scenario = new URLSearchParams(location.search).get('scenario');
        if (scenario === 'new-wallet') return 'accounts-review-unfunded';
        if (scenario === 'funded-wallet') return 'accounts-review-funded';
        if (scenario === 'empty-network') return 'accounts-empty-network';
        if (['first-use', 'first-network'].includes(scenario)) return 'accounts-first-use';
        return 'accounts';
    };
    // Switching review tabs must not consume a pending backup or change the normal active account.
    const accountScopedKey = (key) => {
        const partition = accountPartition();
        return partition.startsWith('accounts-review-') ? partition + ':' + key : key;
    };
    const rawAccounts = () => {
        const key = accountPartition();
        const funded = key === 'accounts-review-funded';
        const defaults =
            funded || key === 'accounts-review-unfunded'
                ? [{ ...fallback[0], id: key, name: 'Wallet 1', active: funded, ...(funded ? {} : { balance: '0' }) }]
                : key === 'accounts'
                  ? fallback
                  : key === 'accounts-empty-network'
                    ? [
                          {
                              id: 'other-network-contract',
                              name: 'Contract account',
                              address: 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD2KM',
                              identityKind: 'contract',
                              networkId: 'mainnet',
                              type: 'watch-only',
                              canSign: false,
                              active: true,
                          },
                      ]
                    : [];
        const values = get(key, defaults);
        return Array.isArray(values) ? values.map(normalizeAccount).filter(Boolean).slice(0, 50) : clone(defaults);
    };
    // Native Classic identity is shared; only balance/history belong to the selected network.
    const accounts = () =>
        rawAccounts().map((item) => (item.identityKind === 'classic' ? { ...item, networkId: network() } : item));
    const network = () => get('network', 'mainnet');
    const session = () => ({
        locked: false,
        networkConfirmed: true,
        pendingAccountId: null,
        returnTo: null,
        revision: 0,
        ...get(accountScopedKey('session'), {}),
    });
    const bumpContext = () => {
        const value = session();
        return set(accountScopedKey('session'), { ...value, revision: value.revision + 1 }, 'context');
    };
    const activeAccount = () => {
        const list = accounts().filter((item) => !item.hidden && item.networkId === network());
        return list.find((item) => item.id === get(accountScopedKey('active-account'), null)) || list[0] || null;
    };
    const saveAccounts = (items) => {
        if (!Array.isArray(items)) return false;
        const previous = rawAccounts();
        const clean = items
            .map(normalizeAccount)
            .filter(Boolean)
            .map((item) =>
                item.identityKind === 'classic'
                    ? { ...item, networkId: previous.find((old) => old.id === item.id)?.networkId || item.networkId }
                    : item
            );
        if (clean.length !== items.length || (clean.length && !clean.some((item) => !item.hidden))) return false;
        if (!set(accountPartition(), clean, 'accounts')) return false;
        const visible = accounts().filter((item) => !item.hidden && item.networkId === network());
        if (!visible.some((item) => item.id === get(accountScopedKey('active-account'), null))) {
            set(accountScopedKey('active-account'), visible[0]?.id || null, 'active-account');
        }
        bumpContext();
        return true;
    };
    const setActiveAccount = (id) => {
        const item = accounts().find((entry) => entry.id === String(id) && !entry.hidden);
        if (!item || item.networkId !== network()) return false;
        const ok = set(accountScopedKey('active-account'), item.id, 'active-account');
        if (ok) bumpContext();
        return ok;
    };
    const setNetwork = (id) => {
        if (!['mainnet', 'testnet'].includes(id)) return false;
        const ok = set('network', id, 'network');
        if (ok) bumpContext();
        return ok;
    };
    const settings = () => {
        const saved = get('settings', {});
        const developer = saved.developerMode ?? saved.developer ?? false;
        const avatar = saved.accountAvatars ?? saved.avatar ?? false;
        const fex = saved.activityFexShortcut ?? saved.fex;
        return {
            themeMode: 'system',
            currency: 'USD',
            haptics: true,
            systemSeparators: true,
            reserveDisplay: true,
            tokenImages: true,
            dappLogos: true,
            notifications: false,
            ...saved,
            language: window.FresnicaI18n?.chosenLocale() || saved.language || 'en',
            developer,
            developerMode: developer,
            avatar,
            accountAvatars: avatar,
            fex,
            activityFexShortcut: fex,
        };
    };
    const saveSettings = (patch) => {
        const normalized = { ...patch };
        for (const [canonical, alias] of [
            ['developerMode', 'developer'],
            ['accountAvatars', 'avatar'],
            ['activityFexShortcut', 'fex'],
        ]) {
            if (Object.hasOwn(patch, canonical)) normalized[alias] = patch[canonical];
            else if (Object.hasOwn(patch, alias)) normalized[canonical] = patch[alias];
        }
        const ok = set('settings', { ...settings(), ...normalized }, 'settings');
        if (ok && patch.language !== undefined) window.FresnicaI18n?.setLocale(patch.language);
        if (ok && (patch.themeMode !== undefined || patch.palette !== undefined))
            window.dispatchEvent(new Event(`${prefix}theme-change`));
        return ok;
    };
    const security = () => ({
        autoLock: 30,
        biometric: true,
        screenshotProtection: true,
        biometricAvailable: true,
        biometricEnrolled: true,
        ...get('security', {}),
    });
    const saveSecurity = (patch) => set('security', { ...security(), ...patch }, 'security');
    const saveSession = (patch) => {
        const current = session(),
            value = { ...current, ...patch };
        if (patch.locked !== undefined && patch.locked !== current.locked) value.revision = current.revision + 1;
        return set(accountScopedKey('session'), value, 'session');
    };
    const contacts = () =>
        get('contacts', [
            {
                id: 'contact-alex',
                name: 'Alex',
                address: 'GDY2YNQQNR4SJ7WTSA53MCJ2UTYRYIE2M545LQJD6X25QAO6KWT4QU3C',
                memoType: 'none',
                memo: '',
            },
            {
                id: 'contact-exchange',
                name: 'Exchange',
                address: 'GAJTQXMCU7GPCFR3MCC2VT7UDE7GHCFN2L3RYQLGROYNL6Q7IRUY53IV',
                memoType: 'id',
                memo: '20261130',
            },
        ]);
    const saveContacts = (items) => Array.isArray(items) && set('contacts', items, 'contacts');
    const connections = () => get('connections', []);
    const saveConnection = (entry) => {
        try {
            const origin = new URL(entry.origin || entry.url).origin;
            if (!origin.startsWith('https://')) return false;
            const item = {
                ...entry,
                origin,
                name: String(entry.name || origin),
                accountId: entry.accountId || activeAccount()?.id,
                networkId: entry.networkId || network(),
            };
            return set(
                'connections',
                [
                    item,
                    ...connections().filter(
                        (x) =>
                            !(x.origin === origin && x.accountId === item.accountId && x.networkId === item.networkId)
                    ),
                ],
                'connections'
            );
        } catch {
            return false;
        }
    };
    const disconnect = (origin, accountId, networkId) => {
        const removed = (x) =>
            x.origin === origin &&
            (!accountId || x.accountId === accountId) &&
            (!networkId || x.networkId === networkId);
        const ok = set(
            'connections',
            connections().filter((x) => !removed(x)),
            'connections'
        );
        if (ok)
            set(
                'permissions',
                get('permissions', []).filter((x) => !removed(x)),
                'permissions'
            );
        return ok;
    };
    const listPair = (key) => [() => get(key, []), (items) => Array.isArray(items) && set(key, items, key)];
    const [recent, saveRecent] = listPair('recent');
    const [permissions, savePermissions] = listPair('permissions');
    const [trackedAssets, saveTrackedAssets] = listPair('tracked-assets');
    window.addEventListener('storage', (event) => {
        if (event.key?.startsWith(prefix)) emit(event.key.slice(prefix.length));
    });
    window.FresnicaPreviewState = Object.freeze({
        prefix,
        get,
        set,
        accounts,
        saveAccounts,
        activeAccount,
        setActiveAccount,
        network,
        setNetwork,
        settings,
        saveSettings,
        security,
        saveSecurity,
        session,
        saveSession,
        contacts,
        saveContacts,
        connections,
        saveConnection,
        disconnect,
        recent,
        saveRecent,
        permissions,
        savePermissions,
        trackedAssets,
        saveTrackedAssets,
    });
})();
