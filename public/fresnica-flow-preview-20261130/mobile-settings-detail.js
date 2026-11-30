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
    host.dataset.flowCopy = '';
    title.dataset.flowCopy = '';
    const back = document.querySelector('.secondary-back');
    const subviews = ['language', 'appearance', 'theme'];
    if (back)
        back.href = `./mobile-settings-detail.html?view=${subviews.includes(view) ? 'general' : view === 'logs' || view === 'network' ? 'advanced' : ''}`;
    if (back && !subviews.includes(view) && !['logs', 'network'].includes(view)) back.href = './mobile-settings.html';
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
        logsBusy = false,
        logsFailed = false,
        logsVisible = true;
    let events = [
        { at: '10:32:01', event: 'session.started' },
        { at: '10:32:02', event: 'network.ready', network: 'mainnet' },
        { at: '10:32:03', event: 'screen.opened', screen: 'settings' },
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
            card(themeRow + C.row(t('settings.language'), option?.localName || selectedLanguage(), 'open:language')) +
            `<label class="fc-field" for="fc-currency"><span>${e(t('settings.currency'))}</span><select id="fc-currency"${!interactive() ? ' disabled' : ''}>${['USD', 'EUR', 'CNY'].map((x) => `<option${p.currency === x ? ' selected' : ''}>${x}</option>`).join('')}</select></label>` +
            C.note(t('preferences.quoteNote')) +
            (scenario() === 'quote-unavailable'
                ? C.note(t('preferences.quoteUnavailable'))
                : card(
                      C.pair(
                          t('preferences.estimate'),
                          `1 XLM ≈ ${p.currency === 'CNY' ? '¥ 2.13' : p.currency === 'EUR' ? '€ 0.28' : '$ 0.30'}`
                      )
                  )) +
            card(
                (selectedLanguage().startsWith('zh')
                    ? toggle(
                          'activityFexShortcut',
                          t('settings.activityFexShortcut'),
                          '',
                          p.activityFexShortcut ?? true
                      )
                    : '') +
                    toggle('haptics', t('settings.haptic')) +
                    toggle('systemSeparators', t('settings.systemSeparators'), t('preferences.separatorsNote')) +
                    toggle('reserveDisplay', t('settings.reserveDisplay'))
            )
        );
    }
    function renderAppearance() {
        const p = preferences();
        const available = p.imagePalette || scenario() === 'saved-palette';
        const items = ['light', 'dark', 'system', ...(available ? ['image'] : [])];
        return (
            card(
                items
                    .map(
                        (value) =>
                            `<button type="button" class="fc-row" data-c-action="theme:${value}" aria-pressed="${p.themeMode === value}"${imageBusy || !interactive() ? ' disabled' : ''}><span class="fc-row-copy"><strong>${e(t(`preferences.theme.${value}`))}</strong>${value === 'image' ? `<small>${e(t('preferences.savedPalette'))}</small>` : ''}</span>${p.themeMode === value ? '<span class="fc-check" aria-hidden="true">✓</span>' : ''}</button>`
                    )
                    .join('')
            ) +
            C.note(t('preferences.imageNote')) +
            C.button(
                'pick-image',
                imageBusy ? t('networkManage.working') : t('preferences.pickImage'),
                'quiet',
                imageBusy || !interactive() || scenario() === 'image-unavailable'
            ) +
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
                        const current = option.code === chosen,
                            translated = ['en', 'zh', 'zh-TW'].includes(option.code);
                        return `<button type="button" class="fc-row fc-language-row" data-c-action="language:${e(option.code)}" aria-pressed="${current}"><span class="fc-row-copy"><strong lang="${e(option.code)}">${e(option.localName)}</strong><small>${e(option.englishName)} · ${e(option.code)}</small><small>${e(t(translated ? 'language.translated' : 'language.fallback'))}</small></span>${current ? `<span class="fc-language-current">${e(t('language.current'))} <span class="fc-check">✓</span></span>` : ''}</button>`;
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
            card(
                C.row(t('settings.about'), '', 'open:about') +
                    C.row(t('settings.version'), S.get('appVersion', null) || t('settings.unavailable'))
            ) +
            heading(t('settings.debug')) +
            card(
                scenario() === 'network-readonly'
                    ? C.row(t('settings.developerMode'), t('settings.controlsUnavailable'))
                    : toggle(
                          'developerMode',
                          t('settings.developerMode'),
                          t(p.developerMode ? 'networkManage.developerOn' : 'networkManage.developerOff'),
                          p.developerMode,
                          false
                      ) +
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
        return (
            card(toggle('tokenImages', t('settings.privacy.tokenImages'), '', p.tokenImages, disabled)) +
            C.note(t('settings.privacy.tokenImagesInfo')) +
            C.note(t('settings.privacy.tokenImagesNetworkInfo')) +
            card(toggle('accountAvatars', t('settings.privacy.accountAvatars'), '', p.accountAvatars, disabled)) +
            C.note(t('settings.privacy.accountAvatarsInfo')) +
            (scenario() === 'dapp-logos-unavailable'
                ? ''
                : card(toggle('dappLogos', t('settings.privacy.dappLogos'), '', p.dappLogos, disabled)) +
                  C.note(t('settings.privacy.dappLogosInfo')))
        );
    }
    function renderLogs() {
        if (!preferences().developerMode || !logsVisible) return C.note(t('preferences.logsDisabled'));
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
            `<div class="fc-actions">${C.button('logs-refresh', t('preferences.refresh'), 'quiet', logsBusy)}${C.button('logs-export', logsBusy ? t('networkManage.working') : t('preferences.export'), 'quiet', logsBusy)}</div>${C.button('logs-clear', t('preferences.clear'), 'quiet', logsBusy)}`
        );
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
        return (
            card(
                C.row(
                    t(ready ? 'settings.termsDocumentVersion' : 'settings.termsReferenceVersion'),
                    ready ? supplied.version : '20260713'
                )
            ) +
            (ready
                ? heading(supplied.title) + supplied.paragraphs.map((x) => C.note(x)).join('')
                : C.note(
                      t(invalid ? 'settings.termsInvalidDocument' : 'settings.termsPendingApproval'),
                      invalid ? 'error' : ''
                  )) +
            C.note(t('settings.termsNotAccepted'))
        );
    }
    function render() {
        const key = {
            general: 'settings.general',
            appearance: 'settings.theme',
            theme: 'settings.theme',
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
        if (view === 'language') body = renderLanguage();
        if (view === 'advanced') body = renderAdvanced();
        if (view === 'privacy') body = renderPrivacy();
        if (view === 'logs') body = renderLogs();
        if (view === 'terms') body = renderTerms();
        if (view === 'support')
            body =
                C.note(t('settings.supportOpenFailed'), 'error') +
                `<a class="fc-button quiet" href="https://fchain.io" target="_blank" rel="noopener noreferrer">${e(t('settings.support'))} ↗</a>`;
        if (view === 'about')
            body =
                `<div class="fc-about-mark" aria-hidden="true">F</div><h2 class="fc-about-name">Fresnica</h2><p class="fc-about-tagline">${e(t('settings.aboutTagline'))}</p>` +
                card(
                    C.row(t('settings.project'), 'fresnica-mobile') +
                        C.row(t('settings.currentNetwork'), window.FresnicaNetworkSheet.name(S.network()))
                );
        host.innerHTML = body + (error ? C.note(error, 'error') : '');
    }
    function avatarConsent() {
        let prompt;
        prompt = C.sheet({
            title: () => t('settings.privacy.avatarConsentTitle'),
            body: () =>
                C.note(t('settings.privacy.accountAvatarsInfo')) +
                C.note(t('settings.privacy.avatarConsentDetail')) +
                C.button('accept', t('settings.privacy.avatarConsentAccept')) +
                C.button('cancel', t('settings.privacy.avatarConsentCancel'), 'quiet'),
            onAction(action) {
                if (action === 'cancel') prompt.close();
                if (action === 'accept' && save({ accountAvatars: true, avatarConsentVersion: 2 }, true))
                    prompt.close('complete');
                else if (action === 'accept') prompt.error(() => t('settings.privacy.saveFailed'));
            },
        });
    }
    async function readThemeImage(file) {
        const owner = ++imageEpoch;
        imageBusy = true;
        error = '';
        render();
        let bitmap;
        try {
            if (
                !file ||
                file.size > 10 * 1024 * 1024 ||
                !file.type.startsWith('image/') ||
                scenario() === 'image-error'
            )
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
            if (
                owner === imageEpoch &&
                S.saveSettings({
                    themeMode: 'image',
                    palette: color,
                    imagePalette: { primary: color, secondary: color },
                }) === false
            )
                throw new Error('save');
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
        if (action === 'logs-refresh') {
            logsFailed = scenario() === 'logs-read-failed';
            render();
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
        logsVisible = false;
        events = [];
        if (view === 'logs') host.innerHTML = '';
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
    if (view === 'network') window.FresnicaNetworkSheet.renderPage(host, { first: query.get('context') === 'first' });
})();
