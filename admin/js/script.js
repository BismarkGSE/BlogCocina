const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const DEFAULT_UPLOAD_STATUS = 'Formatos válidos: JPG, PNG, WEBP. Tamaño máximo 5MB.';

const form = document.getElementById('formReceta');
const btnGuardar = document.getElementById('btnGuardar');
const btnCancelEdit = document.getElementById('btnCancelEdit');
const btnAddIngredientGroup = document.getElementById('btnAddIngredientGroup');
const btnAddPaso = document.getElementById('btnAddPaso');
const listaGruposIngredientes = document.getElementById('lista-grupos-ingredientes');
const listaPasos = document.getElementById('lista-pasos');
const imagenInput = document.getElementById('imagen-receta');
const uploadBox = document.querySelector('.upload-box');
const uploadStatus = document.getElementById('upload-status');
const btnLogout = document.getElementById('btnLogout');
const recipesCount = document.getElementById('recipes-count');
const recipesGrid = document.getElementById('recipes-grid');
const recipesEmpty = document.getElementById('recipes-empty');
const btnRefreshRecetas = document.getElementById('btnRefreshRecetas');
const pageTitleHeading = document.querySelector('#nueva-receta h2');
const bulkIngredientsInput = document.getElementById('bulk-ingredients-input');
const btnImportBulkIngredients = document.getElementById('btnImportBulkIngredients');
const btnClearBulkIngredients = document.getElementById('btnClearBulkIngredients');
const bulkStepsInput = document.getElementById('bulk-steps-input');
const btnImportBulkSteps = document.getElementById('btnImportBulkSteps');
const btnClearBulkSteps = document.getElementById('btnClearBulkSteps');

const titleInput = document.getElementById('titulo');
const descriptionInput = document.getElementById('descripcion');
const descriptionPreview = document.getElementById('descripcion-preview');
const descriptionStats = document.getElementById('description-stats');
const descriptionEditor = document.getElementById('description-editor');
const markdownToolbarButtons = Array.from(document.querySelectorAll('[data-md-action]'));
const markdownViewButtons = Array.from(document.querySelectorAll('[data-md-view]'));
const categoryInput = document.getElementById('categoria');
const newCategoryInput = document.getElementById('new-category-name');
const btnAddCategory = document.getElementById('btnAddCategory');
const categoryList = document.getElementById('category-list');
const difficultyInput = document.getElementById('dificultad');
const prepTimeInput = document.getElementById('tiempo-prep');
const cookTimeInput = document.getElementById('tiempo-coccion');

const DEFAULT_CATEGORY_NAME = 'Cenas';
const FALLBACK_CATEGORY_NAMES = ['Cenas', 'Comidas', 'Desayunos', 'Postres', 'Vegana'];

const formMessage = document.createElement('div');
formMessage.id = 'form-message';
formMessage.setAttribute('role', 'status');
formMessage.style.display = 'none';
formMessage.style.padding = '0.9rem 1rem';
formMessage.style.marginBottom = '1.2rem';
formMessage.style.borderRadius = '8px';
formMessage.style.fontSize = '0.95rem';
formMessage.style.fontWeight = '500';
form.insertAdjacentElement('beforebegin', formMessage);

const previewWrapper = document.createElement('div');
previewWrapper.style.display = 'none';
previewWrapper.style.marginTop = '1rem';
previewWrapper.style.border = '1px solid var(--border)';
previewWrapper.style.borderRadius = '10px';
previewWrapper.style.padding = '0.5rem';
previewWrapper.style.background = '#fff';

const previewImage = document.createElement('img');
previewImage.alt = 'Vista previa de la receta';
previewImage.style.width = '100%';
previewImage.style.maxHeight = '260px';
previewImage.style.objectFit = 'cover';
previewImage.style.borderRadius = '8px';
previewWrapper.appendChild(previewImage);
uploadBox.appendChild(previewWrapper);

let messageTimeoutId = null;
let selectedImageFile = null;
let previewObjectUrl = null;
let isLoadingRecipes = false;
let isLoadingCategories = false;
let editingRecipeId = null;
let recipesCache = [];
let categoriesCache = [];

const defaultIngredientPlaceholders = [
    'Ej: 200g de harina de trigo',
    'Ej: 1 cucharadita de sal'
];

const defaultStepPlaceholders = [
    'Describe este paso...',
    'Describe el siguiente paso...'
];

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function sanitizeMarkdownLinkUrl(rawUrl) {
    const candidate = String(rawUrl || '').trim();
    if (!candidate) return '';

    if (candidate.startsWith('/') || candidate.startsWith('#')) {
        return candidate;
    }

    try {
        const parsed = new URL(candidate, window.location.origin);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
            return parsed.href;
        }
    } catch (error) {
        return '';
    }

    return '';
}

function applyInlineMarkdown(rawText) {
    let html = escapeHtml(rawText);

    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (fullMatch, label, url) => {
        const safeUrl = sanitizeMarkdownLinkUrl(url);
        if (!safeUrl) return escapeHtml(label);
        const safeLabel = escapeHtml(label);
        const target = safeUrl.startsWith('http') ? ' target="_blank" rel="noopener noreferrer nofollow"' : '';
        return `<a href="${escapeHtml(safeUrl)}"${target}>${safeLabel}</a>`;
    });

    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    return html;
}

function renderMarkdownToHtml(markdownText, emptyStateHtml = '<p>Escribe la descripcion y aqui veras una vista previa.</p>') {
    const raw = String(markdownText || '').replace(/\r\n/g, '\n').trim();
    if (!raw) {
        return emptyStateHtml;
    }

    const lines = raw.split('\n');
    const blocks = [];
    let paragraphLines = [];
    let listBuffer = null;

    const flushParagraph = () => {
        if (paragraphLines.length === 0) return;
        const content = paragraphLines.map((line) => applyInlineMarkdown(line)).join('<br>');
        blocks.push(`<p>${content}</p>`);
        paragraphLines = [];
    };

    const flushList = () => {
        if (!listBuffer || listBuffer.items.length === 0) return;
        const tag = listBuffer.type === 'ol' ? 'ol' : 'ul';
        const itemsHtml = listBuffer.items.map((item) => `<li>${applyInlineMarkdown(item)}</li>`).join('');
        blocks.push(`<${tag}>${itemsHtml}</${tag}>`);
        listBuffer = null;
    };

    lines.forEach((sourceLine) => {
        const line = String(sourceLine || '').trim();

        if (!line) {
            flushParagraph();
            flushList();
            return;
        }

        const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
        if (headingMatch) {
            flushParagraph();
            flushList();
            const level = Math.min(headingMatch[1].length + 1, 4);
            blocks.push(`<h${level}>${applyInlineMarkdown(headingMatch[2])}</h${level}>`);
            return;
        }

        const quoteMatch = line.match(/^>\s?(.*)$/);
        if (quoteMatch) {
            flushParagraph();
            flushList();
            blocks.push(`<blockquote>${applyInlineMarkdown(quoteMatch[1])}</blockquote>`);
            return;
        }

        const unorderedMatch = line.match(/^[-*+]\s+(.+)$/);
        if (unorderedMatch) {
            flushParagraph();
            if (!listBuffer || listBuffer.type !== 'ul') {
                flushList();
                listBuffer = { type: 'ul', items: [] };
            }
            listBuffer.items.push(unorderedMatch[1]);
            return;
        }

        const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);
        if (orderedMatch) {
            flushParagraph();
            if (!listBuffer || listBuffer.type !== 'ol') {
                flushList();
                listBuffer = { type: 'ol', items: [] };
            }
            listBuffer.items.push(orderedMatch[1]);
            return;
        }

        flushList();
        paragraphLines.push(line);
    });

    flushParagraph();
    flushList();
    return blocks.join('');
}

