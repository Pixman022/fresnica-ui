/* Shared navigation and transient operation authorization for the document flow preview. */
(() => {
    const state = window.FresnicaPreviewState,
        i18n = window.FresnicaI18n,
        prefix = 'fresnica-flow-20261130:';
    const esc = (value) =>
        String(value ?? '').replace(
            /[&<>"']/g,
            (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]
        );
    const scenario = () => {
        const params = new URLSearchParams(location.search);
        return params.get('scenario') || params.get('preview') || state.get('scenario', '');
    };
    // This public browser demo always uses Quick review. Old links cannot opt into full input.
    const quick = () => true;
    const currentUrl = new URL(location.href);
    if (currentUrl.searchParams.has('quick')) {
        currentUrl.searchParams.delete('quick');
        history.replaceState(history.state, '', currentUrl.href);
    }
    const context = () => ({
        account: state.activeAccount(),
        accountId: state.activeAccount()?.id || null,
        networkId: state.network(),
        revision: state.session().revision || 0,
    });
    const contextKey = () => {
        const current = context();
        return `${current.accountId}|${current.networkId}|${current.revision}`;
    };
    const go = (file, params = {}) => {
        const target = new URL(file, location.href),
            base = new URL('./', location.href).pathname;
        if (target.origin !== location.origin || !target.pathname.startsWith(base))
            throw new Error('Navigation must stay within the current flow version.');
        for (const [key, value] of Object.entries(params)) {
            if (value === null || value === undefined || value === '') target.searchParams.delete(key);
            else target.searchParams.set(key, String(value));
        }
        const current = new URLSearchParams(location.search);
        for (const key of ['lang', 'theme', 'scenario'])
            if (current.has(key) && !target.searchParams.has(key))
                target.searchParams.set(
                    key,
                    key === 'lang'
                        ? i18n.chosenLocale()
                        : key === 'theme'
                          ? state.settings().themeMode
                          : current.get(key)
                );
        target.searchParams.delete('quick');
        location.assign(target.href);
    };
    let noticeTimer;
    const notify = (message) => {
        const phone = document.querySelector('.home11-phone,.wallet-phone');
        if (!phone) return;
        let node = phone.querySelector('.flow-toast');
        if (!node) {
            node = document.createElement('p');
            node.className = 'flow-toast';
            node.setAttribute('role', 'status');
            node.dataset.flowCopy = '';
            phone.append(node);
        }
        clearTimeout(noticeTimer);
        node.textContent = message;
        node.hidden = false;
        noticeTimer = setTimeout(() => {
            node.hidden = true;
        }, 3500);
    };
    const copy = async (value) => {
        try {
            await navigator.clipboard.writeText(String(value));
            return true;
        } catch {
            return false;
        }
    };
    const openExternal = (value) => {
        try {
            const url = new URL(String(value));
            if (url.protocol !== 'https:' || url.username || url.password || scenario() === 'external-open-failed')
                return false;
            const target = window.open('about:blank', '_blank');
            if (!target) return false;
            target.opener = null;
            target.location.replace(url.href);
            return true;
        } catch {
            return false;
        }
    };
    let activeAuthorization;
    const requestPassphrase = (options = {}) => {
        activeAuthorization?.close('cancelled');
        const phone = document.querySelector('.home11-phone,.wallet-phone');
        if (!phone) {
            options.onCancel?.('expired');
            return { close: () => {} };
        }
        const captured = options.contextKey || contextKey(),
            previousFocus = document.activeElement;
        const overlay = document.createElement('div');
        overlay.className = 'flow-overlay';
        overlay.dataset.flowCopy = '';
        if (options.reviewSurface) overlay.dataset.reviewSurface = options.reviewSurface;
        if (options.showPasswordToggle) overlay.classList.add('flow-auth-reveal');
        const inputLabel = options.inputLabel || i18n.t('session.passphrase');
        const description = options.compact
            ? ''
            : `<p class="flow-copy">${esc(options.description || i18n.t('signature.passphraseRequired'))}</p>`;
        const label = options.compact
            ? ''
            : `<label class="flow-label" for="flow-auth-passphrase">${esc(inputLabel)}</label>`;
        const cancel = options.compact
            ? ''
            : `<button class="flow-button" type="button" data-auth-close>${esc(options.cancelLabel || i18n.tx('Cancel', '取消'))}</button>`;
        const passwordToggle = options.showPasswordToggle
            ? `<button class="flow-icon-button flow-auth-toggle" type="button" aria-pressed="false" aria-label="${esc(i18n.tx('Show password', '显示密码', '顯示密碼'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.06 12.35a1 1 0 0 1 0-.7C4.1 7.55 7.85 5 12 5s7.9 2.55 9.94 6.65a1 1 0 0 1 0 .7C19.9 16.45 16.15 19 12 19s-7.9-2.55-9.94-6.65Z"/><circle cx="12" cy="12" r="3"/><path class="flow-auth-eye-slash" d="m3 3 18 18"/></svg></button>`
            : '';
        overlay.innerHTML = `<section class="flow-sheet" role="dialog" aria-modal="true" aria-labelledby="flow-auth-title"><span class="flow-sheet-handle" aria-hidden="true"></span><div class="flow-sheet-heading"><h2 id="flow-auth-title">${esc(options.title || i18n.t('passphrase.prompt.title'))}</h2>${options.showClose === false ? '' : `<button type="button" class="flow-icon-button" data-auth-close aria-label="${esc(i18n.tx('Close', '关闭'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`}</div>${description}<form data-auth-form>${label}${passwordToggle ? '<div class="flow-auth-input-wrap">' : ''}<input id="flow-auth-passphrase" class="flow-input" aria-label="${esc(inputLabel)}" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="512" placeholder="${esc(i18n.t('trustlines.authorization.appPassphrasePlaceholder'))}" aria-describedby="flow-auth-error" required />${passwordToggle}${passwordToggle ? '</div>' : ''}<p id="flow-auth-error" class="flow-error" role="alert"></p><div class="flow-form-actions"><button class="flow-button flow-button-primary" type="submit">${esc(options.confirmLabel || i18n.tx('Confirm', '确认'))}</button>${cancel}</div></form></section>`;
        phone.append(overlay);
        const input = overlay.querySelector('input'),
            error = overlay.querySelector('.flow-error'),
            form = overlay.querySelector('form');
        const controller = new AbortController();
        let closed = false,
            busy = false;
        const toggle = form.querySelector('.flow-auth-toggle');
        const reveal = (shown) => {
            input.type = shown ? 'text' : 'password';
            toggle?.setAttribute('aria-pressed', String(shown));
        };
        toggle?.addEventListener('click', () => {
            reveal(input.type === 'password');
            input.focus();
        });
        const submit = form.querySelector('button[type="submit"]');
        input.required = !quick();
        submit.disabled = !quick();
        input.addEventListener('input', () => {
            if (!busy) submit.disabled = !quick() && !input.value.trim();
        });
        const close = (reason = 'cancelled', confirmed = false) => {
            if (closed || (busy && reason === 'cancelled')) return;
            closed = true;
            input.value = '';
            controller.abort();
            overlay.remove();
            if (activeAuthorization?.close === close) activeAuthorization = null;
            if (previousFocus?.isConnected) previousFocus.focus();
            if (!confirmed) options.onCancel?.(reason);
        };
        const invalidate = () => {
            if (contextKey() !== captured || state.session().locked) {
                close('expired');
                notify(
                    i18n.tx(
                        'Account or network changed. Review the operation again.',
                        '账户或网络已变更，请重新审阅操作。'
                    )
                );
            }
        };
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (busy) return;
            if (contextKey() !== captured || scenario() === 'expired') {
                close('expired');
                return;
            }
            if (!quick() && !input.value.trim()) {
                error.textContent = i18n.t('dapps.sign.passphraseRequired');
                input.setAttribute('aria-invalid', 'true');
                input.focus();
                return;
            }
            if (['wrong-passphrase', 'auth-error'].includes(scenario())) {
                error.textContent = options.failureMessage || i18n.t('accounts.add.import.invalidPassphrase');
                reveal(false);
                input.value = '';
                submit.disabled = !quick();
                input.setAttribute('aria-invalid', 'true');
                input.focus();
                return;
            }
            busy = true;
            reveal(false);
            input.value = '';
            error.textContent = '';
            input.removeAttribute('aria-invalid');
            const confirm = form.querySelector('button[type="submit"]');
            const label = confirm.textContent;
            overlay.querySelectorAll('button,input').forEach((element) => {
                element.disabled = true;
            });
            confirm.textContent = options.busyLabel || i18n.tx('Authorizing…', '正在授权…');
            try {
                const result = await options.onConfirm?.();
                if (closed) return;
                if (result === false)
                    throw new Error(options.failureMessage || i18n.t('accounts.add.import.invalidPassphrase'));
                busy = false;
                close('confirmed', true);
            } catch (failure) {
                if (closed) return;
                busy = false;
                overlay.querySelectorAll('button,input').forEach((element) => {
                    element.disabled = false;
                });
                confirm.textContent = label;
                confirm.disabled = !quick() && !input.value.trim();
                error.textContent =
                    options.failureMessage || failure.message || i18n.t('accounts.add.import.invalidPassphrase');
                input.setAttribute('aria-invalid', 'true');
                input.focus();
            }
        });
        overlay
            .querySelectorAll('[data-auth-close]')
            .forEach((button) => button.addEventListener('click', () => close()));
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) close();
        });
        overlay.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                close();
                return;
            }
            if (event.key !== 'Tab') return;
            const nodes = [...overlay.querySelectorAll('button:not(:disabled),input')],
                first = nodes[0],
                last = nodes.at(-1);
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            }
            if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        });
        window.addEventListener(`${prefix}state`, invalidate, { signal: controller.signal });
        window.addEventListener('pagehide', () => close('expired'), { signal: controller.signal, once: true });
        activeAuthorization = { close };
        input.focus();
        return activeAuthorization;
    };
    document.querySelectorAll('.home11-phone,.wallet-phone').forEach((phone) => {
        phone.dataset.flowCopy = '';
    });
    const boot = () => {
        const theme = new URLSearchParams(location.search).get('theme');
        if (['light', 'dark', 'system'].includes(theme)) state.saveSettings({ themeMode: theme });
        document.addEventListener('click', (event) => {
            const anchor = event.target.closest('a[href]');
            if (
                !anchor ||
                anchor.closest('[data-review-controls]') ||
                event.defaultPrevented ||
                event.metaKey ||
                event.ctrlKey ||
                anchor.target === '_blank'
            )
                return;
            let url;
            try {
                url = new URL(anchor.href, location.href);
            } catch {
                return;
            }
            if (url.origin !== location.origin || !url.pathname.includes('/fresnica-flow-preview-20261130/')) return;
            const params = new URLSearchParams(location.search);
            for (const key of ['scenario', 'lang', 'theme'])
                if (params.has(key) && !url.searchParams.has(key))
                    url.searchParams.set(
                        key,
                        key === 'lang'
                            ? i18n.chosenLocale()
                            : key === 'theme'
                              ? state.settings().themeMode
                              : params.get(key)
                    );
            url.searchParams.delete('quick');
            anchor.href = url.href;
        });
    };
    const syncPreferencesInUrl = () => {
        const current = new URL(location.href);
        if (current.searchParams.has('lang')) current.searchParams.set('lang', i18n.chosenLocale());
        if (current.searchParams.has('theme')) current.searchParams.set('theme', state.settings().themeMode);
        history.replaceState(null, '', current.href);
    };
    window.addEventListener(`${prefix}language-change`, syncPreferencesInUrl);
    window.addEventListener(`${prefix}theme-change`, syncPreferencesInUrl);
    const paletteLuminance = (hex) =>
        [1, 3, 5].reduce((sum, start, index) => {
            const value = parseInt(hex.slice(start, start + 2), 16) / 255;
            const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            return sum + linear * [0.2126, 0.7152, 0.0722][index];
        }, 0);
    const paletteInk = '#101312';
    const paletteInkLuminance = paletteLuminance(paletteInk);
    const customThemeForeground = (hex) => {
        const background = paletteLuminance(hex);
        const lightContrast = 1.05 / (background + 0.05);
        const darkContrast = (background + 0.05) / (paletteInkLuminance + 0.05);
        if (background > 0.22 && darkContrast >= 4.5) return paletteInk;
        if (lightContrast >= 4.5) return '#ffffff';
        return darkContrast >= 4.5 ? paletteInk : '#000000';
    };
    window.FresnicaFlow = Object.freeze({
        customThemeForeground,
        t: i18n.t,
        tx: i18n.tx,
        locale: i18n.locale,
        esc,
        disclosure: (text, className = '') => `<p class="flow-disclosure-note ${esc(className)}">${esc(text)}</p>`,
        go,
        home: () => go('./mobile-demo-1-1.html'),
        scenario,
        quick,
        context,
        contextKey,
        requestPassphrase,
        authorize: requestPassphrase,
        notify,
        copy,
        openExternal,
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
})();
