/* Persistent public-account access, scoped by origin + account + network. */
(() => {
    const params = new URLSearchParams(location.search);
    const view = params.get('view');
    if (!['connected', 'connected-dapps'].includes(view)) return;
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        C = window.FresnicaC;
    const host = document.querySelector('#settings-detail-content'),
        title = document.querySelector('#settings-detail-title');
    if (!F || !S || !C || !host || !title) return;
    const { t, tx, esc: e } = F;
    host.classList.add('flow-c', 'fc-connected-dapps');
    host.dataset.flowCopy = '';
    title.dataset.flowCopy = '';
    const back = document.querySelector('.secondary-back');
    if (back) {
        back.href = params.get('from') === 'dapps' ? './mobile-dapps.html' : './mobile-settings.html';
        back.setAttribute('aria-label', t('common.back'));
    }
    let revokeFailed = false,
        networkId = S.network();
    const reviewRecords =
        params.get('review') === 'connected'
            ? ['orbit', 'atlas', 'nova'].map((site) => ({
                  origin: `https://${site}.example`,
                  accountId: 'demo-1',
                  networkId,
              }))
            : params.get('review') === 'empty'
              ? []
              : null;
    const permissions = () => reviewRecords ?? S.permissions();
    let disconnectPrompt = null;
    function render() {
        title.textContent = t('dapps.connected.title');
        const scenario = F.scenario();
        let readFailed = ['connected-load-failed', 'permission-load-failed'].includes(scenario);
        let records = [];
        try {
            records = permissions().filter((x) => x.networkId === S.network());
        } catch {
            readFailed = true;
        }
        let body = C.note(t('dapps.connected.hint'));
        if (scenario === 'permissions-loading')
            body += `<div class="fc-empty" role="status" aria-busy="true"><span class="fc-spinner" aria-hidden="true"></span>${e(tx('Loading permissions…', '正在加载授权…', '正在載入授權…'))}</div>`;
        else if (readFailed) body += C.note(t('dapps.connected.loadFailed'), 'error');
        else if (!records.length) body += `<p class="fc-connected-empty">${e(t('dapps.connected.empty'))}</p>`;
        else
            body += `<div class="fc-connected-list">${records
                .map((record, index) => {
                    const hostname = record.origin.replace(/^https?:\/\//i, '').split('.')[0];
                    const initials = hostname.slice(0, 2).toUpperCase();
                    const duplicate = records.some((item) => item !== record && item.origin === record.origin);
                    const account = duplicate ? S.accounts().find((item) => item.id === record.accountId) : null;
                    const address = duplicate ? account?.address || record.accountId : '';
                    const short = address.length > 14 ? address.slice(0, 6) + '…' + address.slice(-4) : address;
                    const detail = duplicate ? `<p title="${e(address)}">${e(short)}</p>` : '';
                    return `<article class="fc-connected-record"><span class="fc-connected-icon" aria-hidden="true">${e(initials)}</span><div class="fc-connected-details"><strong class="fc-connected-origin">${e(record.origin)}</strong>${detail}</div><button type="button" class="fc-button quiet small" data-disconnect="${index}">${e(t('dapps.connected.disconnect'))}</button></article>`;
                })
                .join('')}</div>`;
        if (revokeFailed) body += C.note(t('dapps.connected.revokeFailed'), 'error');
        host.innerHTML = body;
    }
    host.addEventListener('click', (event) => {
        const target = event.target.closest('[data-disconnect]');
        if (!target) return;
        const records = permissions().filter((x) => x.networkId === S.network()),
            record = records[Number(target.dataset.disconnect)];
        if (!record) return;
        const matches = (item) =>
            item.origin === record.origin && item.accountId === record.accountId && item.networkId === record.networkId;
        const account = S.accounts().find((item) => item.id === record.accountId);
        const address = account?.address || record.accountId;
        const short = address.length > 14 ? address.slice(0, 6) + '…' + address.slice(-4) : address;
        disconnectPrompt?.close();
        disconnectPrompt = C.sheet({
            title: () => tx('Disconnect this dApp?', '断开连接？', '中斷連線？'),
            className: 'fc-disconnect-confirm-overlay',
            showClose: false,
            body: () =>
                `<div class="fc-card">${C.row(tx('Website', '网站', '網站'), record.origin)}${C.row(tx('Account', '账户', '帳戶'), short)}</div>` +
                C.note(
                    tx(
                        'This revokes account access for this website, including any open session.',
                        '这将撤销此网站的账户访问权限，包括正在打开的会话。',
                        '這將撤銷此網站的帳戶存取權限，包括正在開啟的工作階段。'
                    )
                ) +
                `<div class="fc-actions">${C.button('cancel', t('common.cancel'), 'quiet')}${C.button('confirm', t('dapps.connected.disconnect'), 'danger')}</div>`,
            onAction(action, sheet) {
                if (action === 'cancel') sheet.close();
                if (action !== 'confirm') return;
                const current = permissions().find(matches);
                sheet.close();
                if (S.network() !== record.networkId || !current) return;
                revokeFailed = false;
                if (['connected-revoke-failed', 'permission-revoke-failed'].includes(F.scenario())) revokeFailed = true;
                else if (reviewRecords) reviewRecords.splice(reviewRecords.indexOf(current), 1);
                else if (!S.savePermissions(S.permissions().filter((item) => !matches(item)))) revokeFailed = true;
                render();
            },
            onClose() {
                disconnectPrompt = null;
            },
        });
    });
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (S.network() !== networkId) {
            disconnectPrompt?.close();
            networkId = S.network();
            revokeFailed = false;
        }
        if (['network', 'accounts', 'permissions', 'context'].includes(event.detail?.type)) render();
    });
    render();
})();
