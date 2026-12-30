(() => {
    const grid = document.getElementById('samplesGrid');
    const count = document.getElementById('resultsCount');
    const emptyState = document.getElementById('emptyState');
    const search = document.getElementById('sampleSearch');
    const formatFilter = document.getElementById('sampleFormatFilter');
    const filterButtons = Array.from(document.querySelectorAll('.filter-button'));
    const cards = Array.from(grid.querySelectorAll('.sample-card'));
    const totalCount = cards.length;
    let activeCategory = 'all';

    function matches(card) {
        const query = search.value.trim().toLowerCase();
        const categoryMatches = activeCategory === 'all' || card.dataset.category === activeCategory;
        const formatMatches = formatFilter.value === 'all' || card.dataset.format === formatFilter.value;
        const searchable = (card.dataset.search || '').toLowerCase();
        return categoryMatches && formatMatches && (!query || searchable.includes(query));
    }

    function render() {
        let visible = 0;
        cards.forEach((card) => {
            const show = matches(card);
            card.hidden = !show;
            if (show) visible += 1;
        });
        count.textContent = `Showing ${visible} of ${totalCount} design samples`;
        emptyState.hidden = visible > 0;
        grid.hidden = visible === 0;
    }

    filterButtons.forEach((button) => {
        button.addEventListener('click', () => {
            activeCategory = button.dataset.category;
            filterButtons.forEach((item) => {
                const active = item === button;
                item.classList.toggle('is-active', active);
                item.setAttribute('aria-pressed', String(active));
            });
            render();
        });
    });

    search.addEventListener('input', render);
    formatFilter.addEventListener('change', render);

    render();
})();
