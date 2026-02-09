
// --- Settings Logic ---
function setFontFamily(family) {
    appSettings.fontFamily = family;

    // Update UI
    els.fontBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.font === family);
    });

    // Apply CSS var
    let fontVal = 'var(--font-main)';
    if (family === 'serif') fontVal = 'var(--font-serif)';
    if (family === 'mono') fontVal = 'var(--font-mono)';

    document.documentElement.style.setProperty('--current-font', fontVal);
    localStorage.setItem('fontFamily', family);
}

function updateFontSize(delta, absoluteValue = null) {
    // 1. Find Anchor
    const scrollContainer = els.docContent.parentElement;
    const viewportTop = scrollContainer.scrollTop;

    // Find text node/element at top of viewport
    let anchorNode = null;
    let initialOffset = 0;

    // Using simple traversal of children
    const children = els.docContent.children;
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if ((child.offsetTop + child.offsetHeight) > viewportTop) {
            anchorNode = child;
            initialOffset = viewportTop - child.offsetTop;
            break;
        }
    }

    if (!anchorNode && children.length > 0) anchorNode = children[0];

    // 2. Update Font
    if (absoluteValue !== null) appSettings.fontSizePercent = absoluteValue;
    else appSettings.fontSizePercent += delta;

    if (appSettings.fontSizePercent < 70) appSettings.fontSizePercent = 70;
    if (appSettings.fontSizePercent > 200) appSettings.fontSizePercent = 200;

    els.fontSizeDisplay.textContent = `${appSettings.fontSizePercent}%`;
    const pxValue = (16 * (appSettings.fontSizePercent / 100)).toFixed(1) + 'px';

    // Temporarily disable scroll behavior if any
    const originalBehavior = scrollContainer.style.scrollBehavior;
    scrollContainer.style.scrollBehavior = 'auto';

    document.documentElement.style.setProperty('--base-font-size', pxValue);
    localStorage.setItem('fontSizePercent', appSettings.fontSizePercent);

    // 3. Restore Scroll
    if (anchorNode) {
        // Trigger reflow to ensure offsets are updated
        // Reading offsetTop forces reflow
        const newOffsetTop = anchorNode.offsetTop;
        scrollContainer.scrollTop = newOffsetTop + initialOffset;
    }

    scrollContainer.style.scrollBehavior = originalBehavior;
}
