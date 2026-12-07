/* Audited general, appearance, privacy and developer settings. No wallet secrets. */
(() => {
    const F = window.FresnicaFlow,
        S = window.FresnicaPreviewState,
        C = window.FresnicaC,
        I = window.FresnicaI18n;
    if (!F || !S || !C || !I) return;
    const query = new URLSearchParams(location.search),
        view = query.get('view') || 'general';
    if (
        ![
            'general',
            'appearance',
            'theme',
            'image-theme',
            'language',
            'advanced',
            'network',
            'logs',
            'privacy',
            'terms',
            'support',
            'about',
        ].includes(view)
    )
        return;
    const host = document.querySelector('#settings-detail-content'),
        title = document.querySelector('#settings-detail-title');
    if (!host || !title) return;
    const { t, esc: e } = F;
    const locales = [
        { code: 'en', englishName: 'English', localName: 'English' },
        { code: 'af', englishName: 'Afrikaans', localName: 'Afrikaans' },
        { code: 'ar', englishName: 'Arabic', localName: 'العربية' },
        { code: 'bg', englishName: 'Bulgarian', localName: 'Български' },
        { code: 'bn-BD', englishName: 'Bengali', localName: 'বাংলা Bangla' },
        { code: 'ca', englishName: 'Catalan', localName: 'Català' },
        { code: 'cs', englishName: 'Czech', localName: 'Čeština' },
        { code: 'da', englishName: 'Danish', localName: 'Dansk' },
        { code: 'de', englishName: 'German', localName: 'Deutsch' },
        { code: 'el', englishName: 'Greek', localName: 'Ελληνικά' },
        { code: 'en-AU', englishName: 'English (Australian)', localName: 'English (Australian)' },
        { code: 'es', englishName: 'Spanish (Spain)', localName: 'Español (España)' },
        { code: 'es-419', englishName: 'Spanish (Latin America)', localName: 'Español (Latinoamericanos)' },
        { code: 'et', englishName: 'Estonian', localName: 'Eesti keel' },
        { code: 'eu', englishName: 'Basque', localName: 'Euskara' },
        { code: 'fi', englishName: 'Finnish', localName: 'Suomi' },
        { code: 'fil', englishName: 'Filipino', localName: 'Wikang Filipino' },
        { code: 'fr', englishName: 'French', localName: 'Français' },
        { code: 'gl-ES', englishName: 'Galician', localName: 'Galego' },
        { code: 'gu', englishName: 'Gujarati', localName: 'ગુજરાતી' },
        { code: 'he', englishName: 'Hebrew', localName: 'עברית' },
        { code: 'hi-IN', englishName: 'Hindi', localName: 'हिन्दी Hindī' },
        { code: 'hr', englishName: 'Croatian', localName: 'Hrvatski' },
        { code: 'ht', englishName: 'Creole', localName: 'Creole' },
        { code: 'hu', englishName: 'Hungarian', localName: 'magyar nyelv' },
        { code: 'id', englishName: 'Indonesian (Bahasa)', localName: 'Bahasa' },
        { code: 'it', englishName: 'Italian', localName: 'Italiano' },
        { code: 'ja', englishName: 'Japanese', localName: '日本語' },
        { code: 'ka', englishName: 'Georgian', localName: 'ქართული ენა (Kartuli ena)' },
        { code: 'kk', englishName: 'Kazakh', localName: 'Kazakh' },
        { code: 'kn', englishName: 'Kannada', localName: 'ಕನ್ನಡ' },
        { code: 'ko', englishName: 'Korean', localName: '한국어' },
        { code: 'lt', englishName: 'Lithuanian', localName: 'lietuvių kalba' },
        { code: 'lv', englishName: 'Latvian', localName: 'Latviešu valoda' },
        { code: 'ml', englishName: 'Malayalam', localName: 'മലയാളം' },
        { code: 'mr', englishName: 'Marathi', localName: 'Marāṭhī, मराठी' },
        { code: 'nl', englishName: 'Dutch', localName: 'Nederlands' },
        { code: 'no-NO', englishName: 'Norwegian', localName: 'Norsk' },
        { code: 'pa', englishName: 'Punjabi', localName: 'ਪੰਜਾਬੀ' },
        { code: 'pl', englishName: 'Polish', localName: 'Polski' },
        { code: 'pt', englishName: 'Portuguese (Portugal)', localName: 'Português (Portugal)' },
        { code: 'pt-BR', englishName: 'Portuguese (Brazil)', localName: 'Português (Brasileiro)' },
        { code: 'ro', englishName: 'Romanian', localName: 'Română' },
        { code: 'ru', englishName: 'Russian', localName: 'русский' },
        { code: 'sd', englishName: 'Sindhi', localName: 'سنڌي' },
        { code: 'sk', englishName: 'Slovak', localName: 'Slovenský' },
        { code: 'sl', englishName: 'Slovenian', localName: 'Slovenský' },
        { code: 'sr', englishName: 'Serbian', localName: 'српски' },
        { code: 'sv', englishName: 'Swedish', localName: 'Svenska' },
        { code: 'sw', englishName: 'Swahili', localName: 'Kiswahili' },
        { code: 'ta-IN', englishName: 'Tamil', localName: 'தமிழ் Tamiḻ' },
        { code: 'te-IN', englishName: 'Telugu', localName: 'తెలుగు' },
        { code: 'tr', englishName: 'Turkish', localName: 'Türkçe' },
        { code: 'uk', englishName: 'Ukrainian', localName: 'Українська' },
        { code: 'ur', englishName: 'Urdu', localName: 'اُردُو' },
        { code: 'uz', englishName: 'Uzbek', localName: 'Uzbek' },
        { code: 'vi', englishName: 'Vietnamese', localName: 'Tiếng Việt' },
        { code: 'zh', englishName: 'Chinese (Simplified)', localName: '简体中文' },
        { code: 'zh-TW', englishName: 'Chinese (Traditional)', localName: '漢語' },
    ];
    host.classList.add('flow-c');
    if (view === 'advanced') host.classList.add('fc-advanced-settings');
    if (view === 'privacy') host.classList.add('fc-privacy-settings');
    if (view === 'general') host.classList.add('fc-general-settings');
    if (view === 'terms') host.classList.add('fc-terms-settings');
    if (view === 'about') host.classList.add('fc-about-settings');
    if (['appearance', 'theme'].includes(view)) host.classList.add('fc-theme-settings');
    if (view === 'image-theme') host.classList.add('fc-image-theme');
    if (view === 'logs') host.classList.add('fc-logs-settings');
    host.dataset.flowCopy = '';
    title.dataset.flowCopy = '';
    const back = document.querySelector('.secondary-back');
    const logsHeader = view === 'logs' ? document.querySelector('.secondary-header-end') : null;
    const subviews = ['language', 'appearance', 'theme'];
    if (back)
        back.href = `./mobile-settings-detail.html?view=${subviews.includes(view) ? 'general' : view === 'logs' || view === 'network' ? 'advanced' : ''}`;
    if (back && !subviews.includes(view) && !['logs', 'network'].includes(view)) back.href = './mobile-settings.html';
    if (back && view === 'image-theme') back.href = './mobile-settings-detail.html?view=appearance';
    if (back && view === 'network' && query.get('context') === 'first') {
        back.style.visibility = 'hidden';
        back.removeAttribute('href');
        back.setAttribute('aria-hidden', 'true');
        back.tabIndex = -1;
    }
    const preferences = () => ({
        currency: 'USD',
        haptics: true,
        systemSeparators: true,
        reserveDisplay: true,
        tokenImages: false,
        accountAvatars: false,
        dappLogos: false,
        ...S.settings(),
    });
    const scenario = () => F.scenario();
    const selectedLanguage = () => I.chosenLocale();
    const interactive = () => scenario() !== 'preferences-unavailable';
    let error = '',
        imageEpoch = 0,
        imageBusy = false,
        imageDraft = '',
        logsBusy = false,
        logsFailed = false,
        logsVisible = true;
    let events = [
        { at: '10:32:01', event: 'session.started' },
        { at: '10:32:02', event: 'network.ready', network: 'mainnet' },
        { at: '10:32:03', event: 'screen.opened', screen: 'settings' },
        { at: '10:32:08', event: 'screen.opened', screen: 'home' },
        { at: '10:32:15', event: 'screen.opened', screen: 'activity' },
        { at: '10:32:23', event: 'screen.opened', screen: 'dapps' },
        { at: '10:32:31', event: 'screen.opened', screen: 'settings' },
        { at: '10:32:36', event: 'screen.opened', screen: 'general' },
        { at: '10:32:42', event: 'screen.opened', screen: 'appearance' },
        { at: '10:32:49', event: 'screen.opened', screen: 'language' },
        { at: '10:32:56', event: 'screen.opened', screen: 'advanced' },
        { at: '10:33:04', event: 'screen.opened', screen: 'network' },
        { at: '10:33:09', event: 'network.ready', network: 'mainnet' },
        { at: '10:33:17', event: 'screen.opened', screen: 'privacy' },
        { at: '10:33:25', event: 'screen.opened', screen: 'logs' },
    ];
    const heading = (text) => `<h2 class="fc-section">${e(text)}</h2>`;
    const card = (body) => `<div class="fc-card">${body}</div>`;
    const toggle = (key, label, detail = '', value = preferences()[key], disabled = !interactive()) =>
        `<button type="button" class="fc-row" role="switch" aria-checked="${!!value}" data-c-action="toggle:${e(key)}"${disabled ? ' disabled' : ''}><span class="fc-row-copy"><strong>${e(label)}</strong>${detail ? `<small>${e(detail)}</small>` : ''}</span><span class="fc-switch" aria-checked="${!!value}" aria-hidden="true"></span></button>`;
    function save(patch, privacy = false) {
        const failed =
            ['preferences-save-failed', 'privacy-save-failed'].includes(scenario()) || S.saveSettings(patch) === false;
        error = failed ? t(privacy ? 'settings.privacy.saveFailed' : 'preferences.saveError') : '';
        render();
        return !failed;
    }
    function renderGeneral() {
        const p = preferences();
        const option = locales.find((x) => x.code === selectedLanguage());
        const theme = p.themeMode || 'light';
        const themeRow = C.row(t('settings.theme'), t(`preferences.theme.${theme}`), 'open:appearance').replace(
            'class="fc-row"',
            `class="fc-row"${!interactive() ? ' disabled' : ''}`
        );
        return (
            card(
                themeRow +
                    C.row(t('settings.language'), option?.localName || selectedLanguage(), 'open:language') +
                    `<label class="fc-row fc-general-currency" for="fc-currency"><strong>${e(t('settings.currency'))}</strong><select id="fc-currency"${!interactive() ? ' disabled' : ''}>${['USD', 'EUR', 'CNY'].map((x) => `<option${p.currency === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` +
                    (scenario() === 'quote-unavailable'
                        ? ''
                        : `<div class="fc-pair fc-general-estimate"><span>${e(t('preferences.estimate'))}</span><div class="fc-general-estimate-value"><strong>1 XLM ≈ ${p.currency === 'CNY' ? '¥ 2.13' : p.currency === 'EUR' ? '€ 0.28' : '$ 0.30'}</strong><small>${e(t('preferences.quoteNote'))}</small></div></div>`)
            ) +
            (scenario() === 'quote-unavailable' ? C.note(t('preferences.quoteUnavailable')) : '') +
            card(
                toggle('haptics', t('settings.haptic')) +
                    toggle('systemSeparators', t('settings.systemSeparators'), t('preferences.separatorsNote')) +
                    toggle('reserveDisplay', t('settings.reserveDisplay'))
            )
        );
    }
    function renderAppearance() {
        const p = preferences();
        const items = ['light', 'dark', 'system'];
        const imageSelected = p.themeMode === 'image';
        return card(
            items
                .map(
                    (value) =>
                        `<button type="button" class="fc-row" data-c-action="theme:${value}" aria-pressed="${p.themeMode === value}"${!interactive() ? ' disabled' : ''}><span class="fc-row-copy"><strong>${e(t(`preferences.theme.${value}`))}</strong></span>${p.themeMode === value ? '<span class="fc-check" aria-hidden="true">✓</span>' : ''}</button>`
                )
                .join('') +
                `<button type="button" class="fc-row fc-image-theme-entry${imageSelected ? ' is-selected' : ''}" data-c-action="open:image-theme"${imageSelected ? ' aria-current="true"' : ''}><span class="fc-row-copy"><strong>${e(t('preferences.imageThemeTitle'))}</strong><small>${e(t('preferences.imageThemeDetail'))}</small></span>${imageSelected ? '<span class="fc-check" aria-hidden="true">✓</span>' : ''}${C.icon('next')}</button>`
        );
    }
    function themeImageColor() {
        const p = preferences();
        const color = imageDraft || p.imagePalette?.primary || (scenario() === 'saved-palette' ? '#0f7954' : '');
        return /^#[0-9a-f]{6}$/i.test(color) ? color : '';
    }
    function renderImageTheme() {
        const color = themeImageColor();
        let preview = '';
        if (color) {
            const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
            const linear = rgb.map((v) => {
                const x = v / 255;
                return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
            });
            const bright = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] > 0.22;
            const onColor = bright ? '#101312' : '#ffffff';
            const previews = ['light', 'dark']
                .map(
                    (mode) =>
                        `<div class="fc-image-mode"><div class="fc-image-mini is-${mode}"><strong>Fresnica</strong><div class="fc-image-mini-card"><span>XLM</span><span class="fc-image-mini-dot"></span></div><span class="fc-image-mini-action">${e(t('home.asset.send'))}</span></div><small>${e(t(`preferences.theme.${mode}`))}</small></div>`
                )
                .join('');
            preview =
                `<div class="fc-image-swatch"><span style="background:${color}"></span><div><strong>${e(t('preferences.imageColor'))}</strong><small>${e(color.toUpperCase())}</small></div></div>` +
                heading(t('preferences.imagePreview')) +
                `<div class="fc-image-theme-previews" style="--image-accent:${color};--image-on-accent:${onColor}">${previews}</div>`;
        }
        const empty = `<div class="fc-image-theme-empty">${C.icon('plus')}<strong>${e(t('preferences.imageEmpty'))}</strong></div>`;
        const pickKey = color ? 'preferences.imageChooseAgain' : 'preferences.pickImage';
        const pickLabel = t(imageBusy ? 'networkManage.working' : pickKey);
        const pickDisabled = imageBusy || !interactive() || scenario() === 'image-unavailable';
        return (
            (preview || empty) +
            C.note(t('preferences.imageNote')) +
            C.button('pick-image', pickLabel, color ? 'quiet' : '', pickDisabled) +
            C.button('apply-image-theme', t('preferences.imageApply'), '', !color || imageBusy || !interactive()) +
            '<input id="fc-theme-image" type="file" accept="image/*" hidden>'
        );
    }
    function renderLanguage() {
        const chosen = selectedLanguage();
        return (
            (!['en', 'zh', 'zh-TW'].includes(chosen) ? C.note(t('language.fallbackNote')) : '') +
            card(
                [...locales]
                    .sort((a, b) => a.englishName.localeCompare(b.englishName))
                    .map((option) => {
                        const current = option.code === chosen;
                        const check = '<span class="fc-check fc-language-current" aria-hidden="true">✓</span>';
                        const selected = current ? check : '';
                        return `<button type="button" class="fc-row fc-language-row" data-c-action="language:${e(option.code)}" aria-pressed="${current}"><span class="fc-row-copy"><strong lang="${e(option.code)}">${e(option.localName)}</strong><small>${e(option.englishName)} · ${e(option.code)}</small></span><span class="fc-language-status">${selected}</span></button>`;
                    })
                    .join('')
            )
        );
    }
    function renderAdvanced() {
        const p = preferences();
        return (
            card(C.row(t('settings.network'), t('settings.networkDetail'), 'open:network')) +
            heading(t('settings.releaseInformation')) +
            card(C.row(t('settings.version'), S.get('appVersion', null) || '—')) +
            heading(t('settings.debug')) +
            card(
                scenario() === 'network-readonly'
                    ? C.row(t('settings.developerMode'), t('settings.controlsUnavailable'))
                    : toggle('developerMode', t('settings.developerMode'), '', p.developerMode, false) +
                          (p.developerMode
                              ? C.row(t('preferences.sessionId'), S.get('sessionId', 'flow-session-20261130')) +
                                C.row(t('settings.sessionLogs'), '', 'open:logs')
                              : '')
            )
        );
    }
    function renderPrivacy() {
        const p = preferences(),
            disabled = scenario() === 'privacy-unavailable';
        const section = (key, ...notes) =>
            card(
                `<section class="fc-privacy-section">${toggle(key, t(`settings.privacy.${key}`), notes.map((note) => t(`settings.privacy.${note}`)).join('\n\n'), p[key], disabled)}</section>`
            );
        return (
            section('tokenImages', 'tokenImagesInfo', 'tokenImagesNetworkInfo') +
            section('accountAvatars', 'accountAvatarsInfo') +
            (scenario() === 'dapp-logos-unavailable' ? '' : section('dappLogos', 'dappLogosInfo'))
        );
    }
    function renderLogs() {
        if (!preferences().developerMode || !logsVisible) return C.note(t('preferences.logsDisabled'));
        const exportLabel = t(logsBusy ? 'networkManage.working' : 'preferences.export');
        const safe = events
            .map(
                (x) =>
                    `${x.at}  ${x.event}${x.network ? '  network=' + x.network : ''}${x.screen ? '  screen=' + x.screen : ''}`
            )
            .join('\n');
        return (
            C.note(t('preferences.logsNote')) +
            card(C.row(t('preferences.sessionId'), S.get('sessionId', 'flow-session-20261130'))) +
            (logsFailed || scenario() === 'logs-read-failed'
                ? C.note(t('preferences.logsError'), 'error')
                : `<pre class="fc-code" aria-live="polite">${e(safe)}</pre>`) +
            `<div class="fc-actions fc-logs-actions">${C.button('logs-export', exportLabel, 'quiet', logsBusy).replace('>', `>${C.icon('download')}`)}${C.button('logs-clear', t('preferences.clear'), 'danger', logsBusy).replace('>', `>${C.icon('trash')}`)}</div>`
        );
    }
    function settingsEmpty(icon, label, detail, action = '') {
        return `<section class="fc-settings-empty" role="status"><span class="fc-settings-empty-icon">${C.icon(icon)}</span><strong>${e(label)}</strong><p>${e(detail)}</p>${action}</section>`;
    }
    function renderTerms() {
        const supplied = S.get('termsDocument', null);
        const ready =
            scenario() === 'terms-ready' &&
            supplied &&
            typeof supplied.title === 'string' &&
            typeof supplied.version === 'string' &&
            Array.isArray(supplied.paragraphs) &&
            supplied.paragraphs.every((x) => typeof x === 'string');
        const invalid = scenario() === 'terms-invalid' || (scenario() === 'terms-ready' && !ready);
        if (!ready) {
            const detail = t(invalid ? 'settings.termsInvalidDocument' : 'settings.termsPublishedHint');
            return settingsEmpty('document', t('settings.termsUnavailable'), detail);
        }
        return (
            card(C.row(t('settings.termsDocumentVersion'), supplied.version)) +
            heading(supplied.title) +
            supplied.paragraphs.map((x) => C.note(x)).join('') +
            C.note(t('settings.termsNotAccepted'))
        );
    }
    function render() {
        const key = {
            general: 'settings.general',
            appearance: 'settings.theme',
            theme: 'settings.theme',
            'image-theme': 'preferences.imageThemeTitle',
            language: 'language.title',
            advanced: 'settings.advanced',
            network: 'settings.network',
            logs: 'settings.sessionLogs',
            privacy: 'settings.privacy',
            terms: 'settings.terms',
            support: 'settings.support',
            about: 'settings.about',
        }[view];
        title.textContent = t(key);
        if (back) back.setAttribute('aria-label', t('common.back'));
        if (view === 'network') return;
        let body = '';
        if (view === 'general') body = renderGeneral();
        if (view === 'appearance' || view === 'theme') body = renderAppearance();
        if (view === 'image-theme') body = renderImageTheme();
        if (view === 'language') body = renderLanguage();
        if (view === 'advanced') body = renderAdvanced();
        if (view === 'privacy') body = renderPrivacy();
        if (view === 'logs') {
            body = renderLogs();
            if (logsHeader) {
                const visible = preferences().developerMode && logsVisible;
                logsHeader.setAttribute('aria-hidden', String(!visible));
                logsHeader.innerHTML = visible
                    ? `<button type="button" class="fc-logs-refresh" data-c-action="logs-refresh" aria-label="${e(t('preferences.refresh'))}"${logsBusy ? ' disabled' : ''}>${C.icon('reload')}</button>`
                    : '';
            }
        }
        if (view === 'terms') body = renderTerms();
        if (view === 'support') {
            const link = `<a class="fc-button fc-support-open" href="https://fchain.io/" target="_blank" rel="noopener noreferrer">${e(t('settings.supportOpenWebsite'))}${C.icon('arrow')}</a>`;
            body = settingsEmpty('globe', t('settings.supportUnavailable'), 'fchain.io', link);
        }
        if (view === 'about')
            body =
                `<img class="fc-about-mark" src="./fresnica-app-logo.svg" alt="" width="72" height="72" /><h2 class="fc-about-name">Fresnica</h2><p class="fc-about-tagline">${e(t('settings.aboutTagline'))}</p>` +
                card(C.row(t('settings.version'), S.get('appVersion', null) || '—'));
        host.innerHTML = body + (error ? C.note(error, 'error') : '');
    }
    function avatarConsent() {
        let prompt;
        prompt = C.sheet({
            title: () => t('settings.privacy.avatarConsentTitle'),
            className: 'fc-avatar-consent-overlay',
            reviewSurface: 'DS26',
            showClose: false,
            body: () =>
                C.note(t('settings.privacy.accountAvatarsInfo')) +
                F.disclosure(t('settings.privacy.avatarConsentDetail')) +
                `<div class="fc-actions">${C.button('cancel', t('settings.privacy.avatarConsentCancel'), 'quiet')}${C.button('accept', t('settings.privacy.avatarConsentAccept'))}</div>`,
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action === 'accept' && save({ accountAvatars: true, avatarConsentVersion: 2 }, true))
                    prompt.close('complete');
                else if (action === 'accept') prompt.error(() => t('settings.privacy.saveFailed'));
            },
        });
    }
    async function readThemeImage(file) {
        if (!file || view !== 'image-theme') return;
        const owner = ++imageEpoch;
        imageBusy = true;
        error = '';
        render();
        let bitmap;
        try {
            if (file.size > 10 * 1024 * 1024 || !file.type.startsWith('image/') || scenario() === 'image-error')
                throw new Error('image');
            bitmap = await createImageBitmap(file);
            if (owner !== imageEpoch) return;
            const canvas = document.createElement('canvas');
            canvas.width = 16;
            canvas.height = 16;
            const context = canvas.getContext('2d');
            context.drawImage(bitmap, 0, 0, 16, 16);
            const data = context.getImageData(0, 0, 16, 16).data;
            let r = 0,
                g = 0,
                b = 0,
                n = 0;
            for (let i = 0; i < data.length; i += 4) {
                if (data[i + 3] < 180) continue;
                r += data[i];
                g += data[i + 1];
                b += data[i + 2];
                n++;
            }
            if (!n) throw new Error('empty');
            const color =
                '#' +
                [r, g, b]
                    .map((x) =>
                        Math.round(x / n)
                            .toString(16)
                            .padStart(2, '0')
                    )
                    .join('');
            if (owner === imageEpoch) imageDraft = color;
        } catch {
            if (owner === imageEpoch) error = t('preferences.imageError');
        } finally {
            bitmap?.close();
            if (owner === imageEpoch) {
                imageBusy = false;
                render();
            }
        }
    }
    logsHeader?.addEventListener('click', (event) => {
        const target = event.target.closest('[data-c-action="logs-refresh"]');
        if (!target || target.disabled || !preferences().developerMode || !logsVisible) return;
        logsFailed = scenario() === 'logs-read-failed';
        render();
    });
    host.addEventListener('click', (event) => {
        const target = event.target.closest('[data-c-action]');
        if (!target || target.disabled) return;
        const action = target.dataset.cAction;
        if (action.startsWith('open:')) F.go('mobile-settings-detail.html', { view: action.slice(5) });
        if (action.startsWith('toggle:')) {
            const key = action.slice(7),
                p = preferences(),
                value = !(key === 'activityFexShortcut' ? (p[key] ?? true) : p[key]);
            if (key === 'developerMode') {
                window.FresnicaNetworkSheet.setDeveloperMode(value, render);
                return;
            }
            if (key === 'accountAvatars' && value && p.avatarConsentVersion !== 2) {
                avatarConsent();
                return;
            }
            if (
                save({ [key]: value }, ['tokenImages', 'accountAvatars', 'dappLogos'].includes(key)) &&
                !value &&
                ['tokenImages', 'accountAvatars', 'dappLogos'].includes(key)
            )
                S.set(key + 'Cache', []);
        }
        if (action.startsWith('theme:')) save({ themeMode: action.slice(6) });
        if (action.startsWith('language:')) {
            if (scenario() === 'preferences-save-failed' || !I.setLocale(action.slice(9)))
                error = t('preferences.saveError');
            else error = '';
            render();
        }
        if (action === 'pick-image') host.querySelector('#fc-theme-image')?.click();
        if (action === 'apply-image-theme' && view === 'image-theme') {
            const color = themeImageColor();
            if (
                color &&
                !imageBusy &&
                save({ themeMode: 'image', palette: color, imagePalette: { primary: color, secondary: color } })
            ) {
                imageDraft = '';
                F.go('mobile-settings-detail.html', { view: 'appearance' });
            }
        }
        if (action === 'logs-clear') {
            if (scenario() === 'logs-clear-failed') logsFailed = true;
            else {
                events = [];
                logsFailed = false;
            }
            render();
        }
        if (action === 'logs-export') {
            logsBusy = true;
            logsFailed = false;
            render();
            setTimeout(() => {
                if (!logsVisible || !preferences().developerMode) {
                    logsBusy = false;
                    return;
                }
                if (scenario() === 'logs-export-failed') logsFailed = true;
                else {
                    const safe = events.map(({ at, event, network, screen }) => ({
                        at,
                        event,
                        ...(network ? { network } : {}),
                        ...(screen ? { screen } : {}),
                    }));
                    const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'text/plain' }),
                        url = URL.createObjectURL(blob),
                        a = document.createElement('a');
                    a.href = url;
                    a.download = 'fresnica-session-events.txt';
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 1000);
                }
                logsBusy = false;
                render();
            }, 300);
        }
    });
    host.addEventListener('change', (event) => {
        if (event.target.id === 'fc-currency') save({ currency: event.target.value });
        if (event.target.id === 'fc-theme-image') readThemeImage(event.target.files?.[0]);
    });
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    window.addEventListener('fresnica-flow-20261130:state', (event) => {
        if (['settings', 'network'].includes(event.detail?.type)) render();
    });
    window.addEventListener('pagehide', () => {
        imageEpoch++;
        imageBusy = false;
        imageDraft = '';
        logsVisible = false;
        events = [];
        if (view === 'logs') {
            host.innerHTML = '';
            if (logsHeader) {
                logsHeader.innerHTML = '';
                logsHeader.setAttribute('aria-hidden', 'true');
            }
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            imageEpoch++;
            imageBusy = false;
            if (view === 'logs') {
                logsVisible = false;
                events = [];
                render();
            }
        } else if (view === 'logs') {
            logsVisible = true;
            render();
        }
    });
    render();
    const reviewSurface = query.get('reviewSurface');
    if (view === 'advanced' && reviewSurface === 'DS21')
        window.FresnicaNetworkSheet.setDeveloperMode(!preferences().developerMode, render);
    if (view === 'privacy' && reviewSurface === 'DS26') avatarConsent();
    if (view === 'network') window.FresnicaNetworkSheet.renderPage(host, { first: query.get('context') === 'first' });
})();
