const API_BASE = '/api';

const state = {
    currentFile: null,
    annotations: [],
    tempSelectionRange: null,
    editingAnnotationId: null
};

// DOM Elements
const els = {
    fileList: document.getElementById('file-list'),
    docContent: document.getElementById('doc-content'),
    readerContainer: document.getElementById('reader-container'),
    welcome: document.getElementById('welcome-message'),
    tooltip: document.getElementById('annotation-tooltip'),
    commentDialog: document.getElementById('comment-dialog'),
    commentText: document.getElementById('comment-text'),
    btnCancelComment: document.getElementById('btn-cancel-comment'),
    btnSaveComment: document.getElementById('btn-save-comment'),
    btnDeleteAnnotation: document.getElementById('btn-delete-annotation'),
    themeRadios: document.getElementsByName('theme'),
    bgButtons: document.querySelectorAll('.bg-btn'),
    buttons: {
        yellow: document.getElementById('btn-highlight-yellow'),
        green: document.getElementById('btn-highlight-green'),
        blue: document.getElementById('btn-highlight-blue'),
        red: document.getElementById('btn-highlight-red'),
        underlineDefault: document.getElementById('btn-underline-default'),
        underlineRed: document.getElementById('btn-underline-red'),
        underlineBlue: document.getElementById('btn-underline-blue'),
        underlineGreen: document.getElementById('btn-underline-green'),
        note: document.getElementById('btn-add-comment')
    },
    fileUpload: document.getElementById('file-upload'),
    // New Elements
    sidebar: document.getElementById('sidebar'),
    sidebarToggle: document.getElementById('btn-toggle-sidebar'),
    fontBtns: document.querySelectorAll('.font-btn'),
    btnFontInc: document.getElementById('btn-font-increase'),
    btnFontDec: document.getElementById('btn-font-decrease'),
    fontSizeDisplay: document.getElementById('font-size-display'),
    // Search
    searchBar: document.getElementById('search-bar'),
    searchInput: document.getElementById('search-input'),
    btnSearchToggle: document.getElementById('btn-toggle-search'),
    btnSearchNext: document.getElementById('btn-search-next'),
    btnSearchPrev: document.getElementById('btn-search-prev'),
    btnSearchClose: document.getElementById('btn-search-close'),
    searchCount: document.getElementById('search-count'),
    // Welcome Screen
    btnWelcomeUpload: document.getElementById('btn-welcome-upload'),
    btnWelcomeRecents: document.getElementById('btn-welcome-recents')
};

// State for settings
let appSettings = {
    fontSizePercent: 100,
    fontFamily: 'sans'
};

let searchState = {
    matches: [],
    currentIndex: -1
};

