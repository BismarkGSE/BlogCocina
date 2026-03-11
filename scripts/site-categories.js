(function setupSiteCategoriesMenu() {
    // Normaliza texto para comparaciones y claves de URL.
    function normalizeText(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    // Convierte nombre de categoria a clave URL amigable.
    function toCategoryKey(value) {
        return normalizeText(value)
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    // Construye la ruta publica de una categoria para el listado de recetas.
    function buildCategoryPath(categoryKey) {
        return `/recetas/${encodeURIComponent(categoryKey)}`;
    }

    // Crea un enlace de categoria dentro del dropdown del menu.
    function createCategoryLink(href, label, key) {
        const li = document.createElement('li');
        const link = document.createElement('a');
        link.href = href;
        link.textContent = label;
        if (key) {
            link.dataset.categoryFilterLink = key;
        }
        li.appendChild(link);
        return li;
    }

    // Renderiza el menu de categorias en cualquier pagina del sitio.
    function renderCategoryMenu(menuNode, categories) {
        if (!menuNode) return;
        menuNode.innerHTML = '';
        menuNode.appendChild(createCategoryLink('/', 'Todas', 'all'));

        categories.forEach((category) => {
            const key = toCategoryKey(category?.key || category?.name);
            const label = String(category?.name || '').trim();
            if (!key || !label) return;
            const href = buildCategoryPath(key);
            menuNode.appendChild(createCategoryLink(href, label, key));
        });
    }

    // Obtiene las categorias publicas desde la API.
    async function loadCategories() {
        const response = await fetch('/api/categories', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error('No se pudieron cargar categorias');
        }
        const payload = await response.json();
        return Array.isArray(payload) ? payload : [];
    }

    // Punto de entrada: localiza menus y los rellena de forma dinamica.
    async function init() {
        const categoryMenus = Array.from(document.querySelectorAll('[data-site-categories-menu]'));
        if (categoryMenus.length === 0) return;

        try {
            const categories = await loadCategories();
            categoryMenus.forEach((menuNode) => {
                renderCategoryMenu(menuNode, categories);
            });
        } catch (error) {
            console.error('Error cargando categorias del sitio:', error);
        }
    }

    // Espera a que el DOM este listo para pintar los menus.
    document.addEventListener('DOMContentLoaded', init);
}());