function markdownToPlainText(rawText) {
    let text = String(rawText || '');
    text = text.replace(/\r/g, '');
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
    text = text.replace(/`([^`]+)`/g, '$1');
    text = text.replace(/^#{1,6}\s+/gm, '');
    text = text.replace(/^>\s?/gm, '');
    text = text.replace(/^\s*[-*+]\s+/gm, '');
    text = text.replace(/^\s*\d+[.)]\s+/gm, '');
    text = text.replace(/(\*\*|__|\*|_|~~)/g, '');
    text = text.replace(/\n{2,}/g, '\n');
    return text.trim();
}

function truncateText(rawText, maxLength = 160) {
    const value = String(rawText || '').trim();
    if (!value || value.length <= maxLength) return value;
    return `${value.slice(0, maxLength - 3).trim()}...`;
}

function countWords(rawText) {
    const normalizedText = String(rawText || '').trim();
    if (!normalizedText) return 0;
    return normalizedText.split(/\s+/).filter(Boolean).length;
}

function updateDescriptionStats() {
    if (!descriptionStats) return;
    const plainText = markdownToPlainText(descriptionInput?.value || '');
    const charactersCount = plainText.length;
    const wordsCount = countWords(plainText);
    descriptionStats.textContent = `${charactersCount} caracteres | ${wordsCount} palabras`;
}

function setDescriptionViewMode(rawMode = 'split') {
    if (!descriptionEditor) return;
    const allowedModes = new Set(['split', 'edit', 'preview']);
    const safeMode = allowedModes.has(rawMode) ? rawMode : 'split';
    descriptionEditor.dataset.viewMode = safeMode;

    markdownViewButtons.forEach((button) => {
        const isActive = button.dataset.mdView === safeMode;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-selected', String(isActive));
    });
}

function updateDescriptionPreview() {
    if (!descriptionPreview) return;
    descriptionPreview.innerHTML = renderMarkdownToHtml(descriptionInput?.value || '');
    updateDescriptionStats();
}

function replaceDescriptionSelection(replacement, cursorOffset = null) {
    if (!descriptionInput) return;

    const start = Number.isInteger(descriptionInput.selectionStart)
        ? descriptionInput.selectionStart
        : descriptionInput.value.length;
    const end = Number.isInteger(descriptionInput.selectionEnd)
        ? descriptionInput.selectionEnd
        : descriptionInput.value.length;

    const before = descriptionInput.value.slice(0, start);
    const after = descriptionInput.value.slice(end);
    descriptionInput.value = `${before}${replacement}${after}`;

    const nextCursor = cursorOffset === null
        ? start + replacement.length
        : start + Math.max(0, cursorOffset);
    descriptionInput.selectionStart = nextCursor;
    descriptionInput.selectionEnd = nextCursor;

    updateDescriptionPreview();
    descriptionInput.focus();
}

function wrapDescriptionSelection(prefix, suffix, placeholder = 'texto') {
    if (!descriptionInput) return;

    const start = Number.isInteger(descriptionInput.selectionStart)
        ? descriptionInput.selectionStart
        : descriptionInput.value.length;
    const end = Number.isInteger(descriptionInput.selectionEnd)
        ? descriptionInput.selectionEnd
        : descriptionInput.value.length;
    const selected = descriptionInput.value.slice(start, end) || placeholder;
    const replacement = `${prefix}${selected}${suffix}`;

    const before = descriptionInput.value.slice(0, start);
    const after = descriptionInput.value.slice(end);
    descriptionInput.value = `${before}${replacement}${after}`;

    if (end > start) {
        const selectionStart = start + prefix.length;
        const selectionEnd = selectionStart + selected.length;
        descriptionInput.selectionStart = selectionStart;
        descriptionInput.selectionEnd = selectionEnd;
    } else {
        const cursor = start + replacement.length;
        descriptionInput.selectionStart = cursor;
        descriptionInput.selectionEnd = cursor;
    }

    updateDescriptionPreview();
    descriptionInput.focus();
}

function normalizeListLine(line) {
    return String(line || '')
        .replace(/^\s*[-*+]\s+/, '')
        .replace(/^\s*\d+[.)]\s+/, '')
        .trim();
}

function formatDescriptionSelectionAsList(type) {
    if (!descriptionInput) return;

    const start = Number.isInteger(descriptionInput.selectionStart)
        ? descriptionInput.selectionStart
        : descriptionInput.value.length;
    const end = Number.isInteger(descriptionInput.selectionEnd)
        ? descriptionInput.selectionEnd
        : descriptionInput.value.length;
    const selected = descriptionInput.value.slice(start, end).trim();

    const baseLines = selected
        ? selected.split(/\r?\n/).map((line) => normalizeListLine(line)).filter(Boolean)
        : ['Primer elemento', 'Segundo elemento'];

    const listLines = baseLines.map((line, idx) => (
        type === 'ol' ? `${idx + 1}. ${line}` : `- ${line}`
    ));

    const replacement = selected
        ? listLines.join('\n')
        : `${listLines.join('\n')}\n`;

    replaceDescriptionSelection(replacement);
}

function insertHeadingInDescription() {
    if (!descriptionInput) return;

    const start = Number.isInteger(descriptionInput.selectionStart)
        ? descriptionInput.selectionStart
        : descriptionInput.value.length;
    const end = Number.isInteger(descriptionInput.selectionEnd)
        ? descriptionInput.selectionEnd
        : descriptionInput.value.length;
    const selected = descriptionInput.value.slice(start, end).trim();
    const headingText = selected || 'Subtitulo';

    replaceDescriptionSelection(`### ${headingText}`);
}

function insertLinkInDescription() {
    if (!descriptionInput) return;

    const start = Number.isInteger(descriptionInput.selectionStart)
        ? descriptionInput.selectionStart
        : descriptionInput.value.length;
    const end = Number.isInteger(descriptionInput.selectionEnd)
        ? descriptionInput.selectionEnd
        : descriptionInput.value.length;
    const selected = descriptionInput.value.slice(start, end).trim() || 'texto enlace';
    const template = `[${selected}](https://)`;

    const before = descriptionInput.value.slice(0, start);
    const after = descriptionInput.value.slice(end);
    descriptionInput.value = `${before}${template}${after}`;

    const urlStart = start + selected.length + 3;
    const urlEnd = urlStart + 'https://'.length;
    descriptionInput.selectionStart = urlStart;
    descriptionInput.selectionEnd = urlEnd;

    updateDescriptionPreview();
    descriptionInput.focus();
}

function applyMarkdownToolbarAction(action) {
    switch (action) {
        case 'bold':
            wrapDescriptionSelection('**', '**', 'texto');
            break;
        case 'italic':
            wrapDescriptionSelection('*', '*', 'texto');
            break;
        case 'h3':
            insertHeadingInDescription();
            break;
        case 'ul':
            formatDescriptionSelectionAsList('ul');
            break;
        case 'ol':
            formatDescriptionSelectionAsList('ol');
            break;
        case 'link':
            insertLinkInDescription();
            break;
        case 'linebreak':
            replaceDescriptionSelection('\n\n');
            break;
        default:
            break;
    }
}

function updateSingleStepPreview(stepRow) {
    if (!stepRow) return;
    const stepTextarea = stepRow.querySelector('.step-textarea');
    const preview = stepRow.querySelector('.step-markdown-preview');
    if (!stepTextarea || !preview) return;

    preview.innerHTML = renderMarkdownToHtml(
        stepTextarea.value || '',
        '<p>Escribe el paso y aqui veras la vista previa.</p>'
    );
}

function updateAllStepPreviews() {
    Array.from(listaPasos.querySelectorAll('.step-row')).forEach((stepRow) => {
        updateSingleStepPreview(stepRow);
    });
}

function replaceStepSelection(stepTextarea, replacement, cursorOffset = null) {
    if (!stepTextarea) return;

    const start = Number.isInteger(stepTextarea.selectionStart)
        ? stepTextarea.selectionStart
        : stepTextarea.value.length;
    const end = Number.isInteger(stepTextarea.selectionEnd)
        ? stepTextarea.selectionEnd
        : stepTextarea.value.length;

    const before = stepTextarea.value.slice(0, start);
    const after = stepTextarea.value.slice(end);
    stepTextarea.value = `${before}${replacement}${after}`;

    const nextCursor = cursorOffset === null
        ? start + replacement.length
        : start + Math.max(0, cursorOffset);
    stepTextarea.selectionStart = nextCursor;
    stepTextarea.selectionEnd = nextCursor;
}

function wrapStepSelection(stepTextarea, prefix, suffix, placeholder = 'paso') {
    if (!stepTextarea) return;

    const start = Number.isInteger(stepTextarea.selectionStart)
        ? stepTextarea.selectionStart
        : stepTextarea.value.length;
    const end = Number.isInteger(stepTextarea.selectionEnd)
        ? stepTextarea.selectionEnd
        : stepTextarea.value.length;
    const selected = stepTextarea.value.slice(start, end) || placeholder;
    const replacement = `${prefix}${selected}${suffix}`;

    const before = stepTextarea.value.slice(0, start);
    const after = stepTextarea.value.slice(end);
    stepTextarea.value = `${before}${replacement}${after}`;

    if (end > start) {
        const selectionStart = start + prefix.length;
        const selectionEnd = selectionStart + selected.length;
        stepTextarea.selectionStart = selectionStart;
        stepTextarea.selectionEnd = selectionEnd;
    } else {
        const cursor = start + replacement.length;
        stepTextarea.selectionStart = cursor;
        stepTextarea.selectionEnd = cursor;
    }
}

