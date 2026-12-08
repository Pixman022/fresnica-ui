/* Address book and recipient components share only public, local fixture metadata. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState;
    if (!F || !S) return;
    const { t, tx, esc } = F;
    const query = new URLSearchParams(location.search),
        page = query.get('view');
    const scenario = () => F.scenario();
    const fail = (...values) => values.includes(scenario());
    const phone = document.querySelector('.home11-phone');
    if (!phone) return;
    const dialogs = new Set();
    let picker = null,
        scanner = null,
        pageEditor = null;
    const paths = {
        close: '<path d="m6 6 12 12M6 18 18 6"/>',
        search: '<circle cx="10.8" cy="10.8" r="7"/><path d="m16 16 5 5"/>',
        scan: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m13-5v3a2 2 0 0 1-2 2h-3M8 12h8"/>',
        scanFrame: '<path d="M3 7V3h4m10 0h4v4m0 10v4h-4m-10 0H3v-4"/>',
        torch: '<path d="M18 6H6m1-4h10a1 1 0 0 1 1 1v5l-4 4v8a2 2 0 0 1-4 0v-8L6 8V3a1 1 0 0 1 1-1Z"/><path d="M12 12v2"/>',
        chevron: '<path d="m9 18 6-6-6-6"/>',
        chevronDown: '<path d="m6 9 6 6 6-6"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 13.5 6.6 4M15.3 6.5l-6.6 4"/>',
        trash: '<path d="M3 6h18M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6m3 0V3h8v3M10 10v7m4-7v7"/>',
    };
    const svg = (name) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';
    const list = () =>
        S.contacts().map((item) => ({ ...item, memoType: item.memoType || 'none', memo: item.memo || '' }));
    const note = (text) => '<p class="contacts-flow-note">' + esc(text) + '</p>';
    const errorBox = (text) => (text ? '<p class="contacts-flow-error" role="alert">' + esc(text) + '</p>' : '');
    const button = (label, action, muted = false, disabled = false) =>
        '<button type="button" class="contacts-flow-button' +
        (muted ? ' is-muted' : '') +
        '" data-contact-command="' +
        action +
        '"' +
        (disabled ? ' disabled' : '') +
        '>' +
        esc(label) +
        '</button>';
    const avatar = (name) =>
        '<span class="contacts-avatar" aria-hidden="true">' + esc((name || 'G').slice(0, 1).toUpperCase()) + '</span>';
    const addressValid = (address) => {
        if (window.FresnicaAccountUI) return window.FresnicaAccountUI.validAddress(address, true);
        if (!/^G[A-Z2-7]{55}$/.test(address)) return false;
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        let buffer = 0,
            bits = 0;
        const bytes = [];
        for (const char of address) {
            buffer = (buffer << 5) | alphabet.indexOf(char);
            bits += 5;
            if (bits >= 8) {
                bits -= 8;
                bytes.push((buffer >> bits) & 255);
            }
        }
        let checksum = 0;
        for (const byte of bytes.slice(0, -2)) {
            checksum ^= byte << 8;
            for (let i = 0; i < 8; i += 1) checksum = ((checksum << 1) ^ (checksum & 0x8000 ? 0x1021 : 0)) & 65535;
        }
        return bytes[0] === 48 && bytes[33] === (checksum & 255) && bytes[34] === checksum >> 8;
    };
    const memoValid = (type, text) => {
        if (type === 'none') return true;
        if (type === 'text') return text.length > 0 && new TextEncoder().encode(text).length <= 28;
        if (type === 'id') {
            try {
                return /^\d+$/.test(text) && BigInt(text) <= 18446744073709551615n;
            } catch {
                return false;
            }
        }
        return ['hash', 'return'].includes(type) && /^[0-9a-fA-F]{64}$/.test(text);
    };
    function sheet(title, options = {}) {
        phone.classList.add('contacts-flow-phone');
        const host = document.createElement('div');
        host.className = 'contacts-shared-overlay';
        host.dataset.flowCopy = '';
        const id = 'contact-dialog-' + Math.random().toString(36).slice(2);
        host.innerHTML =
            '<div class="contacts-shared-backdrop" data-contact-dismiss></div><section class="contacts-shared-sheet" role="dialog" aria-modal="true" aria-labelledby="' +
            id +
            '"><div class="contacts-shared-heading"><h2 id="' +
            id +
            '">' +
            esc(title) +
            '</h2><button type="button" data-contact-dismiss aria-label="' +
            esc(t('common.close')) +
            '">' +
            svg('close') +
            '</button></div><div class="contacts-shared-body"></div></section>';
        const body = host.querySelector('.contacts-shared-body'),
            opener = options.opener || document.activeElement;
        let active = true,
            closeGuard = () => true;
        const api = {
            body,
            host,
            title: host.querySelector('h2'),
            get active() {
                return active;
            },
            setGuard(fn) {
                closeGuard = fn;
            },
            close(reason = 'cancelled') {
                if (!active || (reason === 'cancelled' && !closeGuard())) return;
                active = false;
                host.remove();
                dialogs.delete(api);
                if (opener?.isConnected) opener.focus();
                options.onClose?.(reason);
            },
        };
        host.addEventListener('click', (event) => {
            if (event.target.closest('[data-contact-dismiss]')) api.close();
        });
        host.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                api.close();
            }
            if (event.key === 'Tab') {
                const nodes = [
                    ...host.querySelectorAll(
                        'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]'
                    ),
                ];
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
        dialogs.add(api);
        host.querySelector('button')?.focus();
        return api;
    }
    function openPicker(options = {}) {
        picker?.close('expired');
        let search = '',
            pickerError = '',
            activeTab = 'contacts';
        const modal = sheet(t('contacts.choose'), { opener: options.opener, onClose: options.onClose });
        if (options.reviewSurface !== undefined) modal.host.dataset.reviewSurface = options.reviewSurface;
        picker = modal;
        const own = () =>
            S.accounts()
                .filter((a) => !a.hidden && a.networkId === S.network() && /^G/.test(a.address))
                .map((a) => ({
                    id: a.id,
                    name: a.name || a.address,
                    address: a.address,
                    memoType: 'none',
                    memo: '',
                    kind: 'account',
                }));
        const failed = fail('storage-error', 'contact-error');
        const people = () => (failed ? [] : list()).map((person) => ({ ...person, kind: 'contact' }));
        const item = (person) => {
            const inlineId = options.reviewSurface === 'W26' && person.memoType === 'id' && person.memo;
            const memo = person.memo
                ? `<small>${esc(t('send.memo.type.' + person.memoType))}: ${esc(person.memo)}</small>`
                : '';
            const name = inlineId
                ? `<span class="contacts-recipient-name"><b title="${esc(person.name)}">${esc(person.name)}</b> ${memo}</span>`
                : `<b>${esc(person.name)}</b>`;
            return `<button type="button" class="contacts-recipient-row" data-recipient="${esc(person.kind + ':' + person.id)}">${avatar(person.name)}<span>${name}<small title="${esc(person.address)}">${esc(options.formatAddress ? options.formatAddress(person.address) : person.address)}</small>${inlineId ? '' : memo}</span></button>`;
        };
        const tabs = options.tabs
            ? `<div class="contacts-recipient-tabs" role="tablist" aria-label="${esc(t('contacts.choose'))}"><button type="button" id="recipient-tab-contacts" role="tab" aria-selected="true" aria-controls="recipient-tab-panel" data-recipient-tab="contacts">${esc(t('settings.addressBook'))}</button><button type="button" id="recipient-tab-accounts" role="tab" aria-selected="false" aria-controls="recipient-tab-panel" tabindex="-1" data-recipient-tab="accounts">${esc(t('settings.accounts'))}</button></div>`
            : '';
        modal.body.innerHTML =
            tabs +
            '<div class="contacts-search">' +
            svg('search') +
            '<input type="search" data-recipient-search autocomplete="off" aria-label="' +
            esc(t('contacts.search')) +
            '" placeholder="' +
            esc(t('contacts.search')) +
            '"></div>' +
            (options.tabs
                ? '<div id="recipient-tab-panel" role="tabpanel" aria-labelledby="recipient-tab-contacts" data-recipient-results></div>'
                : '<div data-recipient-results></div>') +
            (options.tabs ? '' : button(t('common.cancel'), 'cancel', true));
        function results() {
            const matches = (rows) =>
                rows.filter((person) =>
                    [person.name, person.address, person.memo, person.memoType].some((value) =>
                        value.toLowerCase().includes(search.toLowerCase())
                    )
                );
            const contacts = matches(people()),
                accounts = matches(own());
            const panel = modal.body.querySelector('[data-recipient-results]');
            if (options.tabs) {
                const showingContacts = activeTab === 'contacts';
                const rows = showingContacts ? contacts : accounts;
                const error = showingContacts ? pickerError || (failed ? t('contacts.error.storage') : '') : '';
                panel.setAttribute('aria-labelledby', 'recipient-tab-' + activeTab);
                panel.innerHTML =
                    errorBox(error) +
                    (rows.length
                        ? '<div class="contacts-recipient-list">' + rows.map(item).join('') + '</div>'
                        : error
                          ? ''
                          : note(t('contacts.noMatches')));
                return;
            }
            panel.innerHTML =
                errorBox(pickerError || (failed ? t('contacts.error.storage') : '')) +
                '<h3 class="contacts-section-heading">' +
                esc(t('settings.addressBook')) +
                '</h3><div class="contacts-recipient-list">' +
                contacts.map(item).join('') +
                '</div><h3 class="contacts-section-heading">' +
                esc(t('settings.accounts')) +
                '</h3><div class="contacts-recipient-list">' +
                accounts.map(item).join('') +
                '</div>' +
                (!failed && !contacts.length && !accounts.length ? note(t('contacts.noMatches')) : '');
        }
        function selectTab(tab) {
            if (activeTab === tab) return;
            activeTab = tab;
            pickerError = '';
            modal.body.querySelectorAll('[data-recipient-tab]').forEach((control) => {
                const selected = control.dataset.recipientTab === tab;
                control.setAttribute('aria-selected', String(selected));
                control.tabIndex = selected ? 0 : -1;
            });
            results();
        }
        modal.body.addEventListener('keydown', (event) => {
            const tab = event.target.closest('[data-recipient-tab]');
            if (!tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next =
                event.key === 'Home'
                    ? 'contacts'
                    : event.key === 'End'
                      ? 'accounts'
                      : activeTab === 'contacts'
                        ? 'accounts'
                        : 'contacts';
            selectTab(next);
            modal.body.querySelector('[data-recipient-tab="' + next + '"]')?.focus();
        });
        modal.body.addEventListener('input', (event) => {
            if (event.target.matches('[data-recipient-search]')) {
                search = event.target.value;
                results();
            }
        });
        modal.body.addEventListener('click', (event) => {
            if (event.target.closest('[data-contact-command="cancel"]')) {
                modal.close();
                return;
            }
            const tab = event.target.closest('[data-recipient-tab]');
            if (tab && modal.active) {
                selectTab(tab.dataset.recipientTab);
                return;
            }
            const picked = event.target.closest('[data-recipient]');
            if (!picked || !modal.active) return;
            if (fail('contact-missing') && picked.dataset.recipient.startsWith('contact:')) {
                pickerError = t('contacts.error.missing');
                results();
                return;
            }
            const chosen = [...people(), ...own()].find((row) => row.kind + ':' + row.id === picked.dataset.recipient);
            if (!chosen) return;
            modal.close('selected');
            options.onPick?.(chosen);
        });
        results();
        modal.body.querySelector('input')?.focus();
        return { close: () => modal.close('expired') };
    }
    function openScanner(options = {}) {
        scanner?.close('expired');
        let status = 'checking',
            torch = false,
            active = true,
            timer = null,
            session = 0,
            error = '';
        const modal = sheet(t('contacts.scan.open'), {
            opener: options.opener,
            onClose: (reason) => {
                active = false;
                session += 1;
                clearTimeout(timer);
                options.onClose?.(reason);
            },
        });
        scanner = modal;
        modal.host.classList.add('contacts-send-scanner');
        if (options.purpose !== 'send') {
            modal.host.classList.add('contacts-contact-scanner');
            modal.host.dataset.reviewSurface = 'W49';
        }
        function render() {
            if (!active) return;
            const torchLabel = t(torch ? 'request.ingress.scan.torchOff' : 'request.ingress.scan.torchOn');
            modal.body.innerHTML =
                status === 'granted'
                    ? '<div class="contacts-scanner-frame" role="img" aria-label="' +
                      esc(t('contacts.scan.open')) +
                      '">' +
                      svg('scanFrame') +
                      '</div>' +
                      `<button type="button" class="contacts-send-torch" data-contact-command="torch" aria-pressed="${torch}" aria-label="${esc(torchLabel)}">${svg('torch')}</button>`
                    : '<div class="contacts-scan-status" role="status">' +
                      esc(error || t(status === 'checking' ? 'contacts.scan.checking' : 'contacts.scan.permission')) +
                      '</div>' +
                      (status !== 'checking'
                          ? button(t('activity.retry'), 'retry', true) +
                            (status === 'blocked' ? button(t('contacts.scan.settings'), 'settings', true) : '')
                          : '');
        }
        function check(retry = false) {
            const current = ++session;
            status = 'checking';
            error = '';
            render();
            clearTimeout(timer);
            if (fail('camera-checking') && !retry) return;
            timer = setTimeout(() => {
                if (!active || current !== session) return;
                if (!retry && fail('camera-denied')) status = 'denied';
                else if (!retry && fail('camera-blocked')) status = 'blocked';
                else if (!retry && fail('camera-error')) {
                    status = 'error';
                    error = t('contacts.scan.cameraError');
                } else {
                    status = 'granted';
                }
                render();
                if (status === 'granted' && !fail('camera-granted'))
                    timer = setTimeout(() => {
                        if (!active || current !== session) return;
                        if (!retry && fail('scan-invalid')) {
                            status = 'error';
                            error = t('contacts.scan.invalid');
                            render();
                            return;
                        }
                        const fixture = list().find((row) => row.memoType !== 'none') ||
                            list()[0] || {
                                address: 'GA52TUG4YSKW5BIEGSTHK7O2IHE25HUVZQDAUPRWBI55KMTWUT7BC6ZD',
                                memoType: 'none',
                                memo: '',
                            };
                        modal.close('scanned');
                        options.onScan?.({ ...fixture, kind: 'scan' });
                    }, 1100);
            }, 220);
        }
        modal.body.addEventListener('click', (event) => {
            const action = event.target.closest('[data-contact-command]')?.dataset.contactCommand;
            if (action === 'torch') {
                torch = !torch;
                render();
            } else if (action === 'retry' || action === 'settings') check(true);
        });
        check();
        return { close: () => modal.close('expired') };
    }
    const memoTypes = ['none', 'text', 'id', 'hash', 'return'];
    let memoSelectSequence = 0;
    function memoDropdown({
        id,
        label: labelText,
        value,
        disabled: isDisabled,
        fieldClass,
        optionLabel = (type) => t('send.memo.type.' + type),
    }) {
        const memoMenuId = `contacts-memo-options-${++memoSelectSequence}`;
        const labelId = memoMenuId + '-label';
        const valueId = memoMenuId + '-value';
        const label = esc(labelText);
        const text = (type) => esc(optionLabel(type));
        const disabled = isDisabled ? ' disabled' : '';
        return `<div class="${esc(fieldClass)}" data-contact-memo-select><label id="${labelId}" for="${esc(id)}">${label}</label><div class="contacts-memo-select"><button id="${esc(id)}" type="button" class="contacts-memo-trigger" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${memoMenuId}" aria-labelledby="${labelId} ${valueId}" value="${esc(value)}" data-memo-type="${esc(value)}"${disabled}><span id="${valueId}">${text(value)}</span>${svg('chevronDown')}</button><div id="${memoMenuId}" class="contacts-memo-options" role="listbox" aria-labelledby="${labelId}" hidden>${memoTypes
            .map(
                (type) =>
                    `<div id="${memoMenuId}-${type}" role="option" aria-selected="${value === type}" data-contact-memo-option="${type}">${text(type)}</div>`
            )
            .join('')}</div></div></div>`;
    }
    function bindMemoDropdown(trigger, onChange) {
        if (!trigger) return () => {};
        const wrapper = trigger.parentElement;
        let closeMemoMenu = () => {};
        let highlightMemo = () => {};
        let activeMemo = 0;
        function openMemoMenu() {
            const wrapper = trigger.parentElement;
            const menu = wrapper.querySelector('[role="listbox"]');
            const choices = [...menu.querySelectorAll('[role="option"]')];
            const reposition = () => {
                const rect = trigger.getBoundingClientRect();
                const scrollport = trigger.closest(
                    '.contacts-shared-body, .settings-detail-scroll, .wallet-page-scroll'
                );
                const bounds = scrollport?.getBoundingClientRect();
                const top = Math.max(8, bounds?.top || 0);
                const bottom = Math.min(window.innerHeight - 8, bounds?.bottom || window.innerHeight);
                const below = bottom - rect.bottom - 6;
                const above = rect.top - top - 6;
                const opensUp = below < menu.scrollHeight && above > below;
                wrapper.toggleAttribute('data-open-up', opensUp);
                menu.style.maxHeight = Math.max(44, Math.min(240, opensUp ? above : below)) + 'px';
            };
            const outside = (event) => {
                if (!wrapper.contains(event.target)) closeMemoMenu();
            };
            trigger.setAttribute('aria-expanded', 'true');
            menu.hidden = false;
            reposition();
            highlightMemo = (index) => {
                activeMemo = (index + choices.length) % choices.length;
                choices.forEach((choice, i) => choice.toggleAttribute('data-current', i === activeMemo));
                trigger.setAttribute('aria-activedescendant', choices[activeMemo].id);
                const menuRect = menu.getBoundingClientRect();
                const optionRect = choices[activeMemo].getBoundingClientRect();
                if (optionRect.top < menuRect.top) menu.scrollTop -= menuRect.top - optionRect.top;
                if (optionRect.bottom > menuRect.bottom) menu.scrollTop += optionRect.bottom - menuRect.bottom;
            };
            closeMemoMenu = () => {
                document.removeEventListener('pointerdown', outside);
                window.removeEventListener('resize', reposition);
                trigger.setAttribute('aria-expanded', 'false');
                trigger.removeAttribute('aria-activedescendant');
                menu.hidden = true;
                closeMemoMenu = () => {};
                highlightMemo = () => {};
            };
            document.addEventListener('pointerdown', outside);
            window.addEventListener('resize', reposition);
            highlightMemo(Math.max(0, memoTypes.indexOf(trigger.value)));
        }
        function chooseMemo(type) {
            if (!memoTypes.includes(type) || trigger.disabled) return;
            closeMemoMenu();
            onChange(type);
        }
        trigger.addEventListener('keydown', (event) => {
            if (trigger.disabled) return;
            const expanded = trigger.getAttribute('aria-expanded') === 'true';
            if (event.key === 'Tab') {
                closeMemoMenu();
                return;
            }
            if (event.key === 'Escape' && expanded) {
                event.preventDefault();
                event.stopPropagation();
                closeMemoMenu();
                return;
            }
            if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                event.preventDefault();
                if (!expanded) openMemoMenu();
                if (event.key === 'Home') highlightMemo(0);
                else if (event.key === 'End') highlightMemo(memoTypes.length - 1);
                else if (expanded) highlightMemo(activeMemo + (event.key === 'ArrowDown' ? 1 : -1));
            } else if (expanded && ['Enter', ' '].includes(event.key)) {
                event.preventDefault();
                chooseMemo(memoTypes[activeMemo]);
            }
        });
        wrapper.addEventListener('click', (event) => {
            const option = event.target.closest('[data-contact-memo-option]');
            if (option) chooseMemo(option.dataset.contactMemoOption);
            else if (trigger.contains(event.target) && !trigger.disabled) {
                if (trigger.getAttribute('aria-expanded') === 'true') closeMemoMenu();
                else openMemoMenu();
            }
        });
        return () => closeMemoMenu();
    }
    function createEditor(container, options = {}) {
        const initial = options.contactId ? list().find((person) => person.id === options.contactId) : null;
        const draft = {
            name: initial?.name || options.name || '',
            address: initial?.address || options.address || '',
            memoType: initial?.memoType || options.memoType || 'none',
            memo: initial?.memo || options.memo || '',
        };
        let error = options.contactId && !initial ? t('contacts.error.missing') : '',
            deleting = false,
            busy = false,
            sharing = false,
            active = true,
            scan = null,
            deleteDialog = null,
            owner = 0,
            closeMemoMenu = () => {};
        const close = (reason = 'cancelled') => {
            if (!active || (busy && reason === 'cancelled')) return;
            active = false;
            owner += 1;
            closeMemoMenu();
            scan?.close();
            deleteDialog?.close('expired');
            options.onClose?.(reason);
        };
        const api = {
            close,
            share: () => {
                if (!initial || busy || deleting || scan) return;
                sharing = !sharing;
                error = '';
                render();
            },
            get busy() {
                return busy;
            },
        };
        const normalize = () => ({
            ...draft,
            name: draft.name.trim(),
            address: draft.address.trim().toUpperCase(),
            memo:
                draft.memoType === 'none'
                    ? ''
                    : draft.memoType === 'id' && /^\d+$/.test(draft.memo)
                      ? BigInt(draft.memo).toString()
                      : ['hash', 'return'].includes(draft.memoType)
                        ? draft.memo.toLowerCase()
                        : draft.memo,
        });
        const field = (name, title, extra = '') =>
            '<div class="contacts-field"><label for="contact-' +
            name +
            '">' +
            esc(title) +
            '</label><input id="contact-' +
            name +
            '" data-contact-field="' +
            name +
            '" type="text" autocomplete="off" spellcheck="false" value="' +
            esc(draft[name]) +
            '"' +
            extra +
            (busy || deleting ? ' disabled' : '') +
            '></div>';
        const addressField = () => {
            const disabled = busy || deleting || !!scan ? ' disabled' : '';
            const scanLabel = esc(t('contacts.scan.open'));
            const label = esc(t('contacts.address'));
            return `<div class="contacts-field"><label for="contact-address">${label}</label><div class="contacts-address-entry"><textarea id="contact-address" data-contact-field="address" rows="2" autocomplete="off" spellcheck="false"${busy || deleting ? ' disabled' : ''}>${esc(draft.address)}</textarea><button type="button" data-contact-command="scan" aria-label="${scanLabel}" title="${scanLabel}"${disabled}>${svg('scan')}</button></div></div>`;
        };
        function memoSelect() {
            return memoDropdown({
                id: 'contact-memo-type',
                label: t('contacts.memo'),
                value: draft.memoType,
                disabled: busy || deleting || scan,
                fieldClass: 'contacts-field',
            });
        }
        function chooseMemo(type) {
            if (!active || busy || deleting || scan) return;
            if (draft.memoType !== type) {
                draft.memoType = type;
                draft.memo = '';
                error = '';
                render();
            }
            container.querySelector('#contact-memo-type')?.focus();
        }
        function renderDelete() {
            if (!deleteDialog?.active) return;
            const name = initial?.name || draft.name;
            const prompt = tx(`Delete ${name}?`, `确定删除 ${name}？`, `確定刪除 ${name}？`);
            deleteDialog.body.innerHTML =
                `<div class="contacts-delete-message">${note(prompt)}</div>` +
                errorBox(error) +
                '<div class="contacts-delete-actions">' +
                button(t('common.cancel'), 'keep', true, busy) +
                button(t('contacts.delete'), 'delete', false, busy) +
                '</div>';
        }
        function render() {
            if (!active) return;
            closeMemoMenu();
            if (options.shareControl) options.shareControl.disabled = busy || deleting || !!scan;
            const uri = initial
                ? 'web+stellar:pay?destination=' +
                  encodeURIComponent(initial.address) +
                  (initial.memoType !== 'none'
                      ? '&memo_type=' +
                        encodeURIComponent(initial.memoType) +
                        '&memo=' +
                        encodeURIComponent(initial.memo)
                      : '')
                : '';
            container.innerHTML =
                (initial ? '<div class="contacts-editor-avatar">' + avatar(initial.name) + '</div>' : '') +
                '<div class="contacts-field-group">' +
                field('name', t('contacts.name'), ' maxlength="30"') +
                addressField() +
                memoSelect() +
                (draft.memoType !== 'none'
                    ? field(
                          'memo',
                          t('send.memo.input.' + draft.memoType),
                          ' placeholder="' +
                              esc(t('send.memo.placeholder.' + draft.memoType)) +
                              '"' +
                              (draft.memoType === 'id' ? ' inputmode="numeric"' : '')
                      ) + note(t('send.memo.hint.' + draft.memoType))
                    : '') +
                '</div>' +
                errorBox(deleting ? '' : error) +
                '<div class="contacts-editor-actions">' +
                button(t('contacts.save'), 'save', false, busy || deleting || !!scan) +
                (options.contactId
                    ? (options.shareControl
                          ? ''
                          : button(t('contacts.share'), 'share', true, busy || deleting || !!scan)) +
                      button(t('contacts.delete'), 'ask-delete', true, busy || deleting || !!scan)
                    : '') +
                '</div>' +
                (sharing
                    ? '<div class="contacts-inline-share"><h3>' +
                      esc(t('contacts.share')) +
                      '</h3><textarea readonly rows="4" aria-label="' +
                      esc(t('contacts.share')) +
                      '">' +
                      esc(uri) +
                      '</textarea>' +
                      button(tx('Copy link', '复制链接'), 'copy-share', true) +
                      button(t('common.close'), 'close-share', true) +
                      '</div>'
                    : '');
            if (sharing && container.classList.contains('contacts-page-editor')) {
                container.append(container.querySelector('.contacts-editor-actions'));
            }
            renderDelete();
            closeMemoMenu = bindMemoDropdown(container.querySelector('#contact-memo-type'), chooseMemo);
        }
        async function save(remove = false) {
            if (!active || busy || scan) return;
            const record = normalize();
            if (F.quick() && !remove) {
                const name = record.name || 'Contact ' + (list().length + 1);
                record.name = Array.from(name).slice(0, 30).join('');
                if (!addressValid(record.address)) {
                    let index = list().length + 40;
                    do {
                        record.address = window.FresnicaAccountUI.publicAddress(index++);
                    } while (list().some((row) => row.address === record.address));
                }
                if (!memoValid(record.memoType, record.memo)) {
                    record.memoType = 'none';
                    record.memo = '';
                }
            }
            error = '';
            if (!remove) {
                if (!record.name || Array.from(record.name).length > 30) error = t('contacts.error.name');
                else if (!addressValid(record.address)) error = t('contacts.error.address');
                else if (!memoValid(record.memoType, record.memo)) error = t('contacts.error.memo');
                else if (
                    list().some(
                        (row) =>
                            row.id !== options.contactId &&
                            row.address === record.address &&
                            row.memoType === record.memoType &&
                            row.memo === record.memo
                    )
                )
                    error = t('contacts.error.duplicate');
            }
            if (options.contactId && !list().some((row) => row.id === options.contactId))
                error = t('contacts.error.missing');
            if (error) {
                render();
                return;
            }
            busy = true;
            const request = ++owner;
            render();
            await new Promise((resolve) => setTimeout(resolve, 200));
            if (!active || request !== owner) return;
            busy = false;
            if (fail('contact-error', 'storage-error', 'save-error', ...(remove ? ['delete-error'] : []))) {
                error = t('contacts.error.storage');
                render();
                return;
            }
            const saved = { ...record, id: options.contactId || 'contact-' + Date.now().toString(36) };
            const items = remove
                ? list().filter((row) => row.id !== options.contactId)
                : options.contactId
                  ? list().map((row) => (row.id === options.contactId ? saved : row))
                  : [...list(), saved];
            if (!S.saveContacts(items)) {
                error = t('contacts.error.storage');
                render();
                return;
            }
            if (!remove) options.onSave?.(saved);
            else options.onDelete?.(options.contactId);
            close(remove ? 'deleted' : 'saved');
        }
        container.addEventListener('input', (event) => {
            if (!active || busy || deleting) return;
            const key = event.target.dataset.contactField;
            if (key && key !== 'memoType') draft[key] = event.target.value;
        });
        container.addEventListener('click', async (event) => {
            const node = event.target.closest('[data-contact-command]');
            if (!node || node.disabled || !active) return;
            const action = node.dataset.contactCommand;
            if (action === 'save') save();
            else if (action === 'delete') save(true);
            else if (action === 'cancel') close();
            else if (action === 'ask-delete') {
                if (deleting || busy) return;
                deleting = true;
                sharing = false;
                error = '';
                deleteDialog = sheet(t('contacts.delete'), {
                    onClose: () => {
                        deleteDialog = null;
                        deleting = false;
                        if (active) render();
                    },
                });
                deleteDialog.host.classList.add('contacts-delete-overlay');
                deleteDialog.host.dataset.reviewSurface = 'W48';
                deleteDialog.host.querySelector('.contacts-shared-heading > button').remove();
                deleteDialog.title.insertAdjacentHTML(
                    'beforebegin',
                    '<span class="contacts-delete-icon" aria-hidden="true">' + svg('trash') + '</span>'
                );
                deleteDialog.setGuard(() => !busy);
                deleteDialog.body.addEventListener('click', (event) => {
                    const control = event.target.closest('[data-contact-command]');
                    if (!control || control.disabled) return;
                    if (control.dataset.contactCommand === 'keep') {
                        error = '';
                        deleteDialog.close();
                        container.querySelector('[data-contact-command="ask-delete"]')?.focus();
                    } else if (control.dataset.contactCommand === 'delete') save(true);
                });
                render();
                deleteDialog.body.querySelector('[data-contact-command="keep"]')?.focus();
            } else if (action === 'share') api.share();
            else if (action === 'close-share') {
                sharing = false;
                render();
            } else if (action === 'copy-share') {
                const uri = container.querySelector('.contacts-inline-share textarea')?.value;
                const ok = uri && (await F.copy(uri));
                if (!ok) {
                    error = t('contacts.error.storage');
                    render();
                } else F.notify(tx('Link copied.', '链接已复制。'));
            } else if (action === 'scan') {
                scan = openScanner({
                    opener: node,
                    onScan: (result) => {
                        if (!active) return;
                        draft.address = result.address;
                        draft.memoType = result.memoType || 'none';
                        draft.memo = result.memo || '';
                        error = '';
                        render();
                    },
                    onClose: () => {
                        scan = null;
                        if (active) render();
                    },
                });
                render();
            }
        });
        render();
        container.querySelector('input')?.focus();
        return api;
    }
    function openEditor(options = {}) {
        let editor;
        const modal = sheet(t(options.contactId ? 'contacts.edit' : 'contacts.add'), {
            opener: options.opener,
            onClose: (reason) => {
                editor?.close(reason);
            },
        });
        modal.host.dataset.reviewSurface = 'W47';
        editor = createEditor(modal.body, {
            ...options,
            onClose: (reason) => {
                modal.close(reason);
                options.onClose?.(reason);
            },
        });
        modal.setGuard(() => !editor.busy);
        return { close: () => modal.close('expired') };
    }
    window.FresnicaContacts = Object.freeze({
        list,
        openPicker,
        openScanner,
        openEditor,
        memoDropdown,
        bindMemoDropdown,
    });
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['network', 'active-account', 'session', 'context'].includes(event.detail?.type)) {
            [...dialogs].forEach((modal) => modal.close('expired'));
            if (pageEditor && ['network', 'session'].includes(event.detail?.type)) pageEditor.close('expired');
        }
    });
    window.addEventListener('blur', () => {
        [...dialogs].forEach((modal) => modal.close('expired'));
        pageEditor?.close('expired');
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            [...dialogs].forEach((modal) => modal.close('expired'));
            pageEditor?.close('expired');
        }
    });

    if (!['contacts', 'contact-details'].includes(page) || !phone.classList.contains('settings-detail-phone')) return;
    window.FresnicaContactsFlowActive = true;
    phone.classList.add('contacts-flow-phone');
    phone.dataset.flowCopy = '';
    const content = phone.querySelector('#settings-detail-content'),
        heading = phone.querySelector('#settings-detail-title'),
        back = phone.querySelector('.secondary-back'),
        headerEnd = phone.querySelector('.secondary-header-end');
    let searching = '',
        storageErrorDismissed = false;
    function showList() {
        pageEditor = null;
        content.dataset.reviewStage = 'W46';
        heading.textContent = t('settings.addressBook');
        document.title = 'Fresnica — ' + heading.textContent;
        back.href = './mobile-settings.html';
        back.hidden = false;
        back.setAttribute('aria-label', t('common.back'));
        headerEnd.removeAttribute('aria-hidden');
        headerEnd.innerHTML = `<button type="button" class="contacts-header-add" data-contact-command="add" aria-label="${esc(t('contacts.add'))}" title="${esc(t('contacts.add'))}">${svg('plus')}</button>`;
        content.innerHTML =
            '<div class="contacts-search" role="search">' +
            svg('search') +
            '<input type="search" data-contact-search autocomplete="off" aria-label="' +
            esc(t('contacts.search')) +
            '" placeholder="' +
            esc(t('contacts.search')) +
            '" value="' +
            esc(searching) +
            '"></div><div data-contacts-list></div>';
        renderList();
    }
    function renderList() {
        const target = content.querySelector('[data-contacts-list]');
        if (!target) return;
        if ((fail('contacts-error', 'storage-error') || query.get('state') === 'error') && !storageErrorDismissed) {
            target.innerHTML = errorBox(t('contacts.error.storage')) + button(t('activity.retry'), 'retry', true);
            return;
        }
        const rows = (fail('contacts-empty') || query.get('state') === 'empty' ? [] : list())
            .filter((row) =>
                [row.name, row.address, row.memo, row.memoType].some((text) =>
                    text.toLowerCase().includes(searching.toLowerCase())
                )
            )
            .sort((a, b) => a.name.localeCompare(b.name));
        if (!rows.length) {
            target.innerHTML =
                '<div class="contacts-empty"><h2>' +
                esc(t(searching ? 'contacts.noMatches' : 'contacts.empty')) +
                '</h2>' +
                (searching ? '' : note(t('contacts.emptyDetail'))) +
                '</div>';
            return;
        }
        let letter = '';
        target.innerHTML = rows
            .map((person) => {
                const current = /^[A-Za-z]/.test(person.name) ? person.name[0].toUpperCase() : '#';
                const title =
                    current === letter ? '' : '<h2 class="contacts-section-heading">' + esc(current) + '</h2>';
                letter = current;
                const address = person.address;
                const shortened = address.length > 20 ? address.slice(0, 7) + '…' + address.slice(-7) : address;
                const memo = person.memo ? t('send.memo.type.' + person.memoType) + ': ' + person.memo : '';
                return (
                    title +
                    '<button type="button" class="contacts-list-row" data-edit-contact="' +
                    esc(person.id) +
                    '">' +
                    avatar(person.name) +
                    '<span class="contacts-item-copy"><span class="contacts-name-line"><b>' +
                    esc(person.name) +
                    '</b>' +
                    (memo
                        ? '<small class="contacts-memo-tag" title="' + esc(memo) + '">' + esc(memo) + '</small>'
                        : '') +
                    '</span><small class="contacts-address-short" title="' +
                    esc(address) +
                    '">' +
                    esc(shortened) +
                    '</small></span><span class="contacts-list-chevron">' +
                    svg('chevron') +
                    '</span></button>'
                );
            })
            .join('');
    }
    function showEditor(id) {
        content.dataset.reviewStage = 'W47';
        heading.textContent = t(id ? 'contacts.edit' : 'contacts.add');
        document.title = 'Fresnica — ' + heading.textContent;
        back.href = './mobile-settings-detail.html?view=contacts';
        headerEnd.replaceChildren();
        headerEnd.setAttribute('aria-hidden', 'true');
        if (id && list().some((person) => person.id === id)) {
            headerEnd.removeAttribute('aria-hidden');
            const label = esc(t('contacts.share'));
            headerEnd.innerHTML = `<button type="button" class="contacts-header-add" data-contact-command="share" aria-label="${label}" title="${label}">${svg('share')}</button>`;
        }
        content.innerHTML = '<div class="contacts-page-editor"></div>';
        pageEditor = createEditor(content.firstElementChild, {
            contactId: id,
            shareControl: headerEnd.querySelector('[data-contact-command="share"]'),
            onClose: showList,
        });
    }
    headerEnd.addEventListener('click', (event) => {
        if (event.target.closest('[data-contact-command="add"]') && !pageEditor) showEditor();
        else if (event.target.closest('[data-contact-command="share"]') && pageEditor) pageEditor.share();
    });
    content.addEventListener('input', (event) => {
        if (event.target.matches('[data-contact-search]')) {
            searching = event.target.value;
            renderList();
        }
    });
    content.addEventListener('click', (event) => {
        const row = event.target.closest('[data-edit-contact]');
        if (row) {
            showEditor(row.dataset.editContact);
            return;
        }
        if (pageEditor) return;
        const action = event.target.closest('[data-contact-command]')?.dataset.contactCommand;
        if (action === 'add') showEditor();
        else if (action === 'retry') {
            storageErrorDismissed = true;
            renderList();
        }
    });
    back.addEventListener('click', (event) => {
        if (pageEditor) {
            event.preventDefault();
            pageEditor.close();
        }
    });
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (event.detail?.type === 'contacts' && !pageEditor) renderList();
    });
    window.addEventListener('fresnica-flow-20261130:language-change', () => {
        pageEditor?.close('expired');
        showList();
    });
    if (page === 'contact-details') {
        const id = query.get('contact');
        showEditor(id);
        // An explicit review route opens the prompt only; it never performs a deletion.
        if ((query.get('reviewSurface') || query.get('audit')) === 'W48' && list().some((person) => person.id === id))
            content.querySelector('[data-contact-command="ask-delete"]')?.click();
    } else showList();
})();