// --- Initialization ---
async function init() {
    await loadFileList();

    // Global Event Listeners
    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('mousedown', (e) => {
        // Hide tooltip if clicking outside
        if (!els.tooltip.contains(e.target) && !els.commentDialog.contains(e.target)) {
            hideTooltip();
        }
    });

    els.btnCancelComment.onclick = closeCommentDialog;
    els.btnSaveComment.onclick = saveCommentFromDialog;
    els.btnDeleteAnnotation.onclick = deleteAnnotationFromDialog;

    // Sidebar Toggle
    els.sidebarToggle.onclick = () => {
        els.sidebar.classList.toggle('hidden');
        els.docContent.parentElement.classList.toggle('expanded');
    };

    // Search Handlers
    els.btnSearchToggle.onclick = () => toggleSearch();
    els.btnSearchClose.onclick = () => toggleSearch(false);

    els.searchInput.addEventListener('input', (e) => {
        performSearch(e.target.value);
    });

    els.searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            if (e.shiftKey) {
                navigateSearch(-1);
            } else {
                navigateSearch(1);
            }
        }
    });

    els.btnSearchNext.onclick = () => navigateSearch(1);
    els.btnSearchPrev.onclick = () => navigateSearch(-1);

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            toggleSearch(true);
        }
        if (e.key === 'Escape') {
            if (!els.searchBar.classList.contains('hidden')) {
                toggleSearch(false);
            }
        }
    });

    // Font Controls
    els.fontBtns.forEach(btn => {
        btn.onclick = () => setFontFamily(btn.dataset.font);
    });

    els.btnFontInc.onclick = () => updateFontSize(10);
    els.btnFontDec.onclick = () => updateFontSize(-10);

    // Load Settings
    const savedFont = localStorage.getItem('fontFamily') || 'sans';
    setFontFamily(savedFont);

    const savedSize = parseInt(localStorage.getItem('fontSizePercent')) || 100;
    updateFontSize(0, savedSize); // Set initial

    // Theme Radios
    els.themeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.checked) setTheme(e.target.value);
        });
    });

    // Background Buttons
    els.bgButtons.forEach(btn => {
        btn.onclick = () => setBackground(btn.dataset.bg);
    });

    // Tool Buttons (Red added)
    els.buttons.yellow.onclick = () => createAnnotation('yellow', 'highlight');
    els.buttons.green.onclick = () => createAnnotation('green', 'highlight');
    els.buttons.blue.onclick = () => createAnnotation('blue', 'highlight');
    els.buttons.red.onclick = () => createAnnotation('red', 'highlight');

    // Underline Buttons
    els.buttons.underlineDefault.onclick = () => createAnnotation(null, 'underline');
    els.buttons.underlineRed.onclick = () => createAnnotation('red', 'underline');
    els.buttons.underlineBlue.onclick = () => createAnnotation('blue', 'underline');
    els.buttons.underlineGreen.onclick = () => createAnnotation('green', 'underline');

    // Strikethrough
    document.getElementById('btn-strikethrough').onclick = () => createAnnotation(null, 'strikethrough');

    els.buttons.note.onclick = () => openCommentDialog();

    // Load Preferences
    const savedTheme = localStorage.getItem('theme') || 'dark';
    const radio = document.querySelector(`input[name="theme"][value="${savedTheme}"]`);
    if (radio) radio.checked = true;
    setTheme(savedTheme);

    const savedBg = localStorage.getItem('bg') || 'solid';
    setBackground(savedBg);

    loadFileList();

    // File Upload (Moved inside init)
    els.fileUpload.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            await fetch(`${API_BASE}/upload`, {
                method: 'POST',
                body: formData
            });
            await loadFileList(); // Refresh list
            alert('File uploaded!');
        } catch (err) {
            console.error(err);
            alert('Upload failed');
        }
    };

    // Minimap & Export Init
    els.minimap = document.getElementById('minimap');
    els.btnExport = document.getElementById('btn-export-json');
    if (els.btnExport) els.btnExport.onclick = exportAnnotations;

    // Welcome Screen Buttons
    if (els.btnWelcomeUpload) {
        els.btnWelcomeUpload.onclick = () => {
            els.fileUpload.click();
        };
    }

    if (els.btnWelcomeRecents) {
        els.btnWelcomeRecents.onclick = () => {
            if (els.sidebar.classList.contains('hidden')) {
                els.sidebar.classList.remove('hidden');
                els.docContent.parentElement.classList.remove('expanded');
            }
            // Maybe highlight/flash the recents list?
            els.fileList.scrollIntoView({ behavior: 'smooth' });
        };
    }
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
}

function setBackground(bgType) {
    // Dynamically remove any class that starts with 'bg-'
    const classes = els.docContent.classList;
    [...classes].forEach(cls => {
        if (cls.startsWith('bg-') && cls !== 'bg-' + bgType) {
            classes.remove(cls);
        }
    });

    // Add selected
    els.docContent.classList.toggle(`bg-${bgType}`, bgType !== 'solid');

    // Update active state
    els.bgButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.bg === bgType);
    });

    localStorage.setItem('bg', bgType);
}

// --- File Management ---
async function loadFileList() {
    const res = await fetch(`${API_BASE}/files`);
    const data = await res.json();
    els.fileList.innerHTML = '';
    data.files.forEach(file => {
        const li = document.createElement('li');
        li.className = 'file-item';

        // Name Span
        const nameSpan = document.createElement('span');
        nameSpan.textContent = file;
        nameSpan.style.flex = '1';
        nameSpan.style.overflow = 'hidden';
        nameSpan.style.textOverflow = 'ellipsis';
        nameSpan.style.whiteSpace = 'nowrap';

        // Delete Button
        const delBtn = document.createElement('button');
        delBtn.className = 'file-delete-btn';
        delBtn.innerHTML = '×';
        delBtn.title = "Remove from Recents";
        delBtn.onclick = (e) => {
            e.stopPropagation();
            removeRecentFile(file);
        };

        li.onclick = () => loadFile(file);

        li.appendChild(nameSpan);
        li.appendChild(delBtn);
        els.fileList.appendChild(li);
    });
}