function formatStepSelectionAsList(stepTextarea, type) {
    if (!stepTextarea) return;

    const start = Number.isInteger(stepTextarea.selectionStart)
        ? stepTextarea.selectionStart
        : stepTextarea.value.length;
    const end = Number.isInteger(stepTextarea.selectionEnd)
        ? stepTextarea.selectionEnd
        : stepTextarea.value.length;
    const selected = stepTextarea.value.slice(start, end).trim();

    const baseLines = selected
        ? selected.split(/\r?\n/).map((line) => normalizeListLine(line)).filter(Boolean)
        : ['Primer punto', 'Segundo punto'];

    const listLines = baseLines.map((line, idx) => (
        type === 'ol' ? `${idx + 1}. ${line}` : `- ${line}`
    ));

    const replacement = selected
        ? listLines.join('\n')
        : `${listLines.join('\n')}\n`;

    replaceStepSelection(stepTextarea, replacement);
}

function insertStepLink(stepTextarea) {
    if (!stepTextarea) return;

    const start = Number.isInteger(stepTextarea.selectionStart)
        ? stepTextarea.selectionStart
        : stepTextarea.value.length;
    const end = Number.isInteger(stepTextarea.selectionEnd)
        ? stepTextarea.selectionEnd
        : stepTextarea.value.length;
    const selected = stepTextarea.value.slice(start, end).trim() || 'texto enlace';
    const template = `[${selected}](https://)`;

    const before = stepTextarea.value.slice(0, start);
    const after = stepTextarea.value.slice(end);
    stepTextarea.value = `${before}${template}${after}`;

    const urlStart = start + selected.length + 3;
    const urlEnd = urlStart + 'https://'.length;
    stepTextarea.selectionStart = urlStart;
    stepTextarea.selectionEnd = urlEnd;
}

function applyStepMarkdownToolbarAction(stepRow, action) {
    if (!stepRow) return;
    const stepTextarea = stepRow.querySelector('.step-textarea');
    if (!stepTextarea) return;

    switch (action) {
        case 'bold':
            wrapStepSelection(stepTextarea, '**', '**', 'paso');
            break;
        case 'italic':
            wrapStepSelection(stepTextarea, '*', '*', 'paso');
            break;
        case 'ul':
            formatStepSelectionAsList(stepTextarea, 'ul');
            break;
        case 'ol':
            formatStepSelectionAsList(stepTextarea, 'ol');
            break;
        case 'link':
            insertStepLink(stepTextarea);
            break;
        case 'linebreak':
            replaceStepSelection(stepTextarea, '\n\n');
            break;
        default:
            return;
    }

    updateSingleStepPreview(stepRow);
    stepTextarea.focus();
}

function getNormalizedInstructionGroupsFromRecipe(recipe) {
    if (!Array.isArray(recipe?.instructionGroups)) return [];

    return recipe.instructionGroups.map((group) => {
        if (!group) return null;

        // Compatibilidad defensiva con formatos legacy.
        if (typeof group === 'string') {
            const value = group.trim();
            return value ? { groupName: '', steps: [value] } : null;
        }

        if (Array.isArray(group)) {
            const steps = group.map((step) => String(step || '').trim()).filter(Boolean);
            return steps.length > 0 ? { groupName: '', steps } : null;
        }

        const groupName = typeof group.groupName === 'string' ? group.groupName.trim() : '';
        const rawSteps = Array.isArray(group.steps)
            ? group.steps
            : (Array.isArray(group.items) ? group.items : []);
        const steps = rawSteps.map((step) => String(step || '').trim()).filter(Boolean);

        if (steps.length === 0) return null;
        return { groupName, steps };
    }).filter(Boolean);
}

function flattenRecipeSteps(recipe) {
    const groupedSteps = getNormalizedInstructionGroupsFromRecipe(recipe);
    if (groupedSteps.length > 0) {
        return groupedSteps.flatMap((group) =>
            group.steps.map((step) => ({ groupName: group.groupName || '', step }))
        );
    }

    const flatInstructions = Array.isArray(recipe?.instructions)
        ? recipe.instructions.map((step) => String(step || '').trim()).filter(Boolean)
        : [];
    return flatInstructions.map((step) => ({ groupName: '', step }));
}

function countRecipeSteps(recipe) {
    const flatInstructions = Array.isArray(recipe?.instructions)
        ? recipe.instructions.filter(Boolean)
        : [];
    if (flatInstructions.length > 0) {
        return flatInstructions.length;
    }

    return getNormalizedInstructionGroupsFromRecipe(recipe)
        .reduce((total, group) => total + group.steps.length, 0);
}

function collectCurrentIngredientGroupNames() {
    const seen = new Set();
    return Array.from(listaGruposIngredientes.querySelectorAll('.group-name-input'))
        .map((input) => input.value.trim())
        .filter((groupName) => {
            if (!groupName || seen.has(groupName)) return false;
            seen.add(groupName);
            return true;
        });
}

function stripIngredientPrefix(rawLine) {
    let line = String(rawLine || '').trim();
    line = line.replace(/^[-*\u2022]\s+/, '');
    line = line.replace(/^\d+[.)]\s+/, '');
    line = line.replace(/^[\u2013\u2014]\s+/, '');
    return line.trim();
}

function extractIngredientGroupName(rawLine) {
    const line = String(rawLine || '').trim();
    if (!line) return '';

    const bracketMatch = line.match(/^\[(.+)\]$/);
    if (bracketMatch && bracketMatch[1]) {
        return bracketMatch[1].trim();
    }

    if (line.endsWith(':')) {
        const groupName = line.slice(0, -1).trim();
        if (groupName && !/^\d+$/.test(groupName)) {
            return groupName;
        }
    }

    return '';
}

function parseBulkIngredients(rawText) {
    const lines = String(rawText || '').split(/\r?\n/);
    const groupsMap = new Map();
    const orderedKeys = [];
    let currentGroupName = '';

    const ensureGroup = (groupName) => {
        const safeGroupName = String(groupName || '').trim();
        const key = safeGroupName || '__general__';
        if (!groupsMap.has(key)) {
            groupsMap.set(key, { groupName: safeGroupName, items: [] });
            orderedKeys.push(key);
        }
        return groupsMap.get(key);
    };

    lines.forEach((rawLine) => {
        const line = String(rawLine || '').trim();
        if (!line) return;

        const detectedGroupName = extractIngredientGroupName(line);
        if (detectedGroupName) {
            currentGroupName = detectedGroupName;
            ensureGroup(currentGroupName);
            return;
        }

        const normalizedItem = stripIngredientPrefix(line);
        if (!normalizedItem) return;

        const targetGroup = ensureGroup(currentGroupName);
        targetGroup.items.push(normalizedItem);
    });

    return orderedKeys
        .map((key) => groupsMap.get(key))
        .filter((group) => Array.isArray(group.items) && group.items.length > 0);
}

function importIngredientsFromBulkInput() {
    const parsedGroups = parseBulkIngredients(bulkIngredientsInput?.value || '');
    if (parsedGroups.length === 0) {
        showFormMessage('No se detectaron ingredientes válidos en el texto pegado.');
        return;
    }

    listaGruposIngredientes.innerHTML = '';
    parsedGroups.forEach((group) => {
        addIngredientGroup(group.groupName, group.items);
    });
    ensureMinimumRows();
    refreshStepGroupSelectOptions();

    const totalItems = parsedGroups.reduce((sum, group) => sum + group.items.length, 0);
    showFormMessage(
        `Ingredientes importados: ${totalItems} en ${parsedGroups.length} grupo(s).`,
        'success',
        3200
    );
}

function stripStepPrefix(rawLine) {
    let line = String(rawLine || '').trim();
    line = line.replace(/^[-*\u2022]\s+/, '');
    line = line.replace(/^\d+[.)]\s+/, '');
    line = line.replace(/^[\u2013\u2014]\s+/, '');
    return line.trim();
}

function parseBulkSteps(rawText) {
    const lines = String(rawText || '').split(/\r?\n/);
    const parsedSteps = [];
    let currentGroupName = '';

    lines.forEach((rawLine) => {
        const line = String(rawLine || '').trim();
        if (!line) return;

        const detectedGroupName = extractIngredientGroupName(line);
        if (detectedGroupName) {
            currentGroupName = detectedGroupName;
            return;
        }

        const normalizedStep = stripStepPrefix(line);
        if (!normalizedStep) return;

        parsedSteps.push({
            groupName: currentGroupName,
            step: normalizedStep
        });
    });

    return parsedSteps;
}

