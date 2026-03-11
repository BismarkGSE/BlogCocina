const FALLBACK_RECIPE_IMAGE = '/img/hero_risotto_1772246788594.png';
        const FEATURED_POOL_SIZE = 6;

        const searchInput = document.querySelector('.search-bar input');
        const searchButton = document.querySelector('.search-bar button');
        const categoryFilterMenu = document.getElementById('site-categories-menu');

        let allRecipes = [];
        let availableCategoryFilters = [{ key: 'all', label: 'Todas' }];
        let currentSearchQuery = '';
        let currentCategoryFilter = 'all';

        function normalizeText(value) {
            return String(value || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .trim();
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

        function getSearchQueryFromUrl() {
            const params = new URLSearchParams(window.location.search);
            return (params.get('q') || '').trim();
        }

        function toCategoryFilterKey(rawValue) {
            return normalizeText(rawValue)
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
        }

        function getCategoryFilterMap() {
            const map = new Map();
            availableCategoryFilters.forEach((categoryFilter) => {
                const key = String(categoryFilter?.key || '').trim();
                const label = String(categoryFilter?.label || '').trim();
                if (!key || !label) return;
                map.set(key, label);
            });
            if (!map.has('all')) {
                map.set('all', 'Todas');
            }
            return map;
        }

        function setAvailableCategoryFilters(rawFilters = []) {
            const normalizedFilters = [];
            const keySet = new Set(['all']);
            normalizedFilters.push({ key: 'all', label: 'Todas' });

            rawFilters.forEach((rawFilter) => {
                const rawLabel = typeof rawFilter === 'string'
                    ? rawFilter
                    : (rawFilter?.name || rawFilter?.label || '');
                const label = String(rawLabel || '').trim();
                const rawKey = typeof rawFilter === 'string'
                    ? ''
                    : (rawFilter?.key || '');
                const key = toCategoryFilterKey(rawKey || label);
                if (!key || !label || keySet.has(key) || key === 'all') return;
                keySet.add(key);
                normalizedFilters.push({ key, label });
            });

            const allFilter = normalizedFilters[0];
            const sortedCustomFilters = normalizedFilters.slice(1)
                .sort((left, right) => left.label.localeCompare(right.label, 'es', { sensitivity: 'base' }));
            availableCategoryFilters = [allFilter].concat(sortedCustomFilters);
        }

        function ensureCategoryFiltersFromRecipes(recipes) {
            const categoryMap = getCategoryFilterMap();
            const safeRecipes = Array.isArray(recipes) ? recipes : [];

            safeRecipes.forEach((recipe) => {
                const label = String(recipe?.category || '').trim();
                const key = toCategoryFilterKey(label);
                if (!key || !label || key === 'all' || categoryMap.has(key)) return;
                categoryMap.set(key, label);
            });

            const dynamicFilters = Array.from(categoryMap.entries()).map(([key, label]) => ({ key, label }));
            setAvailableCategoryFilters(dynamicFilters);
        }

        function renderCategoryFilterMenu() {
            if (!categoryFilterMenu) return;

            categoryFilterMenu.innerHTML = '';
            availableCategoryFilters.forEach((categoryFilter) => {
                const key = String(categoryFilter?.key || '').trim();
                const label = String(categoryFilter?.label || '').trim();
                if (!key || !label) return;

                const li = document.createElement('li');
                const link = document.createElement('a');
                const href = key === 'all'
                    ? '/'
                    : buildCategoryListingPath(key);

                link.href = href;
                link.textContent = label;
                link.dataset.categoryFilterLink = key;
                li.appendChild(link);
                categoryFilterMenu.appendChild(li);
            });
        }

        function normalizeCategoryFilterKey(rawValue) {
            const normalized = toCategoryFilterKey(rawValue);
            if (!normalized) return 'all';
            return availableCategoryFilters.some((categoryFilter) => categoryFilter.key === normalized)
                ? normalized
                : 'all';
        }

        function buildCategoryListingPath(categoryFilterKey) {
            const normalizedFilter = normalizeCategoryFilterKey(categoryFilterKey);
            return normalizedFilter === 'all'
                ? '/'
                : `/recetas/${encodeURIComponent(normalizedFilter)}`;
        }

        function getCategoryFilterFromPath() {
            const pathParts = String(window.location.pathname || '')
                .split('/')
                .filter(Boolean);
            if (pathParts[0] !== 'recetas') return '';
            if (pathParts.length === 2) {
                return decodeURIComponent(pathParts[1] || '');
            }
            // Compatibilidad temporal con la ruta antigua /recetas/categoria/<clave>.
            if (pathParts.length === 3 && pathParts[1] === 'categoria') {
                return decodeURIComponent(pathParts[2] || '');
            }
            return '';
        }

        function getCategoryFilterFromUrl() {
            const pathFilter = getCategoryFilterFromPath();
            if (pathFilter) {
                return normalizeCategoryFilterKey(pathFilter);
            }
            const params = new URLSearchParams(window.location.search);
            return normalizeCategoryFilterKey(params.get('categoria'));
        }

        function syncFiltersToUrl(rawQuery, rawCategoryFilter) {
            const url = new URL(window.location.href);
            const query = String(rawQuery || '').trim();
            const categoryFilter = normalizeCategoryFilterKey(rawCategoryFilter);

            if (query) {
                url.searchParams.set('q', query);
            } else {
                url.searchParams.delete('q');
            }

            // URL limpia para categorias: /recetas/<categoria>.
            url.pathname = buildCategoryListingPath(categoryFilter);
            url.searchParams.delete('categoria');
            window.history.replaceState({}, '', `${url.pathname}${url.search}`);
        }

        async function loadCategoryFiltersFromDatabase() {
            try {
                const response = await fetch('/api/categories', { cache: 'no-store' });
                if (!response.ok) {
                    throw new Error('No se pudieron obtener categorias');
                }
                const payload = await response.json();
                setAvailableCategoryFilters(Array.isArray(payload) ? payload : []);
                renderCategoryFilterMenu();
            } catch (error) {
                console.error('Error cargando categorias:', error);
                setAvailableCategoryFilters([{ key: 'all', label: 'Todas' }]);
                renderCategoryFilterMenu();
            }
        }

        function toPrettySlug(slugValue) {
            if (!slugValue) return '';
            return slugValue
                .split('-')
                .map((part) => part ? part[0].toUpperCase() + part.slice(1) : part)
                .join('-');
        }

        function buildRecipeSearchText(recipe) {
            const fields = [
                recipe?.title,
                markdownToPlainText(recipe?.description),
                recipe?.category,
                recipe?.difficulty,
                recipe?.prepTime,
                recipe?.cookTime
            ];

            if (Array.isArray(recipe?.ingredients)) {
                recipe.ingredients.forEach((group) => {
                    if (!group) return;

                    // Compatibilidad: ingredientes legacy como string
                    if (typeof group === 'string') {
                        fields.push(group);
                        return;
                    }

                    if (typeof group.groupName === 'string' && group.groupName.trim()) {
                        fields.push(group.groupName);
                    }
                    if (Array.isArray(group.items)) {
                        fields.push(group.items.join(' '));
                    }
                });
            }
            if (Array.isArray(recipe?.instructions)) {
                fields.push(recipe.instructions.join(' '));
            }
            if (Array.isArray(recipe?.instructionGroups)) {
                recipe.instructionGroups.forEach((group) => {
                    if (!group) return;
                    if (typeof group.groupName === 'string' && group.groupName.trim()) {
                        fields.push(group.groupName);
                    }
                    if (Array.isArray(group.steps)) {
                        fields.push(group.steps.join(' '));
                    }
                });
            }

            return normalizeText(fields.filter(Boolean).join(' '));
        }

        function applyRecipeSearch(recipes, rawQuery) {
            const query = normalizeText(rawQuery);
            if (!query) return Array.isArray(recipes) ? recipes.slice() : [];

            return (Array.isArray(recipes) ? recipes : []).filter((recipe) =>
                buildRecipeSearchText(recipe).includes(query)
            );
        }

        function applyCategoryFilter(recipes, categoryFilterKey) {
            const normalizedFilter = normalizeCategoryFilterKey(categoryFilterKey);
            const safeRecipes = Array.isArray(recipes) ? recipes : [];
            if (normalizedFilter === 'all') {
                return safeRecipes.slice();
            }
            return safeRecipes.filter((recipe) => toCategoryFilterKey(recipe?.category) === normalizedFilter);
        }

        function getCategoryFilterLabel(categoryFilterKey) {
            const filterMap = getCategoryFilterMap();
            return filterMap.get(normalizeCategoryFilterKey(categoryFilterKey)) || 'Todas';
        }

        function updateCategoryFilterActiveState() {
            const categoryFilterLinks = Array.from(document.querySelectorAll('[data-category-filter-link]'));
            categoryFilterLinks.forEach((link) => {
                const linkFilter = normalizeCategoryFilterKey(link.dataset.categoryFilterLink);
                const isActive = linkFilter === currentCategoryFilter;
                link.classList.toggle('active', isActive);
                if (isActive) {
                    link.setAttribute('aria-current', 'true');
                } else {
                    link.removeAttribute('aria-current');
                }
            });
        }

        function pickFeaturedRecipe(recipes) {
            const safeRecipes = Array.isArray(recipes) ? recipes.filter(Boolean) : [];
            if (safeRecipes.length === 0) return null;

            const pool = safeRecipes.slice(0, Math.min(FEATURED_POOL_SIZE, safeRecipes.length));

            let previousSlug = '';
            try {
                previousSlug = window.sessionStorage.getItem('featured_recipe_slug') || '';
            } catch (error) {
                previousSlug = '';
            }

            const candidates = previousSlug
                ? pool.filter((recipe) => recipe && recipe.slug !== previousSlug)
                : pool;
            const source = candidates.length > 0 ? candidates : pool;
            const selected = source[Math.floor(Math.random() * source.length)] || safeRecipes[0];

            if (selected?.slug) {
                try {
                    window.sessionStorage.setItem('featured_recipe_slug', selected.slug);
                } catch (error) {
                    // Ignorar si sessionStorage no esta disponible.
                }
            }

            return selected;
        }

        function updateFeaturedRecipe(recipe) {
            if (!recipe) return;

            const featuredTag = document.getElementById('featured-tag');
            const featuredTitle = document.getElementById('featured-title');
            const featuredDescription = document.getElementById('featured-description');
            const featuredLink = document.getElementById('featured-link');
            const heroSection = document.querySelector('.hero');

            if (featuredTag) featuredTag.textContent = recipe.category || 'Receta Destacada';
            if (featuredTitle) featuredTitle.textContent = recipe.title || 'Receta destacada';
            if (featuredDescription) {
                featuredDescription.textContent = markdownToPlainText(recipe.description)
                    || 'Descubre una receta especial del día.';
            }
            if (featuredLink && recipe.slug) {
                featuredLink.href = `/recetas/${toPrettySlug(recipe.slug)}`;
            }
            if (heroSection) {
                heroSection.style.backgroundImage = `url('${recipe.imageUrl || FALLBACK_RECIPE_IMAGE}')`;
            }
        }

        function createRecipeCard(recipe) {
            const article = document.createElement('article');
            article.className = 'recipe-card';
            const prettySlug = recipe && recipe.slug
                ? toPrettySlug(recipe.slug)
                : '';
            const detailUrl = prettySlug ? `/recetas/${prettySlug}` : '#';

            const imageWrapper = document.createElement('div');
            imageWrapper.className = 'card-img-wrapper';

            const image = document.createElement('img');
            image.className = 'card-img';
            image.src = recipe.imageUrl || FALLBACK_RECIPE_IMAGE;
            image.alt = recipe.title || 'Receta';
            imageWrapper.appendChild(image);

            const badge = document.createElement('div');
            badge.className = 'card-badge';
            badge.textContent = recipe.category || 'Receta';
            imageWrapper.appendChild(badge);

            const content = document.createElement('div');
            content.className = 'card-content';

            const title = document.createElement('h3');
            const titleLink = document.createElement('a');
            titleLink.href = detailUrl;
            titleLink.textContent = recipe.title || 'Receta sin título';
            title.appendChild(titleLink);
            content.appendChild(title);

            const meta = document.createElement('p');
            meta.className = 'recipe-meta';
            const prep = recipe.prepTime || '-';
            const difficulty = recipe.difficulty || 'Media';
            meta.textContent = `Preparación: ${prep} | ${difficulty}`;
            content.appendChild(meta);

            article.appendChild(imageWrapper);
            article.appendChild(content);

            if (detailUrl !== '#') {
                article.style.cursor = 'pointer';
                article.addEventListener('click', (event) => {
                    if (event.target.closest('a')) return;
                    window.location.href = detailUrl;
                });
            }

            return article;
        }

        function renderRecipes(recipes, rawSearchQuery = '', categoryFilterKey = 'all') {
            const recipeGrid = document.getElementById('recipe-grid');
            const recipesStatus = document.getElementById('recipes-status');
            recipeGrid.innerHTML = '';

            const query = String(rawSearchQuery || '').trim();
            const normalizedCategory = normalizeCategoryFilterKey(categoryFilterKey);
            const categoryLabel = getCategoryFilterLabel(normalizedCategory);
            const searchedRecipes = applyRecipeSearch(recipes, query);
            const filteredRecipes = applyCategoryFilter(searchedRecipes, normalizedCategory).filter(Boolean);

            if (filteredRecipes.length === 0) {
                recipesStatus.style.display = 'block';
                if (query && normalizedCategory !== 'all') {
                    recipesStatus.textContent = `No se encontraron recetas para "${query}" en ${categoryLabel}.`;
                } else if (query) {
                    recipesStatus.textContent = `No se encontraron recetas para "${query}".`;
                } else if (normalizedCategory !== 'all') {
                    recipesStatus.textContent = `No hay recetas en ${categoryLabel} por ahora.`;
                } else {
                    recipesStatus.textContent = 'Aún no hay recetas publicadas.';
                }
                return;
            }

            if (query && normalizedCategory !== 'all') {
                recipesStatus.style.display = 'block';
                recipesStatus.textContent = `${filteredRecipes.length} resultado(s) para "${query}" en ${categoryLabel}.`;
            } else if (query) {
                recipesStatus.style.display = 'block';
                recipesStatus.textContent = `${filteredRecipes.length} resultado(s) para "${query}".`;
            } else if (normalizedCategory !== 'all') {
                recipesStatus.style.display = 'block';
                recipesStatus.textContent = `${filteredRecipes.length} receta(s) en ${categoryLabel}.`;
            } else {
                recipesStatus.style.display = 'none';
                recipesStatus.textContent = '';
            }

            filteredRecipes.forEach((recipe) => {
                recipeGrid.appendChild(createRecipeCard(recipe));
            });
        }

        function runSearch({ syncUrl = true, scrollToRecipes = false } = {}) {
            currentSearchQuery = searchInput ? searchInput.value.trim() : '';
            renderRecipes(allRecipes, currentSearchQuery, currentCategoryFilter);

            if (syncUrl) {
                syncFiltersToUrl(currentSearchQuery, currentCategoryFilter);
            }

            if (scrollToRecipes) {
                const recipesSection = document.getElementById('recetas');
                if (recipesSection) {
                    recipesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            }
        }

        async function loadRecipesFromDatabase() {
            const recipesStatus = document.getElementById('recipes-status');
            try {
                const response = await fetch('/api/recetas', { cache: 'no-store' });
                if (!response.ok) {
                    throw new Error('No se pudieron obtener recetas');
                }
                const recipes = await response.json();
                allRecipes = Array.isArray(recipes) ? recipes : [];
                ensureCategoryFiltersFromRecipes(allRecipes);
                renderCategoryFilterMenu();
                currentCategoryFilter = getCategoryFilterFromUrl();
                updateCategoryFilterActiveState();
                const featuredRecipe = pickFeaturedRecipe(allRecipes);
                updateFeaturedRecipe(featuredRecipe);
                renderRecipes(allRecipes, currentSearchQuery, currentCategoryFilter);
            } catch (error) {
                console.error('Error cargando recetas:', error);
                recipesStatus.style.display = 'block';
                recipesStatus.textContent = 'No se pudieron cargar las recetas.';
            }
        }

        document.addEventListener('DOMContentLoaded', async () => {
            const userLang = navigator.language || navigator.userLanguage;
            console.log('Idioma del usuario detectado:', userLang);

            await loadCategoryFiltersFromDatabase();
            currentSearchQuery = getSearchQueryFromUrl();
            currentCategoryFilter = getCategoryFilterFromUrl();
            updateCategoryFilterActiveState();

            if (searchInput) {
                searchInput.value = currentSearchQuery;
                searchInput.addEventListener('input', () => runSearch({ syncUrl: true, scrollToRecipes: false }));
                searchInput.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter') {
                        event.preventDefault();
                        runSearch({ syncUrl: true, scrollToRecipes: true });
                    }
                });
            }

            if (searchButton) {
                searchButton.addEventListener('click', (event) => {
                    event.preventDefault();
                    runSearch({ syncUrl: true, scrollToRecipes: true });
                });
            }

            if (categoryFilterMenu) {
                categoryFilterMenu.addEventListener('click', (event) => {
                    const clickedLink = event.target.closest('[data-category-filter-link]');
                    if (!clickedLink) return;
                    event.preventDefault();
                    currentCategoryFilter = normalizeCategoryFilterKey(clickedLink.dataset.categoryFilterLink);
                    updateCategoryFilterActiveState();
                    runSearch({ syncUrl: true, scrollToRecipes: true });
                });
            }

            await loadRecipesFromDatabase();
        });