async function removeRecentFile(filename) {
    if (!confirm(`Remove ${filename} from recent files?`)) return;

    await fetch(`${API_BASE}/recent/${filename}`, {
        method: 'DELETE'
    });

    if (state.currentFile === filename) {
        // Clear view if we deleted the current file
        els.docContent.innerHTML = '';
        els.readerContainer.classList.add('hidden');
        els.welcome.classList.remove('hidden');
        state.currentFile = null;
    }

    loadFileList();
}

// --- Export ---
function exportAnnotations() {
    if (!state.annotations || state.annotations.length === 0) {
        alert("No annotations to export.");
        return;
    }

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state.annotations, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", state.currentFile + ".json");
    document.body.appendChild(downloadAnchorNode); // required for firefox
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
}

// --- Minimap ---
function updateMinimap() {
    const container = els.minimap;
    container.innerHTML = '';

    if (state.annotations.length === 0) {
        container.classList.add('hidden');
        return;
    }

    container.classList.remove('hidden');

    // We rely on the rendered marks to find positions
    // This is expensive if many annotations, but fine for prototype
    const totalHeight = els.docContent.scrollHeight;
    const viewHeight = els.docContent.clientHeight; // Not used for dot pos, but maybe for viewport rect?

    // Group by annotation ID? No, just loop annotations
    state.annotations.forEach(ann => {
        // Find the FIRST mark for this annotation to use as Y pos
        const mark = document.querySelector(`mark[data-id="${ann.id}"]`);
        if (mark) {
            // Calculate percentage
            // offsetTop is relative to offsetParent. 
            // els.docContent is the container. 
            // We need position relative to docContent.

            // Allow for some nesting?
            let top = mark.offsetTop;
            let el = mark.offsetParent;
            while (el && el !== els.docContent) {
                top += el.offsetTop;
                el = el.offsetParent;
            }

            const pct = (top / totalHeight) * 100;

            const dot = document.createElement('div');
            dot.className = `minimap-dot ${ann.color || (ann.type === 'note' ? 'note' : 'yellow')}`;
            dot.style.top = `${pct}%`;
            dot.title = ann.text ? ann.text.substring(0, 50) + "..." : "Note";

            dot.onclick = (e) => {
                e.stopPropagation();
                mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
            };

            container.appendChild(dot);
        }
    });
}

// Hook updateMinimap into loadAnnotations and window resize
window.addEventListener('resize', () => {
    // Debounce ideally
    setTimeout(updateMinimap, 200);
});

// Update loadAnnotations to call updateMinimap
const originalLoadAnnotations = loadAnnotations;
loadAnnotations = async function (filename) {
    await originalLoadAnnotations(filename);
    setTimeout(updateMinimap, 100); // Wait for DOM render?
};


async function loadFile(filename) {
    state.currentFile = filename;

    // Update UI active state
    document.querySelectorAll('.file-item').forEach(el => {
        el.classList.toggle('active', el.textContent === filename);
    });

    const res = await fetch(`${API_BASE}/content/${filename}`);
    const data = await res.json();

    els.docContent.innerHTML = data.content; // Render HTML (raw or from MD)

    els.welcome.classList.add('hidden');
    els.readerContainer.classList.remove('hidden');

    // Load Annotations
    await loadAnnotations(filename);
}

// --- Selection Handling ---
function handleSelection(e) {
    // If we are in the dialog, ignore
    if (!els.commentDialog.classList.contains('hidden')) return;

    const selection = window.getSelection();
    if (selection.toString().length === 0) return;

    // Verify selection is inside doc-content
    if (!els.docContent.contains(selection.anchorNode)) return;

    const range = selection.getRangeAt(0);
    state.tempSelectionRange = range;

    const rect = range.getBoundingClientRect();
    showTooltip(rect.left + rect.width / 2, rect.top);
}

function showTooltip(x, y) {
    els.tooltip.classList.remove('hidden');
    // Position above selection
    // We need to account for scroll
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    els.tooltip.style.left = `${x + scrollX - 50}px`; // Center ish
    els.tooltip.style.top = `${y + scrollY - 60}px`;
}

function hideTooltip() {
    els.tooltip.classList.add('hidden');
    // We do NOT clear tempSelectionRange immediately to allow button clicks
}

