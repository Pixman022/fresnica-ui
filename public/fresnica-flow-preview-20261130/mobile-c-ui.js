/* C-group presentation helpers. Business data belongs to FresnicaPreviewState. */
(() => {
    if (window.FresnicaC) return;
    const F = window.FresnicaFlow;
    if (!F) return;
    const e = F.esc;
    let sequence = 0;
    const icon = (name) => {
        const paths = {
            back: '<path d="m15 18-6-6 6-6"/>',
            next: '<path d="m9 6 6 6-6 6"/>',
            plus: '<path d="M12 5v14M5 12h14"/>',
            close: '<path d="m6 6 12 12M6 18 18 6"/>',
            check: '<path d="m5 12 4 4L19 6"/>',
            globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18"/>',
            more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
            reload: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
            search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
            shield: '<path d="m12 3 8 4v5c0 5-8 9-8 9s-8-4-8-9V7z"/><path d="m8 12 3 3 5-6"/>',
            arrow: '<path d="M6 18 18 6M6 6h12v12"/>',
            history: '<path d="M3 5v5h5M4 10a8 8 0 1 1 0 5M12 7v5l3 2"/>',
            copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
            clipboard:
                '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3"/>',
            info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v7M12 6v1"/>',
            bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
            link: '<path d="m9 15 6-6M7 14l-2 2a4 4 0 0 0 6 6l3-3M10 5l3-3a4 4 0 0 1 6 6l-2 2"/>',
            wallet: '<path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h15v-4M3 8h17v8h-5a4 4 0 0 1 0-8"/><path d="M15 12h.01"/>',
            share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 13.5 6.6 4M15.3 6.5l-6.6 4"/>',
            download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
            trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
            document: '<path d="M14 3H5v18h14V8zM14 3v5h5M8 12h8M8 16h8"/>',
        };
        return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.info}</svg>`;
    };
    const button = (action, label, variant = '', disabled = false) =>
        `<button type="button" class="fc-button ${variant}" data-c-action="${e(action)}"${disabled ? ' disabled' : ''}>${e(label)}</button>`;
    const row = (label, detail = '', action = '', trailing = '') =>
        `<${action ? 'button type="button"' : 'div'} class="fc-row"${action ? ` data-c-action="${e(action)}"` : ''}><span class="fc-row-copy"><strong>${e(label)}</strong>${detail ? `<small>${e(detail)}</small>` : ''}</span>${trailing || (action ? icon('next') : '')}</${action ? 'button' : 'div'}>`;
    const pair = (label, value, mono = false) =>
        `<div class="fc-pair"><span>${e(label)}</span><strong${mono ? ' class="fc-mono"' : ''}>${e(value ?? '—')}</strong></div>`;
    const note = (text, kind = '') =>
        `<p class="fc-note ${kind}"${kind === 'error' ? ' role="alert"' : ''}>${e(text)}</p>`;
    const statusCard = (title, detail) =>
        `<div class="fc-website-fallback-note" role="status"><strong>${e(title)}</strong><p>${e(detail)}</p></div>`;
    const browserFallback = (action, { opening = false } = {}) =>
        `<div class="fc-website-fallback">${statusCard(F.tx('In-app browser unavailable on Android', 'Android 内置浏览器暂不可用', 'Android 內建瀏覽器暫不可用'), F.tx('Wallet connection and signing aren’t available in your device browser.', '系统浏览器不支持钱包连接或签名。', '系統瀏覽器不支援錢包連接或簽名。'))}${button(action, F.t(opening ? 'dapps.website.opening' : 'dapps.website.confirm'), '', opening)}</div>`;
    const field = (id, label, value = '', type = 'text', placeholder = '') =>
        `<label class="fc-field" for="${e(id)}"><span>${e(label)}</span><input id="${e(id)}" type="${e(type)}" value="${e(value)}" placeholder="${e(placeholder)}" autocomplete="off" spellcheck="false"></label>`;
    // Mirrors externalDappUrl.ts: typed URLs may promote a bare public domain;
    // in-browser navigation allows fragments, while typed launch URLs do not.
    function publicWebsite(input, { promoteBareDomain = false, allowHash = true } = {}) {
        const raw = String(input || '').trim();
        if (
            !raw ||
            raw.length > 2048 ||
            /[\s\\\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(raw) ||
            Array.from(raw).some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)
        )
            return null;
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https:\/\//i.test(raw)) return null;
        const value = /^https:\/\//i.test(raw) ? raw : promoteBareDomain ? 'https://' + raw : null;
        if (!value) return null;
        try {
            const url = new URL(value),
                host = url.hostname.toLowerCase(),
                labels = host.split('.');
            if (
                url.protocol !== 'https:' ||
                !host.includes('.') ||
                host.endsWith('.') ||
                url.username ||
                url.password ||
                (!allowHash && url.hash) ||
                /^\d+(?:\.\d+){3}$/.test(host) ||
                host.startsWith('[') ||
                labels.some(
                    (label) => !/^[a-z0-9-]{1,63}$/.test(label) || label.startsWith('-') || label.endsWith('-')
                ) ||
                ['localhost', 'local', 'internal', 'invalid', 'test', 'onion'].includes(labels.at(-1)) ||
                labels.includes('localhost')
            )
                return null;
            return url;
        } catch {
            return null;
        }
    }
    function sheet({
        title,
        body,
        onAction,
        onClose,
        label,
        className = '',
        showClose = true,
        headerAction,
        reviewSurface,
    }) {
        const phone = document.querySelector('.home11-phone');
        if (!phone) return null;
        const previous = document.activeElement;
        const overlay = document.createElement('div');
        const id = `fc-sheet-${++sequence}`;
        if (reviewSurface !== undefined) overlay.dataset.reviewSurface = reviewSurface;
        overlay.className = `fc-overlay ${className}`;
        overlay.dataset.flowCopy = '';
        overlay.style.zIndex = String(40 + sequence);
        let isBusy = false,
            currentError = null;
        const set = (heading, content) => {
            heading = typeof heading === 'function' ? heading() : heading;
            content = typeof content === 'function' ? content() : content;
            overlay.innerHTML = `<section class="fc-sheet" role="dialog" aria-modal="true" aria-labelledby="${id}"><span class="fc-handle" aria-hidden="true"></span><header class="fc-sheet-head"><h2 id="${id}">${e(heading)}</h2>${headerAction?.() || ''}${showClose ? `<button type="button" class="fc-icon-button" data-c-close aria-label="${e(label || F.t('common.close'))}">${icon('close')}</button>` : ''}</header><div class="fc-sheet-content">${content}</div></section>`;
            if (isBusy)
                overlay.querySelectorAll('button,input,select').forEach((el) => {
                    el.disabled = true;
                });
        };
        let closed = false;
        const handle = {
            el: overlay,
            update(heading, content) {
                if (!closed) set(heading, content);
            },
            close(reason = 'cancelled') {
                if (closed) return;
                closed = true;
                window.removeEventListener('fresnica-flow-20261130:language-change', refreshLanguage);
                overlay.remove();
                if (previous?.isConnected) previous.focus();
                onClose?.(reason);
            },
            error(message) {
                currentError = message;
                let target = overlay.querySelector('.fc-dialog-error');
                if (!target) {
                    target = document.createElement('p');
                    target.className = 'fc-note error fc-dialog-error';
                    target.setAttribute('role', 'alert');
                    overlay.querySelector('.fc-sheet-content')?.append(target);
                }
                target.textContent = typeof message === 'function' ? message() : message;
            },
            busy(value) {
                isBusy = !!value;
                overlay.querySelectorAll('button,input,select').forEach((el) => {
                    el.disabled = isBusy;
                });
                overlay.setAttribute('aria-busy', String(isBusy));
            },
        };
        const refreshLanguage = () => {
            if (closed || (typeof title !== 'function' && typeof body !== 'function')) return;
            const inputs = [...overlay.querySelectorAll('input[id],textarea[id],select[id]')]
                .filter((x) => x.type !== 'file')
                .map((x) => ({ id: x.id, value: x.value }));
            set(title, body);
            if (currentError) handle.error(currentError);
            for (const item of inputs) {
                const input = overlay.querySelector('#' + item.id);
                if (input) input.value = item.value;
            }
        };
        window.addEventListener('fresnica-flow-20261130:language-change', refreshLanguage);
        set(title, body);
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay || event.target.closest('[data-c-close]')) handle.close();
            const action = event.target.closest('[data-c-action]');
            if (action && !action.disabled) onAction?.(action.dataset.cAction, handle, event);
        });
        overlay.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                handle.close();
            }
            if (event.key !== 'Tab') return;
            const controls = [
                ...overlay.querySelectorAll(
                    'button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href],summary'
                ),
            ].filter((x) => !x.hidden);
            const first = controls[0],
                last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last?.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first?.focus();
            }
        });
        phone.append(overlay);
        requestAnimationFrame(() => overlay.querySelector('input,button')?.focus());
        return handle;
    }
    window.FresnicaC = Object.freeze({
        icon,
        button,
        row,
        pair,
        note,
        field,
        sheet,
        publicWebsite,
        browserFallback,
        statusCard,
    });
})();