function importStepsFromBulkInput() {
    const parsedSteps = parseBulkSteps(bulkStepsInput?.value || '');
    if (parsedSteps.length === 0) {
        showFormMessage('No se detectaron pasos válidos en el texto pegado.');
        return;
    }

    listaPasos.innerHTML = '';
    parsedSteps.forEach((entry) => {
        addStep(entry.step, entry.groupName);
    });

    ensureMinimumRows();
    refreshStepGroupSelectOptions();
    updateStepIndexes();

    const groupsUsed = new Set(
        parsedSteps.map((entry) => String(entry.groupName || '').trim()).filter(Boolean)
    );

    const groupSuffix = groupsUsed.size > 0 ? ` en ${groupsUsed.size} grupo(s)` : '';
    showFormMessage(
        `Pasos importados: ${parsedSteps.length}${groupSuffix}.`,
        'success',
        3200
    );
}

function refreshStepGroupSelectOptions() {
    const ingredientGroupNames = collectCurrentIngredientGroupNames();
    const stepGroupSelects = Array.from(listaPasos.querySelectorAll('.step-group-select'));

    stepGroupSelects.forEach((selectEl) => {
        const previousValue = String(selectEl.value || '').trim();
        selectEl.innerHTML = '';

        const baseOptions = [''].concat(ingredientGroupNames);
        if (previousValue && !baseOptions.includes(previousValue)) {
            baseOptions.push(previousValue);
        }

        baseOptions.forEach((optionValue) => {
            const option = document.createElement('option');
            option.value = optionValue;
            option.textContent = optionValue || 'General (sin grupo)';
            selectEl.appendChild(option);
        });

        selectEl.value = previousValue;
        if (selectEl.value !== previousValue) {
            selectEl.value = '';
        }
    });
}

function showFormMessage(message, type = 'error', timeoutMs = 5000) {
    clearTimeout(messageTimeoutId);
    formMessage.textContent = message;
    formMessage.style.display = 'block';

    if (type === 'success') {
        formMessage.style.background = '#EAF9F0';
        formMessage.style.color = '#1E8449';
        formMessage.style.border = '1px solid #B7E8CC';
    } else {
        formMessage.style.background = '#FDEDEC';
        formMessage.style.color = '#C0392B';
        formMessage.style.border = '1px solid #F5C6CB';
    }

    if (timeoutMs > 0) {
        messageTimeoutId = window.setTimeout(() => {
            formMessage.style.display = 'none';
        }, timeoutMs);
    }
}

function hideFormMessage() {
    clearTimeout(messageTimeoutId);
    formMessage.style.display = 'none';
}

function formatDate(dateValue) {
    if (!dateValue) return 'Fecha no disponible';
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return 'Fecha no disponible';
    return parsed.toLocaleString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function createMetaChip(text) {
    const chip = document.createElement('span');
    chip.className = 'recipe-chip';
    chip.textContent = text;
    return chip;
}

function toPrettySlug(slugValue) {
    if (!slugValue) return '';
    return slugValue
        .split('-')
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : part))
        .join('-');
}

function removeTemporarySelectOptions(selectEl) {
    Array.from(selectEl.querySelectorAll('option[data-temp-option="true"]')).forEach((option) => {
        option.remove();
    });
}

function setSelectValueWithFallback(selectEl, desiredValue, fallbackValue) {
    const normalizedValue = String(desiredValue || '').trim();
    const normalizedFallback = String(fallbackValue || '').trim();
    removeTemporarySelectOptions(selectEl);

    if (normalizedValue) {
        const hasExistingOption = Array.from(selectEl.options).some((option) => option.value === normalizedValue);
        if (!hasExistingOption) {
            const extraOption = document.createElement('option');
            extraOption.value = normalizedValue;
            extraOption.textContent = normalizedValue;
            extraOption.dataset.tempOption = 'true';
            selectEl.appendChild(extraOption);
        }
        selectEl.value = normalizedValue;
        return;
    }

    if (normalizedFallback) {
        const hasFallbackOption = Array.from(selectEl.options).some((option) => option.value === normalizedFallback);
        if (hasFallbackOption) {
            selectEl.value = normalizedFallback;
            return;
        }
    }

    if (selectEl.options.length > 0) {
        selectEl.selectedIndex = 0;
        return;
    }

    selectEl.value = '';
}

function normalizeCategoryName(rawValue) {
    return String(rawValue || '')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeCategoryKey(rawValue) {
    return normalizeCategoryName(rawValue)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function setFallbackCategoriesCache() {
    categoriesCache = FALLBACK_CATEGORY_NAMES.map((categoryName) => ({
        _id: '',
        name: categoryName
    }));
}

function getRecipesCountByCategoryName(categoryName) {
    const targetKey = normalizeCategoryKey(categoryName);
    if (!targetKey) return 0;

    return recipesCache.reduce((total, recipe) => {
        if (normalizeCategoryKey(recipe?.category) !== targetKey) {
            return total;
        }
        return total + 1;
    }, 0);
}

function renderCategorySelectOptions(desiredValue = '', fallbackValue = DEFAULT_CATEGORY_NAME) {
    if (!categoryInput) return;

    const currentDesiredValue = normalizeCategoryName(desiredValue);
    categoryInput.innerHTML = '';

    const uniqueCategoryNames = Array.from(new Set(
        (Array.isArray(categoriesCache) ? categoriesCache : [])
            .map((category) => normalizeCategoryName(category?.name))
            .filter(Boolean)
    ));

    uniqueCategoryNames.forEach((categoryName) => {
        const option = document.createElement('option');
        option.value = categoryName;
        option.textContent = categoryName;
        categoryInput.appendChild(option);
    });

    setSelectValueWithFallback(categoryInput, currentDesiredValue, fallbackValue);
}

function renderCategoryManagementList() {
    if (!categoryList) return;

    categoryList.innerHTML = '';
    const safeCategories = Array.isArray(categoriesCache)
        ? categoriesCache.filter((category) => normalizeCategoryName(category?.name))
        : [];

    if (safeCategories.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'category-list-empty';
        emptyState.textContent = 'No hay categorias creadas.';
        categoryList.appendChild(emptyState);
        return;
    }

    safeCategories.forEach((category) => {
        const categoryName = normalizeCategoryName(category?.name);
        const categoryId = String(category?._id || '');
        const usageCount = getRecipesCountByCategoryName(categoryName);

        const item = document.createElement('div');
        item.className = 'category-list-item';

        const labelWrapper = document.createElement('div');
        labelWrapper.className = 'category-list-label';

        const nameEl = document.createElement('span');
        nameEl.className = 'category-list-name';
        nameEl.textContent = categoryName;
        labelWrapper.appendChild(nameEl);

        const usageEl = document.createElement('span');
        usageEl.className = 'category-list-meta';
        usageEl.textContent = `${usageCount} receta(s)`;
        labelWrapper.appendChild(usageEl);

        const actionsWrapper = document.createElement('div');
        actionsWrapper.className = 'category-list-actions';

        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'btn-edit-category';
        editButton.textContent = 'Editar';
        editButton.dataset.categoryId = categoryId;
        editButton.dataset.categoryName = categoryName;

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'btn-delete-category';
        deleteButton.textContent = 'Eliminar';
        deleteButton.dataset.categoryId = categoryId;
        deleteButton.dataset.categoryName = categoryName;
        if (!categoryId) {
            editButton.disabled = true;
            deleteButton.disabled = true;
            editButton.title = 'No disponible hasta conectar con la base de datos.';
            deleteButton.title = 'No disponible hasta conectar con la base de datos.';
        }
        if (usageCount > 0) {
            deleteButton.disabled = true;
            deleteButton.title = 'No se puede eliminar una categoria en uso.';
        }

        actionsWrapper.appendChild(editButton);
        actionsWrapper.appendChild(deleteButton);
        item.appendChild(labelWrapper);
        item.appendChild(actionsWrapper);
        categoryList.appendChild(item);
    });
}

async function loadAdminCategories(showError = true, options = {}) {
    if (isLoadingCategories) return;
    isLoadingCategories = true;

    const preserveCurrentSelection = options?.preserveCurrentSelection !== false;
    const preferredValue = normalizeCategoryName(options?.preferredValue || '');
    const currentSelection = normalizeCategoryName(categoryInput?.value || '');

    try {
        const response = await fetch('/api/admin/categories', { cache: 'no-store' });

        if (response.status === 401) {
            window.location.replace('/login');
            return;
        }

        if (response.status === 404) {
            throw new Error('Categorias no disponibles en el servidor actual. Reinicia el contenedor web.');
        }

        if (!response.ok) {
            throw new Error('No se pudieron cargar las categorias');
        }

        const payload = await response.json();
        categoriesCache = Array.isArray(payload)
            ? payload.map((category) => ({
                _id: String(category?._id || ''),
                name: normalizeCategoryName(category?.name || '')
            })).filter((category) => category.name.length > 0)
            : [];

        if (categoriesCache.length === 0) {
            setFallbackCategoriesCache();
        }

        categoriesCache.sort((left, right) => (
            left.name.localeCompare(right.name, 'es', { sensitivity: 'base' })
        ));

        const desiredCategory = preferredValue || (preserveCurrentSelection ? currentSelection : '');
        renderCategorySelectOptions(desiredCategory, DEFAULT_CATEGORY_NAME);
        renderCategoryManagementList();
    } catch (error) {
        console.error('Error cargando categorias:', error);
        if (showError) {
            showFormMessage('No se pudieron cargar las categorias.');
        }
        setFallbackCategoriesCache();
        renderCategorySelectOptions(currentSelection, DEFAULT_CATEGORY_NAME);
        renderCategoryManagementList();
    } finally {
        isLoadingCategories = false;
    }
}

async function createCategoryFromInput() {
    if (!btnAddCategory || !newCategoryInput) return;

    const categoryName = normalizeCategoryName(newCategoryInput.value);
    if (!categoryName) {
        showFormMessage('Escribe un nombre de categoria.');
        newCategoryInput.focus();
        return;
    }

    const originalButtonText = btnAddCategory.textContent;
    btnAddCategory.disabled = true;
    btnAddCategory.textContent = 'Guardando...';

    try {
        const response = await fetch('/api/admin/categories', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: categoryName })
        });

        let payload = null;
        try {
            payload = await response.json();
        } catch (jsonError) {
            payload = null;
        }

        if (response.status === 401) {
            window.location.replace('/login');
            return;
        }

        if (response.status === 404) {
            showFormMessage('El servidor no tiene aun el endpoint de categorias. Reinicia el contenedor web.');
            return;
        }

        if (!response.ok) {
            showFormMessage(payload?.error || 'No se pudo crear la categoria.');
            return;
        }

        newCategoryInput.value = '';
        const preferredCategoryName = normalizeCategoryName(payload?.category?.name || categoryName);
        showFormMessage(
            payload?.created ? 'Categoria creada con exito.' : 'La categoria ya existia.',
            'success',
            3500
        );
        await loadAdminCategories(false, {
            preserveCurrentSelection: true,
            preferredValue: preferredCategoryName
        });
    } catch (error) {
        console.error('Error creando categoria:', error);
        showFormMessage('Hubo un error de conexion al crear la categoria.');
    } finally {
        btnAddCategory.disabled = false;
        btnAddCategory.textContent = originalButtonText;
    }
}

