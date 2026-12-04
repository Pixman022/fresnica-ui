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
    // Match against actual fixture parameters, not just the host file (many distinct screens share it).
    // A card's explicit audit ID disambiguates e.g. the activity list vs. its filter sheet.
    function matchCurrent() {
        const current = new URL(location.href);
        const home = document.body.dataset.walletPage === 'home';
        const pickerOpen = home && !!phone.querySelector('.accounts-picker-overlay');
        if (pickerOpen) {
            // A picker opened by tapping the wallet does not need to modify the Home URL.
            current.searchParams.set('picker', 'account');
            if (current.searchParams.get('scenario') === 'select-error') current.searchParams.set('selection', 'error');
        }
        let selected = null;
        for (const row of catalogue.records) {
            if (pickerOpen ? row.id !== 'AS10' : row.id === 'AS10') continue;
            const options = optionsFor(row);
            for (const [index, option] of options.entries()) {
                const candidate = new URL(option.route, location.href);
                if (candidate.pathname !== current.pathname || candidate.hash !== current.hash) continue;
                if (
                    ![...candidate.searchParams].every(
                        ([key, value]) => (key === 'lang' ? I.chosenLocale() : current.searchParams.get(key)) === value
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

    const urlFor = (option, audit) => {
        const url = new URL(option.route, location.href);
        url.searchParams.set('audit', audit);
        if (!url.searchParams.has('lang')) url.searchParams.set('lang', I.chosenLocale());
        const now = new URL(location.href);
        const theme = now.searchParams.get('theme');
        const scenario = now.searchParams.get('scenario');
        // A picker-only state (e.g., a selection error) must not replace the Home fixture underneath.
        if (audit === 'AS10' && scenario && scenario !== 'select-error') url.searchParams.set('scenario', scenario);
        if (theme) url.searchParams.set('theme', theme);
        url.searchParams.delete('quick');
        return url.href;
    };
    const render = () => {
        const selected = matchCurrent();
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
    render();
})();