// --- Annotation Creation ---
function getXPath(node) {
    // Simple XPath generator for an element within the Doc Content
    if (node.id === 'doc-content') return 'id("doc-content")';
    if (node === document.body) return '//body';

    let relativePath = '';

    // Walk up
    if (node.nodeType === Node.TEXT_NODE) {
        // Find index of this text node among siblings
        let index = 1;
        let sibling = node.previousSibling;
        while (sibling) {
            if (sibling.nodeType === Node.TEXT_NODE) index++;
            sibling = sibling.previousSibling;
        }
        return getXPath(node.parentNode) + '/text()[' + index + ']';
    } else {
        // Element node
        let index = 1;
        let sibling = node.previousElementSibling;
        while (sibling) {
            if (sibling.tagName === node.tagName) index++;
            sibling = sibling.previousElementSibling;
        }
        const tagName = node.tagName.toLowerCase();
        return getXPath(node.parentNode) + '/' + tagName + '[' + index + ']';
    }
}

function resolveXPath(path) {
    const evaluator = new XPathEvaluator();
    const result = evaluator.evaluate(path, document.documentElement, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
    return result.singleNodeValue;
}

async function createAnnotation(color, type, comment = null) {
    const range = state.tempSelectionRange;
    if (!range) return;

    const startNode = range.startContainer;
    const startOffset = range.startOffset;
    const endNode = range.endContainer;
    const endOffset = range.endOffset;

    const annotation = {
        id: crypto.randomUUID(),
        file: state.currentFile,
        xpath_start: getXPath(startNode),
        offset_start: startOffset,
        xpath_end: getXPath(endNode),
        offset_end: endOffset,
        text: range.toString(),
        offset_end: endOffset,
        text: range.toString(),
        color: color,
        type: type || 'highlight', // Default fallback
        comment: comment || ''
    };

    // Optimistic UI: Apply Highlight
    applyHighlightToRange(range, annotation);

    // Persist
    state.annotations.push(annotation);
    await saveAnnotations();

    // Reset
    window.getSelection().removeAllRanges();
    state.tempSelectionRange = null;
    hideTooltip();
}

// Recursive function to wrap text nodes in a range
function wrapRangeInMark(range, annotation) {
    const startNode = range.startContainer;
    const endNode = range.endContainer;

    // Helper to wrap a single text node
    function wrapTextNode(node, start, end) {
        const text = node.nodeValue;
        const before = text.substring(0, start);
        const selected = text.substring(start, end);
        const after = text.substring(end);

        const parent = node.parentNode;

        // Remove original
        parent.removeChild(node);

        if (before) parent.insertBefore(document.createTextNode(before), null); // Actually order matters if we append to parent, but we want to insert where node was.
        // Better:
        // 1. TextNode(before)
        // 2. Mark(selected)
        // 3. TextNode(after)

        // But to keep it simple with insertBefore nextSibling logic, let's just make a fragment or insert one by one.
        const fragment = document.createDocumentFragment();

        if (before) fragment.appendChild(document.createTextNode(before));

        const mark = document.createElement('mark');
        mark.dataset.id = annotation.id;
        mark.textContent = selected;

        if (annotation.type === 'underline') {
            mark.className = 'style-underline';
        } else {
            mark.className = `highlight-${annotation.color}`;
        }

        // Interaction for "Post-it"
        // If it's a mark, we don't necessarily show the post-it YET, we usually append it at the END of the whole block.
        // But for clicking to edit, let's attach event to the mark
        mark.onclick = (e) => {
            e.stopPropagation();
            if (annotation.comment) {
                // Could open dialog to edit
                state.tempSelectionRange = range; // Fake it? No, complex. 
            }
        };

        fragment.appendChild(mark);

        if (after) fragment.appendChild(document.createTextNode(after));

        // Insert fragment where node was
        // We need a reference point. "parent" is correct.
        // But wait, if we removed node, we lost position? No, parent is still there. 
        // We need 'node's next sibling before we removed it? 
        // Actually, let's use replaceChild if possible, but we are replacing 1 with 3.
    }

    // The recursive tree walker approach is best for cross-paragraph
    const walker = document.createTreeWalker(
        range.commonAncestorContainer,
        NodeFilter.SHOW_TEXT,
        {
            acceptNode: function (node) {
                if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        }
    );

    const nodesToWrap = [];
    while (walker.nextNode()) {
        nodesToWrap.push(walker.currentNode);
    }

    // We must handle cases where startNode or endNode are NOT text nodes (rare in generic selection but possible) 
    // Usually browser selection anchors in text nodes for text selection.

    nodesToWrap.forEach(node => {
        let start = 0;
        let end = node.nodeValue.length;

        if (node === startNode) start = range.startOffset;
        if (node === endNode) end = range.endOffset;

        // Skip empty wraps (e.g. if start==end)
        if (start < end) {
            const span = document.createElement('mark');
            if (annotation.type === 'underline') {
                span.className = 'style-underline';
            } else {
                span.className = `highlight-${annotation.color}`;
            }
            span.dataset.id = annotation.id;

            const rangePartial = document.createRange();
            rangePartial.setStart(node, start);
            rangePartial.setEnd(node, end);
            rangePartial.surroundContents(span);
        }
    });
}

function applyHighlightToRange(range, annotation) {
    // Improved wrap which handles block boundaries
    // Note: 'surroundContents' fails on non-contiguous. 
    // We use the tree walker logic inside wrapRangeInMark.
    // However, since we are doing manual DOM manipulation, let's use the safer recursive approach (implemented as wrapRangeInMark logic above).

    // Re-implementation of wrapRangeInMark inline properly
    const nodes = [];

    // Fix: If the selection is entirely within a single text node, the commonAncestor is that text node.
    // TreeWalker(root).nextNode() will return null immediately because it looks for descendants.
    if (range.commonAncestorContainer.nodeType === Node.TEXT_NODE) {
        // Just verify intersection/validity (it must be valid if it's the ancestor)
        nodes.push(range.commonAncestorContainer);
    } else {
        const walker = document.createTreeWalker(
            range.commonAncestorContainer,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (node) {
                    if (range.intersectsNode(node)) return NodeFilter.FILTER_ACCEPT;
                    return NodeFilter.FILTER_REJECT;
                }
            }
        );
        while (walker.nextNode()) nodes.push(walker.currentNode);
    }

    // We process last to first to avoid messing up offsets logic if unnecessary (though strictly text node replacement shouldn't affect previous siblings) 
    // But `surroundContents` splits text nodes.

    // Identifying the LAST wrapped node to append the Post-it marker
    let lastMark = null;

    nodes.forEach(node => {
        const rng = document.createRange();
        rng.selectNode(node); // Default full node

        let start = 0;
        let end = node.nodeValue.length;

        if (node === range.startContainer) start = range.startOffset;
        if (node === range.endContainer) end = range.endOffset;

        if (start < end) {
            rng.setStart(node, start);
            rng.setEnd(node, end);

            const mark = document.createElement('mark');

            if (annotation.type === 'underline') {
                if (annotation.color) {
                    mark.className = `style-underline-${annotation.color}`;
                } else {
                    mark.className = 'style-underline';
                }
            } else if (annotation.type === 'note') {
                mark.className = 'style-note';
            } else if (annotation.type === 'strikethrough') {
                mark.className = 'style-strikethrough';
            } else {
                mark.className = `highlight-${annotation.color}`;
            }

            mark.dataset.id = annotation.id;
            mark.title = annotation.comment;

            // Allow clicking the highlight itself to edit/delete
            mark.onclick = (e) => {
                e.stopPropagation();
                openCommentDialog(annotation.comment, annotation.id);
            };

            try {
                rng.surroundContents(mark);
                lastMark = mark;
            } catch (err) {
                console.warn("Skipping partial node due to complexity", err);
            }
        }
    });

    // If there is a comment, append a Post-it marker to the LAST mark
    if (annotation.comment && lastMark) {
        const postIt = document.createElement('span');
        postIt.className = 'post-it-marker';
        // Pure CSS icon now, no text content needed
        // postIt.title = "Click to edit note"; // Removed native tooltip

        // Create the tooltip element
        const tooltip = document.createElement('span');
        tooltip.className = 'post-it-tooltip';
        tooltip.textContent = annotation.comment;
        postIt.appendChild(tooltip);

        postIt.onclick = (e) => {
            e.stopPropagation();
            openCommentDialog(annotation.comment, annotation.id);
        };
        // Insert inside lastMark (absolute positioning)
        lastMark.appendChild(postIt);
    }

    // Always append a "Delete" marker (hidden by default)
    if (lastMark) {
        // Check if we already added it (rare race case but good practice)
        // Actually, we create new elements on load, so duplicate check not needed if we clear correctly.

        const deleteBtn = document.createElement('span');
        deleteBtn.className = 'delete-marker';
        deleteBtn.textContent = '🗑️';
        deleteBtn.title = "Delete annotation";
        deleteBtn.dataset.forId = annotation.id;

        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            deleteAnnotation(annotation.id);
        };

        // Append as child for absolute positioning
        lastMark.appendChild(deleteBtn);
    }

    // Add Hover Listeners to ALL marks for this annotation
    // This allows hovering any part of the text to reveal the delete button at the end
    const marks = document.querySelectorAll(`mark[data-id="${annotation.id}"]`);
    marks.forEach(m => {
        m.onmouseenter = () => {
            const btn = document.querySelector(`.delete-marker[data-for-id="${annotation.id}"]`);
            if (btn) btn.classList.add('visible');
            // Also keep it visible if hovering the btn itself
        };
        m.onmouseleave = (e) => {
            // We need a small delay or check if moving to the button
            setTimeout(() => {
                const btn = document.querySelector(`.delete-marker[data-for-id="${annotation.id}"]`);
                // If not hovering the button... complex check.
                // Simpler: let CSS handle :hover on the button itself to keep it successfully.
                // But we need to check if mouse is over button.
                if (btn && !btn.matches(':hover')) {
                    btn.classList.remove('visible');
                }
            }, 100);
        };
    });
}

