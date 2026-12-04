/* Review chrome, outside the phone. Each state opens an implemented 1.1 example URL. */
(() => {
    const catalogue = window.FresnicaFlowScenes,
        I = window.FresnicaI18n;
    const phone = document.querySelector('.home11-display > .home11-phone');
    if (!catalogue || !phone || !I) return;
    const optionsFor = (row) => [
        { route: row.route, primary: true, ...row.examples.find((example) => example.route === row.route) },
        ...row.examples.filter((example) => example.route !== row.route),
    ];
    // These records are reached by opening a real sheet or advancing the workflow.
    // A catalogue audit ID alone must not label its underlying screen as that surface.
    const contextOnly = new Set(
        'AS10 AS13 AS14 W06 W10 W11 W12 W14 W15 W16 W18 W20 W21 W22 W25 W26 W27 W28 W29 W30 W38 W39 W40 W41 W44 W47 W48 W49 W50 DS03 DS04 DS06 DS07 DS08 DS09 DS10 DS11 DS12 DS13 DS14 DS21 DS26'.split(
            ' '
        )
    );
    const replayable = new Set(['AS13', 'AS14', 'W06', 'W25', 'W26', 'W28', 'W38', 'W50', 'DS21', 'DS26']);
    function activeMarker(attribute, overlays = false) {
        const selector = '[' + attribute + ']';
        const markers = [...(phone.matches(selector) ? [phone] : []), ...phone.querySelectorAll(selector)];
        let top = null;
        let topZ = -Infinity;
        for (const marker of markers) {
            let visible = true,
                z = 0;
            for (let node = marker; node; node = node === phone ? null : node.parentElement) {
                const style = getComputedStyle(node);
                if (
                    node.hidden ||
                    node.getAttribute('aria-hidden') === 'true' ||
                    style.display === 'none' ||
                    style.visibility === 'hidden'
                ) {
                    visible = false;
                    break;
                }
                if (overlays) z = Math.max(z, Number(style.zIndex) || 0);
            }
            if (visible && z >= topZ) {
                top = marker;
                topZ = z;
            }
        }
        return top;
    }
    // Match fixtures by route when no actual surface or stage overrides it.
    function matchCurrent(current, forced, home) {
        let selected = null;
        for (const row of catalogue.records) {
            if (forced !== null ? row.id !== forced : contextOnly.has(row.id)) continue;
            const options = optionsFor(row);
            if (forced !== null) selected = { row, options, index: 0, score: -1 };
            for (const [index, option] of options.entries()) {
                const candidate = new URL(option.route, location.href);
                if (candidate.pathname !== current.pathname || candidate.hash !== current.hash) continue;
                if (
                    ![...candidate.searchParams].every(
                        ([key, value]) =>
                            (key === 'reviewSurface' && forced === value) ||
                            (key === 'lang' ? I.chosenLocale() : current.searchParams.get(key)) === value
                    )
                )
                    continue;
                const score =
                    (current.searchParams.get('audit') === row.id ? 10000 : 0) +
                    candidate.searchParams.size * 10 +
                    (index === 0 ? 2 : 0) +
                    (options.length > 1 ? 1 : 0);
                if (!selected || score > selected.score || (home && score === selected.score && row.id === 'W01'))
                    selected = { row, options, index, score };
            }
        }
        return selected;
    }

    const panel = document.createElement('section');
    panel.className = 'review-example-tools';
    panel.dataset.reviewControls = '';
    panel.dataset.flowCopy = '';

    const currentTheme = (url) => document.documentElement.dataset.previewThemeMode || url.searchParams.get('theme');
    const urlFor = (option, audit) => {
        const url = new URL(option.route, location.href);
        url.searchParams.set('audit', audit);
        if (replayable.has(audit)) url.searchParams.set('reviewSurface', audit);
        if (!url.searchParams.has('lang')) url.searchParams.set('lang', I.chosenLocale());
        const now = new URL(location.href);
        const theme = currentTheme(now);
        const scenario = now.searchParams.get('scenario');
        // A picker-only state (e.g., a selection error) must not replace the Home fixture underneath.
        if (audit === 'AS10' && scenario && scenario !== 'select-error') url.searchParams.set('scenario', scenario);
        if (theme) url.searchParams.set('theme', theme);
        url.searchParams.delete('quick');
        return url.href;
    };
    let previous = '',
        seenReplay = '';
    const render = () => {
        const current = new URL(location.href);
        const home = document.body.dataset.walletPage === 'home';
        const surface = activeMarker('data-review-surface', true);
        const stage = surface ? null : activeMarker('data-review-stage');
        const pickerOpen = home && !!phone.querySelector('.accounts-picker-overlay');
        const requested = current.searchParams.get('reviewSurface');
        if (requested && replayable.has(requested)) {
            const selector = '[data-review-surface="' + requested + '"], [data-review-stage="' + requested + '"]';
            if (phone.matches(selector) || phone.querySelector(selector)) seenReplay = requested;
            else if (seenReplay === requested) {
                // Closing the explicitly opened example returns to its real parent even after refresh.
                current.searchParams.delete('reviewSurface');
                history.replaceState(history.state, '', current.href);
                seenReplay = '';
            }
        }
        const active = surface
            ? surface.dataset.reviewSurface
            : pickerOpen
              ? 'AS10'
              : (stage?.dataset.reviewStage ?? null);
        if (pickerOpen) {
            // Preserve the existing Home picker fixture and return to the same Home state on close.
            current.searchParams.set('picker', 'account');
            if (current.searchParams.get('scenario') === 'select-error') current.searchParams.set('selection', 'error');
        }
        const signature = JSON.stringify([current.href, active, I.chosenLocale(), currentTheme(current)]);
        if (signature === previous) return;
        previous = signature;
        const selected = matchCurrent(current, active, home);
        if (!selected || selected.options.length < 2) {
            panel.remove();
            return;
        }
        const title = document.createElement('strong');
        title.className = 'review-example-title';
        title.textContent = selected.row.id + ' · ' + I.tx(selected.row.titleEn, selected.row.title);
        panel.setAttribute('aria-label', I.tx('Example review controls', '示例评审设置', '範例評審設定'));
        const nav = document.createElement('nav');
        nav.className = 'review-example-links';
        nav.setAttribute('aria-label', I.tx('Example states', '示例状态', '範例狀態'));
        for (const [index, option] of selected.options.entries()) {
            const link = document.createElement('a');
            link.href = urlFor(option, selected.row.id);
            link.dataset.reviewState = String(index);
            link.textContent = option.label
                ? catalogue.sceneLabel(option)
                : selected.row.id === 'W43' && option.primary
                  ? I.tx('With activity', '有记录', '有紀錄')
                  : I.tx('Default', '默认', '預設');
            if (index === selected.index) link.setAttribute('aria-current', 'page');
            nav.append(link);
        }
        panel.replaceChildren(title, nav);
        if (!panel.isConnected) phone.before(panel);
    };
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    window.addEventListener('fresnica-flow-20261130:theme-change', render);
    window.addEventListener('fresnica-flow-20261130:home-picker-change', render);
    window.addEventListener('popstate', render);
    new MutationObserver(render).observe(phone, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-review-stage', 'data-review-surface', 'hidden', 'aria-hidden'],
    });
    render();
})();
