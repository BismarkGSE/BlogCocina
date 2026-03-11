// Redirige busquedas simples al listado principal de recetas.
function setupSearchRedirect() {
    const searchInput = document.querySelector('.search-bar input');
    const searchButton = document.querySelector('.search-bar button');

    if (!searchInput || !searchButton) return;

    const submitSearch = () => {
        const query = searchInput.value.trim();
        const targetUrl = query
            ? `/?q=${encodeURIComponent(query)}#recetas`
            : '/#recetas';
        window.location.href = targetUrl;
    };

    searchButton.addEventListener('click', (event) => {
        event.preventDefault();
        submitSearch();
    });

    searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            submitSearch();
        }
    });
}

document.addEventListener('DOMContentLoaded', setupSearchRedirect);