// --- Persistence ---
async function saveAnnotations() {
    await fetch(`${API_BASE}/annotations/${state.currentFile}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.annotations)
    });
}

async function loadAnnotations(filename) {
    const res = await fetch(`${API_BASE}/annotations/${filename}`);
    const data = await res.json();
    state.annotations = data;

    // Apply them
    data.forEach(ann => {
        try {
            const startNode = resolveXPath(ann.xpath_start);
            const endNode = resolveXPath(ann.xpath_end);

            if (startNode && endNode) {
                const range = document.createRange();
                range.setStart(startNode, ann.offset_start);
                range.setEnd(endNode, ann.offset_end);
                applyHighlightToRange(range, ann);
            }
        } catch (e) {
            console.error("Failed to restore annotation", ann, e);
        }
    });
}

// --- Dialogs ---
function openCommentDialog(existingText = '', existingId = null) {
    if (!state.tempSelectionRange && !existingId) return; // Must have selection OR be editing

    state.editingAnnotationId = existingId;
    els.commentDialog.classList.remove('hidden');
    els.commentText.value = existingText;
    els.commentText.focus();

    // Show/Hide Delete Button
    // User prefers fast delete icon, so we hide this redundancy to avoid clutter.
    els.btnDeleteAnnotation.classList.add('hidden');
}

function closeCommentDialog() {
    els.commentDialog.classList.add('hidden');
    state.editingAnnotationId = null;
}

async function saveCommentFromDialog() {
    const text = els.commentText.value;

    if (state.editingAnnotationId) {
        // UPDATE existing
        const annIndex = state.annotations.findIndex(a => a.id === state.editingAnnotationId);
        if (annIndex !== -1) {
            state.annotations[annIndex].comment = text;
            await saveAnnotations();

            // Re-render annotations for this file to reflect changes (lazy way to update UI)
            // Or just alert user. But re-rendering is safer to ensure consistency.
            // Since we don't have a "clear all highlights" easily, let's just reload the file content logic?
            // Actually, we can just update the title of the marks? 
            // Simplest: Reload file content (fast enough locally).
            await loadFile(state.currentFile);
        }
    } else {
        // CREATE new (Note style, no highlight)
        await createAnnotation(null, 'note', text);
    }

    closeCommentDialog();
}

async function deleteAnnotation(id) {
    // Immediate delete, no confirm
    const annIndex = state.annotations.findIndex(a => a.id === id);
    if (annIndex !== -1) {
        state.annotations.splice(annIndex, 1);
        await saveAnnotations();
        await loadFile(state.currentFile);
    }
}

async function deleteAnnotationFromDialog() {
    // Legacy / Backup
    if (!state.editingAnnotationId) return;
    deleteAnnotation(state.editingAnnotationId);
    closeCommentDialog();
}

// Start
init();