async function deleteCategory(categoryId, categoryName) {
    const normalizedCategoryId = String(categoryId || '').trim();
    const normalizedCategoryName = normalizeCategoryName(categoryName);
    if (!normalizedCategoryId) {
        showFormMessage('No se pudo identificar la categoria a eliminar.');
        return;
    }

    const confirmed = window.confirm(
        `Se eliminara la categoria "${normalizedCategoryName}". Deseas continuar?`
    );
    if (!confirmed) return;

    try {
        const response = await fetch(`/api/admin/categories/${encodeURIComponent(normalizedCategoryId)}`, {
            method: 'DELETE'
        });

        let payload = null;
        try {
            payload = await response.json();
        } catch (jsonError) {
            payload = null;
        }

        if (response.status === 401) {
            window.location.replace('/login');
            return;
        }

        if (response.status === 404) {
            showFormMessage('El servidor no tiene aun el endpoint de categorias. Reinicia el contenedor web.');
            return;
        }

        if (!response.ok) {
            showFormMessage(payload?.error || 'No se pudo eliminar la categoria.');
            return;
        }

        showFormMessage('Categoria eliminada con exito.', 'success', 3500);
        const currentCategoryKey = normalizeCategoryKey(categoryInput?.value || '');
        const deletedCategoryKey = normalizeCategoryKey(normalizedCategoryName);
        const shouldPreserveSelection = Boolean(currentCategoryKey) && currentCategoryKey !== deletedCategoryKey;
        await loadAdminCategories(false, { preserveCurrentSelection: shouldPreserveSelection });
    } catch (error) {
        console.error('Error eliminando categoria:', error);
        showFormMessage('Hubo un error de conexion al eliminar la categoria.');
    }
}

