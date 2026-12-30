(() => {
    const grid = document.getElementById('samplesGrid');
    const count = document.getElementById('resultsCount');
    const emptyState = document.getElementById('emptyState');
    const search = document.getElementById('sampleSearch');
    const formatFilter = document.getElementById('sampleFormatFilter');
    const filterButtons = Array.from(document.querySelectorAll('.filter-button'));
    const allCards = Array.from(grid.querySelectorAll('.sample-card'));
    const totalCount = allCards.length;
    let activeCategory = 'all';

    function matches(card) {
        const query = search.value.trim().toLowerCase();
        const categoryMatches = activeCategory === 'all' || card.dataset.category === activeCategory;
        const formatMatches = formatFilter.value === 'all' || card.dataset.format === formatFilter.value;
        const searchable = (card.dataset.search || '').toLowerCase();
        return categoryMatches && formatMatches && (!query || searchable.includes(query));
    }

    function render() {
        const visibleCards = allCards.filter(matches);
        grid.replaceChildren(...visibleCards);
        count.textContent = `Showing ${visibleCards.length} of ${totalCount} design samples`;
        emptyState.hidden = visibleCards.length > 0;
        grid.hidden = visibleCards.length === 0;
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
