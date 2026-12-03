/* Review chrome, outside the phone. Each state opens an implemented 1.1 example URL. */
(() => {
    const catalogue = window.FresnicaFlowScenes,
        I = window.FresnicaI18n,
        F = window.FresnicaFlow;
    const phone = document.querySelector('.home11-display > .home11-phone');
    if (!catalogue || !phone || !F || !I) return;
    const optionsFor = (row) => [
        { route: row.route, primary: true, ...row.examples.find((example) => example.route === row.route) },
        ...row.examples.filter((example) => example.route !== row.route),
    ];
    // Match against actual fixture parameters, not just the host file (many distinct screens share it).
    // A card's explicit audit ID disambiguates e.g. the activity list vs. its filter sheet.
    function matchCurrent() {
        const current = new URL(location.href);
        let selected = null;
        for (const row of catalogue.records) {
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
                if (!selected || score > selected.score) selected = { row, options, index, score };
            }
        }

        return selected;
    }

    const panel = document.createElement('section');
    panel.className = 'review-example-tools';
    panel.dataset.reviewControls = '';
    panel.dataset.flowCopy = '';
    phone.before(panel);

    const urlFor = (option, audit) => {
        const url = new URL(option.route, location.href);
        url.searchParams.set('audit', audit);
        if (!url.searchParams.has('lang')) url.searchParams.set('lang', I.chosenLocale());
        const now = new URL(location.href);
        const theme = now.searchParams.get('theme');
        if (theme) url.searchParams.set('theme', theme);
        url.searchParams.set('quick', F.quick() ? '1' : '0');
        return url.href;
    };
    const render = () => {
        const selected = matchCurrent();
        const focusLanguage = document.activeElement?.dataset.reviewLocale;
        panel.replaceChildren();
        const title = document.createElement('strong');
        title.className = 'review-example-title';
        title.textContent = selected
            ? selected.row.id + ' · ' + I.tx(selected.row.titleEn, selected.row.title)
            : I.tx('Preview controls', '预览设置', '預覽設定');
        panel.setAttribute('aria-label', I.tx('Example review controls', '示例评审设置', '範例評審設定'));
        panel.append(title);
        if (selected && selected.options.length > 1) {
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
            panel.append(nav);
        }
        const langs = document.createElement('div');
        langs.className = 'review-example-langs';
        langs.setAttribute('role', 'group');
        langs.setAttribute('aria-label', I.tx('Review language', '评审语言', '評審語言'));
        for (const [value, label] of [
            ['zh', '中文'],
            ['en', 'English'],
        ]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.reviewLocale = value;
            button.textContent = label;
            button.lang = value;
            button.setAttribute('aria-pressed', String((I.locale().startsWith('zh') ? 'zh' : 'en') === value));
            langs.append(button);
        }
        panel.append(langs);
        if (focusLanguage) langs.querySelector('[data-review-locale="' + focusLanguage + '"]')?.focus();
    };
    panel.addEventListener('click', (event) => {
        const language = event.target.closest('[data-review-locale]')?.dataset.reviewLocale;
        if (language) I.setLocale(language);
    });
    window.addEventListener('fresnica-flow-20261130:language-change', render);
    window.addEventListener('fresnica-flow-20261130:theme-change', render);
    render();
})();