async function renameCategory(categoryId, currentName) {
    const normalizedCategoryId = String(categoryId || '').trim();
    const normalizedCurrentName = normalizeCategoryName(currentName);
    if (!normalizedCategoryId) {
        showFormMessage('No se pudo identificar la categoria a editar.');
        return;
    }

    const requestedName = window.prompt('Nuevo nombre para la categoria:', normalizedCurrentName);
    if (requestedName === null) return;

    const normalizedRequestedName = normalizeCategoryName(requestedName);
    if (!normalizedRequestedName) {
        showFormMessage('El nombre de la categoria no puede estar vacio.');
        return;
    }

    try {
        const response = await fetch(`/api/admin/categories/${encodeURIComponent(normalizedCategoryId)}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name: normalizedRequestedName })
        });

        let payload = null;
        try {
            payload = await response.json();
        } catch (jsonError) {
            payload = null;
        }

        if (response.status === 401) {
            window.location.replace('/login');
            return;
        }

        if (response.status === 404) {
            showFormMessage('El servidor no tiene aun el endpoint de categorias. Reinicia el contenedor web.');
            return;
        }

        if (!response.ok) {
            showFormMessage(payload?.error || 'No se pudo actualizar la categoria.');
            return;
        }

        const updatedRecipes = Number(payload?.updatedRecipes || 0);
        if (updatedRecipes > 0) {
            showFormMessage(
                `Categoria actualizada. ${updatedRecipes} receta(s) tambien fueron actualizadas.`,
                'success',
                4500
            );
        } else {
            showFormMessage('Categoria actualizada con exito.', 'success', 3500);
        }

        await loadAdminRecipes(false);
        await loadAdminCategories(false, {
            preserveCurrentSelection: true,
            preferredValue: normalizedRequestedName
        });
    } catch (error) {
        console.error('Error renombrando categoria:', error);
        showFormMessage('Hubo un error de conexion al actualizar la categoria.');
    }
}

function createRecipeCard(recipe) {
    const card = document.createElement('article');
    card.className = 'recipe-admin-card';

    if (recipe.imageUrl) {
        const image = document.createElement('img');
        image.className = 'recipe-admin-image';
        image.src = recipe.imageUrl;
        image.alt = recipe.title || 'Imagen de receta';
        card.appendChild(image);
    }

    const content = document.createElement('div');
    content.className = 'recipe-admin-content';

    const title = document.createElement('h4');
    title.className = 'recipe-admin-title';
    title.textContent = recipe.title || 'Receta sin título';
    content.appendChild(title);

    const meta = document.createElement('div');
    meta.className = 'recipe-admin-meta';
    meta.appendChild(createMetaChip(recipe.category || 'Sin categoría'));
    meta.appendChild(createMetaChip(recipe.difficulty || 'Dificultad no definida'));
    if (recipe.prepTime) {
        meta.appendChild(createMetaChip(`Preparación: ${recipe.prepTime}`));
    }
    content.appendChild(meta);

    const extra = document.createElement('div');
    extra.className = 'recipe-admin-extra';

    const ingredientsCount = Array.isArray(recipe.ingredients)
        ? recipe.ingredients.reduce((total, group) => {
            if (!group) return total;
            if (typeof group === 'string') return total + 1;
            if (!Array.isArray(group.items)) return total;
            return total + group.items.filter(Boolean).length;
        }, 0)
        : 0;
    const instructionsCount = countRecipeSteps(recipe);

    const descriptionLine = document.createElement('span');
    descriptionLine.textContent = truncateText(
        markdownToPlainText(recipe.description) || 'Sin descripción',
        150
    );
    extra.appendChild(descriptionLine);

    const statsLine = document.createElement('span');
    statsLine.textContent = `Ingredientes: ${ingredientsCount} | Pasos: ${instructionsCount}`;
    extra.appendChild(statsLine);

    const dateLine = document.createElement('span');
    dateLine.textContent = `Creada: ${formatDate(recipe.createdAt)}`;
    extra.appendChild(dateLine);

    const actions = document.createElement('div');
    actions.className = 'recipe-admin-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn-admin-action btn-admin-edit btn-edit-recipe';
    editBtn.dataset.recipeId = recipe._id;
    editBtn.textContent = 'Editar';
    actions.appendChild(editBtn);

    if (recipe.slug) {
        const viewLink = document.createElement('a');
        viewLink.className = 'btn-admin-action';
        viewLink.href = `/recetas/${toPrettySlug(recipe.slug)}`;
        viewLink.textContent = 'Ver';
        actions.appendChild(viewLink);
    }

    content.appendChild(extra);
    content.appendChild(actions);
    card.appendChild(content);

    return card;
}

function renderAdminRecipes(recipes) {
    const safeRecipes = Array.isArray(recipes) ? recipes : [];
    recipesCount.textContent = String(safeRecipes.length);

    recipesGrid.innerHTML = '';

    if (safeRecipes.length === 0) {
        recipesEmpty.style.display = 'block';
        recipesEmpty.textContent = 'Todavía no hay recetas publicadas.';
        return;
    }

    recipesEmpty.style.display = 'none';
    safeRecipes.forEach((recipe) => {
        recipesGrid.appendChild(createRecipeCard(recipe));
    });
}

async function loadAdminRecipes(showError = true) {
    if (isLoadingRecipes) return;
    isLoadingRecipes = true;
    btnRefreshRecetas.disabled = true;
    btnRefreshRecetas.textContent = 'Actualizando...';

    try {
        const response = await fetch('/api/recetas', { cache: 'no-store' });

        if (response.status === 401) {
            window.location.replace('/login');
            return;
        }

        if (!response.ok) {
            throw new Error('No se pudieron cargar las recetas');
        }

        const recipes = await response.json();
        recipesCache = Array.isArray(recipes) ? recipes : [];
        renderAdminRecipes(recipesCache);
        renderCategoryManagementList();
    } catch (error) {
        console.error('Error cargando recetas:', error);
        if (showError) {
            showFormMessage('No se pudieron cargar las recetas guardadas.');
        }
        recipesEmpty.style.display = 'block';
        recipesEmpty.textContent = 'Error al cargar recetas.';
        renderCategoryManagementList();
    } finally {
        isLoadingRecipes = false;
        btnRefreshRecetas.disabled = false;
        btnRefreshRecetas.textContent = 'Actualizar';
    }
}

function findRecipeById(recipeId) {
    if (!recipeId) return null;
    return recipesCache.find((recipe) => recipe && recipe._id === recipeId) || null;
}

function renderExistingImagePreview(imageUrl) {
    clearImagePreview();
    if (!imageUrl) return;
    previewImage.src = imageUrl;
    previewWrapper.style.display = 'block';
}

function enterCreateMode() {
    editingRecipeId = null;
    pageTitleHeading.textContent = 'Crear Nueva Receta';
    btnGuardar.textContent = 'Publicar Receta';
    btnCancelEdit.style.display = 'none';
    setSelectValueWithFallback(categoryInput, '', DEFAULT_CATEGORY_NAME);
    setSelectValueWithFallback(difficultyInput, '', 'Media');
    updateDescriptionPreview();
}

function enterEditMode(recipe) {
    editingRecipeId = recipe._id;
    pageTitleHeading.textContent = 'Editar Receta';
    btnGuardar.textContent = 'Guardar Cambios';
    btnCancelEdit.style.display = 'block';

    titleInput.value = recipe.title || '';
    descriptionInput.value = recipe.description || '';
    updateDescriptionPreview();
    setSelectValueWithFallback(categoryInput, recipe.category, DEFAULT_CATEGORY_NAME);
    setSelectValueWithFallback(difficultyInput, recipe.difficulty, 'Media');
    prepTimeInput.value = recipe.prepTime || '';
    cookTimeInput.value = recipe.cookTime || '';
    if (bulkIngredientsInput) {
        bulkIngredientsInput.value = '';
    }
    if (bulkStepsInput) {
        bulkStepsInput.value = '';
    }

    listaGruposIngredientes.innerHTML = '';
    const recipeIngredients = Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0
        ? recipe.ingredients
        : [{ groupName: '', items: ['', ''] }];
    recipeIngredients.forEach((group) => {
        const groupNode = createIngredientGroupNode(group.groupName, group.items);
        listaGruposIngredientes.appendChild(groupNode);
    });
    refreshStepGroupSelectOptions();

    listaPasos.innerHTML = '';
    const recipeSteps = flattenRecipeSteps(recipe);
    if (recipeSteps.length > 0) {
        recipeSteps.forEach((stepData) => addStep(stepData.step, stepData.groupName));
    } else {
        addStep('');
    }

    ensureMinimumRows();
    setImageFile(null);
    renderExistingImagePreview(recipe.imageUrl);
    uploadStatus.textContent = recipe.imageUrl
        ? 'Imagen actual cargada. Sube una nueva para reemplazarla.'
        : DEFAULT_UPLOAD_STATUS;
    hideFormMessage();

    const editSection = document.getElementById('nueva-receta');
    if (editSection) {
        editSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

function updateStepIndexes() {
    Array.from(listaPasos.querySelectorAll('.step-index')).forEach((stepNumberEl, idx) => {
        stepNumberEl.textContent = `${idx + 1}.`;
    });
}

function createIngredientItemRow(value = '', placeholder = 'Ej: Nueva cantidad o ingrediente') {
    const row = document.createElement('div');
    row.className = 'dynamic-list-item';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'form-control item-input';
    input.placeholder = placeholder;
    input.required = true;
    input.value = value;

    const btnRemove = document.createElement('button');
    btnRemove.type = 'button';
    btnRemove.className = 'btn-remove btn-remove-item';
    btnRemove.title = 'Eliminar ingrediente';
    btnRemove.textContent = 'x';

    row.appendChild(input);
    row.appendChild(btnRemove);
    return row;
}

function createIngredientGroupNode(groupName = '', items = []) {
    const groupDiv = document.createElement('div');
    groupDiv.className = 'ingredient-group admin-card';
    groupDiv.style.padding = '1.5rem';
    groupDiv.style.marginBottom = '1rem';
    groupDiv.style.boxShadow = 'none';

    const headerWrapper = document.createElement('div');
    headerWrapper.style.display = 'flex';
    headerWrapper.style.justifyContent = 'space-between';
    headerWrapper.style.marginBottom = '1rem';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'form-control group-name-input';
    nameInput.placeholder = 'Nombre del grupo (opcional, ej: "Para la masa")';
    nameInput.value = groupName;

    const btnRemoveGroup = document.createElement('button');
    btnRemoveGroup.type = 'button';
    btnRemoveGroup.className = 'btn-remove-group';
    btnRemoveGroup.style.color = '#E74C3C';
    btnRemoveGroup.style.background = 'none';
    btnRemoveGroup.style.border = 'none';
    btnRemoveGroup.style.fontWeight = '500';
    btnRemoveGroup.style.cursor = 'pointer';
    btnRemoveGroup.style.marginLeft = '1rem';
    btnRemoveGroup.textContent = 'Eliminar Grupo';

    headerWrapper.appendChild(nameInput);
    headerWrapper.appendChild(btnRemoveGroup);

    const itemsContainer = document.createElement('div');
    itemsContainer.className = 'group-items-container';

    const safeItems = Array.isArray(items) && items.length > 0 ? items : [''];
    safeItems.forEach(itemValue => {
        itemsContainer.appendChild(createIngredientItemRow(itemValue));
    });

    const btnAddItem = document.createElement('button');
    btnAddItem.type = 'button';
    btnAddItem.className = 'btn-add-item btn-add-item-to-group';
    btnAddItem.style.marginTop = '0.5rem';
    btnAddItem.style.padding = '0.4rem 1rem';
    btnAddItem.style.fontSize = '0.85rem';
    btnAddItem.textContent = '+ Añadir ingrediente al grupo';

    groupDiv.appendChild(headerWrapper);
    groupDiv.appendChild(itemsContainer);
    groupDiv.appendChild(btnAddItem);

    return groupDiv;
}

function createStepRow(value = '', placeholder = 'Describe este paso...') {
    const row = document.createElement('div');
    row.className = 'dynamic-list-item step-row';

    const stepNumber = document.createElement('span');
    stepNumber.className = 'step-index';
    stepNumber.style.fontWeight = 'bold';
    stepNumber.style.marginTop = '0.5rem';
    stepNumber.style.color = 'var(--text-muted)';
    stepNumber.textContent = '1.';

    const groupSelect = document.createElement('select');
    groupSelect.className = 'form-control step-group-select';
    groupSelect.name = 'paso-grupo';

    const optionGeneral = document.createElement('option');
    optionGeneral.value = '';
    optionGeneral.textContent = 'General (sin grupo)';
    groupSelect.appendChild(optionGeneral);

    collectCurrentIngredientGroupNames().forEach((groupName) => {
        const option = document.createElement('option');
        option.value = groupName;
        option.textContent = groupName;
        groupSelect.appendChild(option);
    });

    const editor = document.createElement('div');
    editor.className = 'step-editor';

    const toolbar = document.createElement('div');
    toolbar.className = 'step-md-toolbar';

    const toolbarActions = [
        { action: 'bold', label: 'B', title: 'Negrita' },
        { action: 'italic', label: 'I', title: 'Cursiva' },
        { action: 'ul', label: '- Lista', title: 'Lista con viñetas' },
        { action: 'ol', label: '1. Lista', title: 'Lista numerada' },
        { action: 'link', label: 'Enlace', title: 'Insertar enlace' },
        { action: 'linebreak', label: 'Salto', title: 'Nuevo párrafo' }
    ];

    toolbarActions.forEach((actionConfig) => {
        const actionButton = document.createElement('button');
        actionButton.type = 'button';
        actionButton.className = 'step-md-btn';
        actionButton.dataset.stepMdAction = actionConfig.action;
        actionButton.title = actionConfig.title;
        actionButton.textContent = actionConfig.label;
        toolbar.appendChild(actionButton);
    });

    const textarea = document.createElement('textarea');
    textarea.className = 'form-control step-textarea';
    textarea.name = 'paso';
    textarea.rows = 2;
    textarea.placeholder = placeholder;
    textarea.required = true;
    textarea.value = value;

    const previewLabel = document.createElement('p');
    previewLabel.className = 'step-preview-label';
    previewLabel.textContent = 'Vista previa';

    const preview = document.createElement('div');
    preview.className = 'step-markdown-preview';
    preview.setAttribute('aria-live', 'polite');

    textarea.addEventListener('input', () => {
        updateSingleStepPreview(row);
    });

    textarea.addEventListener('keydown', (event) => {
        const isModifierPressed = event.ctrlKey || event.metaKey;
        if (!isModifierPressed) return;

        const key = String(event.key || '').toLowerCase();
        if (key === 'b') {
            event.preventDefault();
            applyStepMarkdownToolbarAction(row, 'bold');
            return;
        }
        if (key === 'i') {
            event.preventDefault();
            applyStepMarkdownToolbarAction(row, 'italic');
        }
    });

    const btnRemove = document.createElement('button');
    btnRemove.type = 'button';
    btnRemove.className = 'btn-remove';
    btnRemove.title = 'Eliminar';
    btnRemove.textContent = 'x';

    editor.appendChild(toolbar);
    editor.appendChild(textarea);
    editor.appendChild(previewLabel);
    editor.appendChild(preview);

    row.appendChild(stepNumber);
    row.appendChild(groupSelect);
    row.appendChild(editor);
    row.appendChild(btnRemove);

    updateSingleStepPreview(row);
    return row;
}

function addIngredientGroup(groupName = '', items = []) {
    const groupNode = createIngredientGroupNode(groupName, items);
    listaGruposIngredientes.appendChild(groupNode);
    refreshStepGroupSelectOptions();
}

function addStep(value = '', groupName = '') {
    const idx = listaPasos.children.length;
    const placeholder = defaultStepPlaceholders[idx] || 'Describe este paso...';
    const stepNode = createStepRow(value, placeholder);
    listaPasos.appendChild(stepNode);
    refreshStepGroupSelectOptions();

    const groupSelect = stepNode.querySelector('.step-group-select');
    if (groupSelect) {
        const normalizedGroupName = String(groupName || '').trim();
        if (normalizedGroupName) {
            const optionExists = Array.from(groupSelect.options)
                .some((option) => option.value === normalizedGroupName);
            if (!optionExists) {
                const extraOption = document.createElement('option');
                extraOption.value = normalizedGroupName;
                extraOption.textContent = normalizedGroupName;
                groupSelect.appendChild(extraOption);
            }
        }
        groupSelect.value = normalizedGroupName;
    }

    updateStepIndexes();
    updateSingleStepPreview(stepNode);
}

function ensureMinimumRows() {
    if (listaGruposIngredientes.children.length === 0) {
        addIngredientGroup('', ['', '']);
    }
    if (listaPasos.children.length === 0) {
        addStep('');
    }
}

function clearImagePreview() {
    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }
    previewImage.removeAttribute('src');
    previewWrapper.style.display = 'none';
}

function renderImagePreview(file) {
    clearImagePreview();
    previewObjectUrl = URL.createObjectURL(file);
    previewImage.src = previewObjectUrl;
    previewWrapper.style.display = 'block';
}

function validateImageFile(file) {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        showFormMessage('La imagen debe ser JPG, PNG o WEBP.');
        return false;
    }
    if (file.size > MAX_IMAGE_SIZE) {
        showFormMessage('La imagen supera el tamaño máximo de 5MB.');
        return false;
    }
    return true;
}

function setImageFile(file) {
    if (!file) {
        selectedImageFile = null;
        uploadStatus.textContent = DEFAULT_UPLOAD_STATUS;
        clearImagePreview();
        return;
    }

    if (!validateImageFile(file)) {
        selectedImageFile = null;
        imagenInput.value = '';
        uploadStatus.textContent = DEFAULT_UPLOAD_STATUS;
        clearImagePreview();
        return;
    }

    selectedImageFile = file;
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    uploadStatus.textContent = `${file.name} (${sizeMb} MB)`;
    renderImagePreview(file);
}

function resetRecipeForm() {
    form.reset();
    setImageFile(null);
    if (bulkIngredientsInput) {
        bulkIngredientsInput.value = '';
    }
    if (bulkStepsInput) {
        bulkStepsInput.value = '';
    }
    listaGruposIngredientes.innerHTML = '';
    listaPasos.innerHTML = '';
    addIngredientGroup('', ['', '']);
    addStep('');
    addStep('');
    updateDescriptionPreview();
}

// Inicialización de listas para mantener comportamiento estable
async function initializeAdminPanel() {
    resetRecipeForm();
    await loadAdminCategories(false, { preserveCurrentSelection: false });
    enterCreateMode();
    setDescriptionViewMode(descriptionEditor?.dataset.viewMode || 'split');
    await loadAdminRecipes(false);
}

initializeAdminPanel();

if (descriptionInput) {
    descriptionInput.addEventListener('input', () => {
        updateDescriptionPreview();
    });

    descriptionInput.addEventListener('keydown', (event) => {
        const isModifierPressed = event.ctrlKey || event.metaKey;
        if (!isModifierPressed) return;

        const key = String(event.key || '').toLowerCase();
        if (key === 'b') {
            event.preventDefault();
            applyMarkdownToolbarAction('bold');
            return;
        }

        if (key === 'i') {
            event.preventDefault();
            applyMarkdownToolbarAction('italic');
        }
    });
}

markdownToolbarButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const action = String(button.dataset.mdAction || '').trim();
        if (!action) return;
        applyMarkdownToolbarAction(action);
    });
});

markdownViewButtons.forEach((button) => {
    button.addEventListener('click', () => {
        const targetMode = String(button.dataset.mdView || '').trim();
        if (!targetMode) return;
        setDescriptionViewMode(targetMode);
    });
});

btnRefreshRecetas.addEventListener('click', () => {
    loadAdminRecipes(true);
});

if (btnAddCategory) {
    btnAddCategory.addEventListener('click', () => {
        createCategoryFromInput();
    });
}

if (newCategoryInput) {
    newCategoryInput.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        createCategoryFromInput();
    });
}

btnAddIngredientGroup.addEventListener('click', () => {
    addIngredientGroup('', ['']);
});

if (btnImportBulkIngredients) {
    btnImportBulkIngredients.addEventListener('click', () => {
        importIngredientsFromBulkInput();
    });
}

if (btnClearBulkIngredients) {
    btnClearBulkIngredients.addEventListener('click', () => {
        if (bulkIngredientsInput) {
            bulkIngredientsInput.value = '';
            bulkIngredientsInput.focus();
        }
    });
}

if (bulkIngredientsInput) {
    bulkIngredientsInput.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            importIngredientsFromBulkInput();
        }
    });
}

if (btnImportBulkSteps) {
    btnImportBulkSteps.addEventListener('click', () => {
        importStepsFromBulkInput();
    });
}

if (btnClearBulkSteps) {
    btnClearBulkSteps.addEventListener('click', () => {
        if (bulkStepsInput) {
            bulkStepsInput.value = '';
            bulkStepsInput.focus();
        }
    });
}

if (bulkStepsInput) {
    bulkStepsInput.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            importStepsFromBulkInput();
        }
    });
}

btnAddPaso.addEventListener('click', () => {
    addStep('');
    const lastTextarea = listaPasos.lastElementChild?.querySelector('textarea[name="paso"]');
    if (lastTextarea) lastTextarea.focus();
});

document.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('.btn-edit-recipe');
    if (editBtn) {
        const recipeId = editBtn.dataset.recipeId;
        const recipeToEdit = findRecipeById(recipeId);
        if (!recipeToEdit) {
            showFormMessage('No se encontró la receta seleccionada para editar.');
            return;
        }
        enterEditMode(recipeToEdit);
        return;
    }

    const stepToolbarBtn = event.target.closest('.step-md-btn');
    if (stepToolbarBtn) {
        const stepRow = stepToolbarBtn.closest('.step-row');
        if (!stepRow) return;
        const action = String(stepToolbarBtn.dataset.stepMdAction || '').trim();
        if (!action) return;
        applyStepMarkdownToolbarAction(stepRow, action);
        return;
    }

    const editCategoryBtn = event.target.closest('.btn-edit-category');
    if (editCategoryBtn) {
        const categoryId = editCategoryBtn.dataset.categoryId;
        const categoryName = editCategoryBtn.dataset.categoryName;
        editCategoryBtn.disabled = true;
        try {
            await renameCategory(categoryId, categoryName);
        } finally {
            if (document.body.contains(editCategoryBtn)) {
                editCategoryBtn.disabled = false;
            }
        }
        return;
    }

    const deleteCategoryBtn = event.target.closest('.btn-delete-category');
    if (deleteCategoryBtn) {
        const categoryId = deleteCategoryBtn.dataset.categoryId;
        const categoryName = deleteCategoryBtn.dataset.categoryName;
        deleteCategoryBtn.disabled = true;
        try {
            await deleteCategory(categoryId, categoryName);
        } finally {
            if (document.body.contains(deleteCategoryBtn)) {
                const usageCount = getRecipesCountByCategoryName(categoryName);
                deleteCategoryBtn.disabled = usageCount > 0;
            }
        }
        return;
    }

    const btnAddToGroup = event.target.closest('.btn-add-item-to-group');
    if (btnAddToGroup) {
        const itemsContainer = btnAddToGroup.previousElementSibling;
        if (itemsContainer && itemsContainer.classList.contains('group-items-container')) {
            itemsContainer.appendChild(createIngredientItemRow(''));
            const lastInput = itemsContainer.lastElementChild?.querySelector('.item-input');
            if (lastInput) lastInput.focus();
        }
        return;
    }

    const removeGroupBtn = event.target.closest('.btn-remove-group');
    if (removeGroupBtn) {
        const groupNode = removeGroupBtn.closest('.ingredient-group');
        if (groupNode) {
            groupNode.remove();
            ensureMinimumRows();
            refreshStepGroupSelectOptions();
        }
        return;
    }

    const removeBtn = event.target.closest('.btn-remove');
    if (!removeBtn) return;

    const row = removeBtn.closest('.dynamic-list-item');
    if (!row) return;

    const parentList = row.parentElement;
    row.remove();

    if (parentList === listaPasos) {
        updateStepIndexes();
    }
    ensureMinimumRows();
});

document.addEventListener('input', (event) => {
    if (!event.target.classList.contains('group-name-input')) return;
    refreshStepGroupSelectOptions();
});

uploadBox.addEventListener('click', () => imagenInput.click());

uploadBox.addEventListener('dragover', (event) => {
    event.preventDefault();
    uploadBox.style.borderColor = 'var(--primary)';
    uploadBox.style.backgroundColor = '#f1f6fc';
});

uploadBox.addEventListener('dragleave', () => {
    uploadBox.style.borderColor = 'var(--border)';
    uploadBox.style.backgroundColor = '#fafbfc';
});

uploadBox.addEventListener('drop', (event) => {
    event.preventDefault();
    uploadBox.style.borderColor = 'var(--border)';
    uploadBox.style.backgroundColor = '#fafbfc';

    const droppedFile = event.dataTransfer?.files?.[0];
    if (!droppedFile) return;
    setImageFile(droppedFile);
});

imagenInput.addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    setImageFile(file || null);
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideFormMessage();

    if (!form.reportValidity()) {
        return;
    }

    const ingredientGroupsNodes = Array.from(listaGruposIngredientes.querySelectorAll('.ingredient-group'));
    const ingredientsData = ingredientGroupsNodes.map(groupNode => {
        const groupName = groupNode.querySelector('.group-name-input').value.trim();
        const items = Array.from(groupNode.querySelectorAll('.item-input'))
            .map(input => input.value.trim())
            .filter(val => val.length > 0);
        return { groupName, items };
    }).filter(group => group.items.length > 0);

    const stepRows = Array.from(listaPasos.querySelectorAll('.step-row'));
    const stepEntries = stepRows.map((stepRow) => {
        const stepText = stepRow.querySelector('textarea[name="paso"]')?.value.trim() || '';
        const groupName = stepRow.querySelector('.step-group-select')?.value.trim() || '';
        return { stepText, groupName };
    }).filter((entry) => entry.stepText.length > 0);

    const instructions = stepEntries.map((entry) => entry.stepText);
    const instructionGroupsMap = new Map();
    stepEntries.forEach((entry) => {
        const groupKey = entry.groupName;
        if (!instructionGroupsMap.has(groupKey)) {
            instructionGroupsMap.set(groupKey, {
                groupName: groupKey,
                steps: []
            });
        }
        instructionGroupsMap.get(groupKey).steps.push(entry.stepText);
    });
    const instructionGroups = Array.from(instructionGroupsMap.values())
        .filter((group) => Array.isArray(group.steps) && group.steps.length > 0);

    if (ingredientsData.length === 0) {
        showFormMessage('Debes incluir al menos un ingrediente.');
        return;
    }
    if (instructions.length === 0) {
        showFormMessage('Debes incluir al menos un paso.');
        return;
    }
    if (selectedImageFile && !validateImageFile(selectedImageFile)) {
        return;
    }

    const isEditing = Boolean(editingRecipeId);
    const requestUrl = isEditing
        ? `/api/recetas/${encodeURIComponent(editingRecipeId)}`
        : '/api/recetas';
    const requestMethod = isEditing ? 'PUT' : 'POST';

    btnGuardar.textContent = isEditing ? 'Guardando...' : 'Publicando...';
    btnGuardar.disabled = true;
    btnCancelEdit.disabled = true;

    const formData = new FormData();
    formData.append('title', document.getElementById('titulo').value.trim());
    formData.append('description', descriptionInput.value.trim());
    formData.append('category', normalizeCategoryName(categoryInput.value));
    formData.append('difficulty', document.getElementById('dificultad').value);
    formData.append('prepTime', document.getElementById('tiempo-prep').value.trim());
    formData.append('cookTime', document.getElementById('tiempo-coccion').value.trim());
    formData.append('ingredients', JSON.stringify(ingredientsData));
    formData.append('instructions', JSON.stringify(instructions));
    formData.append('instructionGroups', JSON.stringify(instructionGroups));

    if (selectedImageFile) {
        formData.append('imagen', selectedImageFile);
    }

    try {
        const response = await fetch(requestUrl, {
            method: requestMethod,
            body: formData
        });

        let payload = null;
        try {
            payload = await response.json();
        } catch (jsonError) {
            payload = null;
        }

        if (response.ok) {
            showFormMessage(
                isEditing ? 'Receta actualizada con éxito.' : 'Receta publicada con éxito.',
                'success',
                4500
            );
            resetRecipeForm();
            enterCreateMode();
            await loadAdminRecipes(false);
            return;
        }

        if (response.status === 401) {
            window.location.replace('/login');
            return;
        }

        const backendMessage =
            payload?.error ||
            payload?.message ||
            (isEditing ? 'Hubo un error al actualizar la receta.' : 'Hubo un error al publicar la receta.');
        showFormMessage(backendMessage, 'error');
    } catch (error) {
        console.error('Error API:', error);
        showFormMessage(
            isEditing
                ? 'Hubo un error de conexión al actualizar la receta.'
                : 'Hubo un error de conexión al publicar la receta.',
            'error'
        );
    } finally {
        btnGuardar.textContent = editingRecipeId ? 'Guardar Cambios' : 'Publicar Receta';
        btnGuardar.disabled = false;
        btnCancelEdit.disabled = false;
    }
});

btnCancelEdit.addEventListener('click', () => {
    hideFormMessage();
    resetRecipeForm();
    enterCreateMode();
});

btnLogout.addEventListener('click', async () => {
    try {
        const response = await fetch('/api/logout', { method: 'POST' });
        if (response.ok) {
            window.location.replace('/login');
        }
    } catch (error) {
        console.error('Error cerrando sesión:', error);
        showFormMessage('No se pudo cerrar sesión. Inténtalo de nuevo.');
    }
});
