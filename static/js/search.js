
// --- Search Functions ---
function toggleSearch(show = null) {
    if (show === null) {
        els.searchBar.classList.toggle('hidden');
    } else if (show) {
        els.searchBar.classList.remove('hidden');
        setTimeout(() => els.searchInput.focus(), 100);
    } else {
        els.searchBar.classList.add('hidden');
        clearSearch();
    }
}

function clearSearch() {
    // Remove all .search-match spans, keeping text
    const matches = document.querySelectorAll('.search-match');
    matches.forEach(m => {
        const parent = m.parentNode;
        parent.replaceChild(document.createTextNode(m.textContent), m);
        parent.normalize();
    });
    searchState.matches = [];
    searchState.currentIndex = -1;
    els.searchCount.textContent = '';
}

function performSearch(query) {
    clearSearch();
    if (!query) return;

    // Simple text walker
    const walker = document.createTreeWalker(els.docContent, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    let matchCount = 0;
    const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');

    for (const node of nodes) {
        let text = node.nodeValue;
        const matchesInNode = [...text.matchAll(regex)];
        if (matchesInNode.length === 0) continue;

        const fragment = document.createDocumentFragment();
        let lastIndex = 0;

        matchesInNode.forEach(m => {
            fragment.appendChild(document.createTextNode(text.substring(lastIndex, m.index)));

            const mark = document.createElement('span');
            mark.className = 'search-match';
            mark.textContent = m[0];
            searchState.matches.push(mark);
            fragment.appendChild(mark);

            lastIndex = m.index + m[0].length;
            matchCount++;
        });

        fragment.appendChild(document.createTextNode(text.substring(lastIndex)));

        node.parentNode.replaceChild(fragment, node);
    }

    els.searchCount.textContent = matchCount > 0 ? `0/${matchCount}` : '0';
    searchState.currentIndex = -1;
    if (matchCount > 0) {
        navigateSearch(1);
    }
}

function navigateSearch(direction) {
    if (searchState.matches.length === 0) return;

    // Remove active from current
    if (searchState.currentIndex >= 0 && searchState.matches[searchState.currentIndex]) {
        searchState.matches[searchState.currentIndex].classList.remove('active');
    }

    // Update index
    searchState.currentIndex += direction;

    // Wrap
    if (searchState.currentIndex >= searchState.matches.length) searchState.currentIndex = 0;
    if (searchState.currentIndex < 0) searchState.currentIndex = searchState.matches.length - 1;

    const current = searchState.matches[searchState.currentIndex];
    current.classList.add('active');
    current.scrollIntoView({ behavior: 'smooth', block: 'center' });

    els.searchCount.textContent = `${searchState.currentIndex + 1}/${searchState.matches.length}`;
}
