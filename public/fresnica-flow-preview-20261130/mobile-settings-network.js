/* Deterministic network-management fixtures. This file never contacts an endpoint. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        C = window.FresnicaC;
    if (!F || !S || !C) return;
    const { t, tx, esc: e } = F;
    const builtins = { mainnet: 'https://horizon.stellar.org', testnet: 'https://horizon-testnet.stellar.org' };
    const nativeId = (id) => `stellar-${id}`;
    const name = (id) => t(`networkManage.name.${nativeId(id)}`);
    const scenario = () => F.scenario();
    let busy = false,
        epoch = 0,
        activeSheet = null;
    let phase =
        ['checking', 'cooldown', 'wrong-network', 'paused', 'closed'].find((x) => scenario() === `network-${x}`) ||
        'healthy';
    const subscribers = new Set();
    const notify = () => subscribers.forEach((fn) => fn());
    const developer = () => !!S.settings().developerMode;
    const managed = () => scenario() !== 'network-readonly';
    const nodes = (id) => [builtins[id], ...(S.get('networkNodes', {})[id] || [])];
    const selected = (id) =>
        id === 'testnet' && !developer() ? builtins[id] : S.get('selectedNodes', {})[id] || builtins[id];
    const networkList = (sheet) => [
        'mainnet',
        ...(developer() || (!sheet && S.get('retainedTestnet', false)) ? ['testnet'] : []),
    ];
    const health = () =>
        `<div class="fc-network-health"><span class="fc-health-dot ${phase}" aria-hidden="true"></span><strong>${e(t(`networkHealth.phase.${phase}`))}</strong></div>${phase === 'cooldown' ? C.note(t('networkHealth.failure.unavailable')) : ''}${C.note(t('networkHealth.readScope'))}${['cooldown', 'wrong-network'].includes(phase) ? C.note(t('networkHealth.retryPolicy')) + C.button('retry-health', t('networkHealth.retry'), 'quiet small') : ''}`;
    const errorFor = (action) => {
        const map = {
            'node-wrong-network': 'wrong-network',
            'node-unavailable': 'node-unavailable',
            'network-busy': 'network-session-busy',
            'pending-backup': 'pending-backup',
            'pending-submission': 'pending-submission',
            'network-context-changed': 'authorization-context-changed',
            'network-save-failed': 'failed',
        };
        if (
            scenario() === 'pending-submission' &&
            (action === 'add' || action === 'test' || action === `select:${S.network()}`)
        )
            return null;
        if (scenario() === 'pending-backup' && ['add', 'test'].includes(action)) return null;
        return map[scenario()] || null;
    };
    const normalize = (input) => {
        try {
            const url = new URL(input.trim());
            if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || !url.hostname)
                return null;
            return url.href.replace(/\/$/, '');
        } catch {
            return null;
        }
    };
    function run(action, work, complete, prompt) {
        if (busy) return;
        busy = true;
        const owner = ++epoch,
            capturedContext = F.contextKey();
        prompt?.busy(true);
        notify();
        setTimeout(() => {
            if (owner !== epoch) return;
            busy = false;
            const failure = capturedContext !== F.contextKey() ? 'authorization-context-changed' : errorFor(action);
            if (failure) {
                prompt?.busy(false);
                prompt?.error(() => t(`networkManage.error.${failure}`));
                notify();
                return;
            }
            try {
                if (work() === false) throw new Error('save');
            } catch {
                prompt?.busy(false);
                prompt?.error(() => t('networkManage.error.failed'));
                notify();
                return;
            }
            notify();
            complete?.();
        }, 360);
    }
    function cancelPending() {
        epoch += 1;
        busy = false;
        notify();
    }
    function persistNode(id, endpoint) {
        const all = S.get('networkNodes', {});
        return S.set('networkNodes', { ...all, [id]: [...(all[id] || []), endpoint] });
    }
    function chooseNode(id, endpoint) {
        if (!S.set('selectedNodes', { ...S.get('selectedNodes', {}), [id]: endpoint })) return false;
        phase = 'healthy';
        if (S.network() === id) {
            S.saveSession({ revision: (S.session().revision || 0) + 1 });
            return true;
        }
        return S.setNetwork(id);
    }
    function selectPrompt(id, endpoint, source, onChanged) {
        if (id === 'testnet' && !developer() && endpoint !== builtins[id]) {
            F.notify(t('networkManage.error.developer-mode-required'));
            return;
        }
        const switching = S.network() !== id;
        const title = () =>
            t(switching ? 'networkSwitch.switchTitle' : 'networkSwitch.useNodeTitle', { network: name(id) });
        let prompt;
        prompt = C.sheet({
            title,
            body: () =>
                C.note(endpoint) +
                C.note(t(switching ? 'networkSwitch.switchDetail' : 'networkSwitch.useNodeDetail')) +
                `<div class="fc-actions">${C.button('cancel', t('networkManage.cancel'), 'quiet')}${C.button('confirm', t(switching ? 'networkSwitch.switchAction' : 'networkManage.select'))}</div>`,
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action === 'confirm')
                    run(
                        `select:${id}`,
                        () => chooseNode(id, endpoint),
                        () => {
                            prompt.close('complete');
                            onChanged?.({ networkId: id, endpoint });
                            if (source === 'sheet') activeSheet?.close('changed');
                        },
                        prompt
                    );
            },
            onClose: () => {
                if (busy) cancelPending();
            },
        });
    }
    function removePrompt(id, endpoint) {
        let prompt;
        prompt = C.sheet({
            title: () => t('networkManage.remove'),
            body: () =>
                C.note(t('networkManage.prompt.remove')) +
                C.note(endpoint) +
                `<div class="fc-actions">${C.button('cancel', t('networkManage.cancel'), 'quiet')}${C.button('confirm', t('networkManage.confirm'), 'danger')}</div>`,
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action !== 'confirm') return;
                if (endpoint === builtins[id]) {
                    prompt.error(() => t('networkManage.error.built-in-node'));
                    return;
                }
                run(
                    'remove',
                    () => {
                        if (selected(id) === endpoint && chooseNode(id, builtins[id]) === false) return false;
                        const all = S.get('networkNodes', {});
                        return S.set('networkNodes', { ...all, [id]: (all[id] || []).filter((x) => x !== endpoint) });
                    },
                    () => prompt.close('complete'),
                    prompt
                );
            },
            onClose: () => {
                if (busy) cancelPending();
            },
        });
    }
    function addedPrompt(id, endpoint, onChanged) {
        let prompt;
        prompt = C.sheet({
            title: () => t('networkSwitch.added'),
            body: () =>
                C.note(name(id)) +
                C.note(endpoint) +
                `<div class="fc-actions">${C.button('cancel', t('networkSwitch.notNow'), 'quiet')}${C.button('use', t('networkSwitch.useNow'))}</div>`,
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action === 'use')
                    run(
                        `select:${id}`,
                        () => chooseNode(id, endpoint),
                        () => {
                            prompt.close('complete');
                            onChanged?.({ networkId: id, endpoint });
                            activeSheet?.close('changed');
                        },
                        prompt
                    );
            },
            onClose: () => {
                if (busy) cancelPending();
            },
        });
    }
    function addPrompt(id, source, onChanged) {
        let prompt;
        prompt = C.sheet({
            title: () => t(source === 'sheet' ? 'networkSwitch.addEndpoint' : 'networkManage.add'),
            body: () =>
                C.note(t('networkManage.prompt.add')) +
                C.field('fc-node-url', t('networkManage.endpoint'), '', 'url', 'https://') +
                `<div class="fc-actions">${C.button('cancel', t('networkManage.cancel'), 'quiet')}${C.button('add', t('networkManage.add'))}</div>`,
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action !== 'add') return;
                const endpoint = normalize(prompt.el.querySelector('#fc-node-url').value);
                const code = !endpoint
                    ? 'invalid-endpoint'
                    : id === 'testnet' && !developer()
                      ? 'developer-mode-required'
                      : nodes(id).includes(endpoint)
                        ? 'duplicate-node'
                        : nodes(id).length >= 21
                          ? 'node-limit'
                          : null;
                if (code) {
                    prompt.error(() => t(`networkManage.error.${code}`));
                    return;
                }
                run(
                    'add',
                    () => persistNode(id, endpoint),
                    () => {
                        prompt.close('complete');
                        if (source === 'sheet') addedPrompt(id, endpoint, onChanged);
                    },
                    prompt
                );
            },
            onClose: () => {
                if (busy) cancelPending();
            },
        });
    }
    function nodeRows(id) {
        const tests = S.get('nodeTests', {});
        return nodes(id)
            .filter((endpoint) => id === 'mainnet' || developer() || endpoint === builtins[id])
            .map((endpoint) => {
                const isSelected = selected(id) === endpoint,
                    isBuiltin = endpoint === builtins[id],
                    test = tests[`${id}|${endpoint}`];
                return `<article class="fc-network-node"><div class="fc-network-node-heading"><span class="fc-mono">${e(endpoint)}</span>${isSelected ? `<span class="fc-tag">${e(t('networkManage.defaultNode'))}</span>` : ''}</div><p class="fc-network-test">${e(test ? t(`networkManage.test.${test}`) : t('networkSwitch.notTested'))}</p><div class="fc-node-actions"><button type="button" data-network-action="test" data-network="${id}" data-endpoint="${e(endpoint)}"${busy ? ' disabled' : ''}>${e(t('networkManage.test'))}</button><button type="button" data-network-action="select" data-network="${id}" data-endpoint="${e(endpoint)}"${busy ? ' disabled' : ''}>${e(t('networkManage.select'))}</button>${!isBuiltin ? `<button type="button" data-network-action="remove" data-network="${id}" data-endpoint="${e(endpoint)}"${busy ? ' disabled' : ''}>${e(t('networkManage.remove'))}</button>` : ''}</div></article>`;
            })
            .join('');
    }
    function pageNodeRows(id) {
        const tests = S.get('nodeTests', {});
        return nodes(id)
            .filter((endpoint) => id === 'mainnet' || developer() || endpoint === builtins[id])
            .map((endpoint) => {
                const isSelected = selected(id) === endpoint;
                const current = S.network() === id && isSelected;
                const isBuiltin = endpoint === builtins[id];
                const test = tests[`${id}|${endpoint}`];
                const attrs = `data-network="${id}" data-endpoint="${e(endpoint)}"`;
                const iconButton = (action, label, icon, extra = '') =>
                    `<button type="button" class="fc-node-icon" data-network-action="${action}" ${attrs} aria-label="${e(t(label))}: ${e(endpoint)}" ${extra}${busy ? ' disabled' : ''}>${icon}</button>`;
                const status = [
                    isSelected ? t('networkManage.defaultNode') : '',
                    current ? t('networkHealth.currentNode') : '',
                ]
                    .filter(Boolean)
                    .join(' · ');
                return `<article class="fc-network-page-node${current ? ' is-current' : ''}"><div class="fc-network-page-row"><button type="button" class="fc-node-identity" data-network-action="select" ${attrs}${busy || current ? ' disabled' : ''}><span class="fc-mono">${e(endpoint)}</span>${status ? `<small>${e(status)}</small>` : ''}</button><div class="fc-node-controls">${iconButton('test', 'networkManage.test', C.icon('reload'))}${isBuiltin ? '' : iconButton('remove', 'networkManage.remove', C.icon('trash'))}${iconButton('select', 'networkManage.select', '<span class="fc-node-radio"></span>', `role="radio" aria-checked="${isSelected}"`)}</div></div>${current ? health() : ''}${test ? `<p class="fc-network-test">${e(t(`networkManage.test.${test}`))}</p>` : ''}</article>`;
            })
            .join('');
    }
    function pageSections() {
        return networkList(false)
            .map((id) => {
                const allowed = id === 'mainnet' || developer();
                const current = S.network() === id;
                const add = allowed
                    ? `<button type="button" class="fc-node-icon" data-network-action="add" data-network="${id}" aria-label="${e(t('networkManage.add'))}"${busy ? ' disabled' : ''}>${C.icon('plus')}</button>`
                    : '';
                return `<section class="fc-card fc-network-group fc-network-page-group"><header class="fc-network-page-header"><span class="fc-network-dot ${id}" aria-hidden="true"></span><strong>${e(name(id))}</strong>${current ? `<small>${e(t('networkManage.currentNetwork'))}</small>` : ''}${add}</header>${pageNodeRows(id)}${allowed ? '' : C.note(t('networkManage.retainedTestnet'))}</section>`;
            })
            .join('');
    }
    function sections(source, expanded) {
        return networkList(source === 'sheet')
            .map((id) => {
                const open = source !== 'sheet' || expanded === id,
                    allowed = id === 'mainnet' || developer();
                return `<section class="fc-card fc-network-group"><button type="button" class="fc-row" data-network-action="expand" data-network="${id}" aria-expanded="${open}"><span class="fc-row-copy"><strong>${e(name(id))}</strong><small>${e(S.network() === id ? t('settings.activeNetwork') : id === 'testnet' ? t('networkSwitch.testNetworks') : t('networkManage.currentNetwork'))}</small></span>${C.icon(open ? 'check' : 'next')}</button>${open ? `<div class="fc-network-content">${nodeRows(id)}${allowed ? `<button type="button" class="fc-button quiet small" data-network-action="add" data-network="${id}"${busy ? ' disabled' : ''}>${e(t(source === 'sheet' ? 'networkSwitch.addEndpoint' : 'networkManage.add'))}</button>` : C.note(t('networkManage.retainedTestnet'))}</div>` : ''}</section>`;
            })
            .join('');
    }
    function handleAction(event, source, rerender, onChanged, setExpanded) {
        const target = event.target.closest('[data-network-action]');
        if (!target || target.disabled || busy) return;
        const { network: id, endpoint, networkAction: action } = target.dataset;
        if (action === 'expand') {
            setExpanded?.(id);
            rerender();
        }
        if (action === 'add') addPrompt(id, source, onChanged);
        if (action === 'select' && (source !== 'page' || S.network() !== id || selected(id) !== endpoint))
            selectPrompt(id, endpoint, source, onChanged);
        if (action === 'remove') removePrompt(id, endpoint);
        if (action === 'test') {
            busy = true;
            notify();
            const owner = ++epoch;
            setTimeout(() => {
                if (owner !== epoch) return;
                busy = false;
                const result =
                    scenario() === 'node-wrong-network'
                        ? 'wrong-network'
                        : scenario() === 'node-unavailable'
                          ? 'unavailable'
                          : 'reachable';
                S.set('nodeTests', { ...S.get('nodeTests', {}), [`${id}|${endpoint}`]: result });
                notify();
            }, 300);
        }
    }
    function retryHealth() {
        phase = 'checking';
        notify();
        setTimeout(() => {
            phase = 'healthy';
            notify();
        }, 450);
    }
    function open(options = {}) {
        if (activeSheet) activeSheet.close();
        let expanded = S.network();
        const body = () =>
            `<div class="flow-c-network">${C.note(t('networkManage.partitionNotice'))}${health()}${managed() ? sections('sheet', expanded) : C.note(t('settings.controlsUnavailable'))}</div>`;
        const render = () => activeSheet?.update(t('networkSwitch.title'), body());
        activeSheet = C.sheet({
            title: () => t('networkSwitch.title'),
            body: body,
            onAction(action) {
                if (action === 'retry-health') retryHealth();
            },
            onClose(reason) {
                subscribers.delete(render);
                activeSheet = null;
                if (busy) cancelPending();
                options.onClose?.(reason);
            },
        });
        activeSheet.el.addEventListener('click', (event) =>
            handleAction(event, 'sheet', render, options.onChanged, (id) => (expanded = id))
        );
        subscribers.add(render);
        return activeSheet;
    }
    function setDeveloperMode(enabled, onChanged) {
        if (!managed()) return;
        let prompt;
        prompt = C.sheet({
            title: () => t(enabled ? 'networkManage.enable' : 'networkManage.disable'),
            body: () =>
                C.note(t(enabled ? 'networkManage.prompt.enable' : 'networkManage.prompt.disable')) +
                `<div class="fc-actions">${C.button('cancel', t('networkManage.cancel'), 'quiet')}${C.button('confirm', t('networkManage.confirm'))}</div>`,
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action !== 'confirm') return;
                const account = S.activeAccount();
                if (
                    enabled &&
                    (!account ||
                        account.canSign === false ||
                        account.type === 'watch-only' ||
                        account.protected === false ||
                        account.hasProtectedSigner === false)
                ) {
                    prompt.error(() => t('networkManage.error.protected-signer-required'));
                    return;
                }
                const apply = () =>
                    run(
                        'developer',
                        () => {
                            if (!enabled && chooseNode('mainnet', builtins.mainnet) === false) return false;
                            return S.saveSettings({ developerMode: enabled });
                        },
                        () => {
                            prompt.close('complete');
                            onChanged?.();
                        },
                        prompt
                    );
                if (enabled)
                    F.requestPassphrase({
                        title: t('networkManage.enable'),
                        description: t('networkManage.prompt.enable'),
                        contextKey: F.contextKey(),
                        onConfirm: apply,
                        onCancel: (reason) => {
                            if (reason === 'expired')
                                prompt.error(() => t('networkManage.error.authorization-context-changed'));
                        },
                    });
                else apply();
            },
            onClose: () => {
                if (busy) cancelPending();
            },
        });
    }
    function renderPage(host, options = {}) {
        if (!host) return;
        host.classList.add('flow-c', 'fc-network-page');
        host.dataset.flowCopy = '';
        const first = options.first || new URLSearchParams(location.search).get('context') === 'first';
        const render = () => {
            const current = S.network();
            const pageTitle = host.closest('.home11-phone')?.querySelector('.secondary-title');
            if (pageTitle) pageTitle.textContent = t('settings.network');
            const initial = tx(
                'Choose a network before continuing. Mainnet custom nodes are available here. Developer Mode enables Testnet and custom Testnet nodes.',
                '请选择网络后继续。这里可以添加主网自定义节点；开发者模式用于启用测试网及测试网自定义节点。',
                '請選擇網路後繼續。這裡可新增主網自訂節點；開發者模式用於啟用測試網及測試網自訂節點。'
            );
            const intro = C.note(first ? initial : t('networkManage.partitionNotice'));
            const firstMode =
                first && managed()
                    ? C.note(t(developer() ? 'networkManage.developerOn' : 'networkManage.developerOff')) +
                      C.button(
                          'toggle-first-developer',
                          t(developer() ? 'networkManage.disable' : 'networkManage.enable'),
                          'quiet',
                          busy
                      )
                    : '';
            const readOnly =
                `<h2 class="fc-section">${e(t('networkManage.currentNetwork'))}</h2><div class="fc-card">${C.pair(t('settings.network'), name(current))}${C.pair(t('settings.networkId'), nativeId(current))}${C.pair(t('networkHealth.currentNode'), selected(current), true)}</div>` +
                health() +
                C.note(t('settings.controlsUnavailable'));
            const next = first ? C.button('continue', t(`networkManage.continue.${nativeId(current)}`), '', busy) : '';
            host.innerHTML = intro + firstMode + (managed() ? pageSections() : readOnly) + next;
        };
        host.addEventListener('click', (event) => {
            handleAction(event, 'page', render, options.onChanged);
            const action = event.target.closest('[data-c-action]')?.dataset.cAction;
            if (action === 'retry-health') retryHealth();
            if (action === 'toggle-first-developer') setDeveloperMode(!developer(), render);
            if (action === 'continue') {
                if (phase !== 'healthy') {
                    F.notify(t('networkManage.error.node-unavailable'));
                    return;
                }
                S.saveSession({ networkConfirmed: true });
                if (options.onContinue) options.onContinue();
                else F.home();
            }
        });
        subscribers.add(render);
        render();
        return () => subscribers.delete(render);
    }
    window.FresnicaNetworkSheet = Object.freeze({ open, renderPage, setDeveloperMode, name, selected, health });
    window.addEventListener('fresnica-flow-20261130:language-change', notify);
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['settings', 'network', 'networkNodes', 'selectedNodes', 'nodeTests'].includes(event.detail?.type))
            notify();
    });
    window.addEventListener('pagehide', () => {
        cancelPending();
        activeSheet?.close('expired');
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelPending();
            activeSheet?.close('expired');
        }
    });
    const page = document.querySelector('[data-secondary-screen="network-nodes"]');
    if (page) {
        page.querySelector('.secondary-title').textContent = t('settings.network');
        page.querySelector('.secondary-title').dataset.flowCopy = '';
        page.querySelector('.secondary-footer')?.remove();
        page.querySelector('.secondary-review-overlay')?.remove();
        renderPage(page.querySelector('.home11-scroll'));
    }
})();
