(function () {
    const STORAGE_KEY = 'micocina_cookie_consent';
    const ACCEPTED = 'accepted';
    const REJECTED = 'rejected';

    const hasDecision = () => {
        try {
            const value = window.localStorage.getItem(STORAGE_KEY);
            return value === ACCEPTED || value === REJECTED;
        } catch (error) {
            return false;
        }
    };

    const saveDecision = (value) => {
        try {
            window.localStorage.setItem(STORAGE_KEY, value);
        } catch (error) {
            // Ignorar errores de almacenamiento.
        }
    };

    const isCookiesPolicyPage = () => {
        const path = String(window.location.pathname || '').toLowerCase();
        return path === '/politica-cookies'
            || path === '/politica-cookies/'
            || path === '/cookies/politica-cookies'
            || path === '/cookies/politica-cookies/';
    };

    const closeConsent = (backdropEl, bannerEl) => {
        if (bannerEl && typeof bannerEl.remove === 'function') {
            bannerEl.remove();
        }
        if (backdropEl && typeof backdropEl.remove === 'function') {
            backdropEl.remove();
        }
        document.body.classList.remove('cookie-consent-open');
    };

    const openConsent = (options = {}) => {
        const isNonBlocking = Boolean(options.nonBlocking);
        if (document.querySelector('.cookie-consent-banner')) {
            return;
        }

        let backdropEl = null;
        if (!isNonBlocking) {
            backdropEl = document.createElement('div');
            backdropEl.className = 'cookie-consent-backdrop';
        }

        const bannerEl = document.createElement('section');
        bannerEl.className = isNonBlocking
            ? 'cookie-consent-banner non-blocking'
            : 'cookie-consent-banner';
        bannerEl.setAttribute('role', 'dialog');
        bannerEl.setAttribute('aria-live', 'polite');
        bannerEl.setAttribute('aria-label', 'Consentimiento de cookies');

        bannerEl.innerHTML = [
            '<h3 class="cookie-consent-title">Cookies en MiCocina</h3>',
            '<p class="cookie-consent-text">',
            'Usamos cookies tecnicas para el funcionamiento y la seguridad del sitio. ',
            'Puedes aceptar o rechazar ahora. Mas informacion en ',
            '<a href="/politica-cookies">Politica de cookies</a>.',
            '</p>',
            '<div class="cookie-consent-actions">',
            '<button type="button" class="cookie-consent-btn accept" data-cookie-action="accept">Aceptar</button>',
            '<button type="button" class="cookie-consent-btn" data-cookie-action="reject">Rechazar</button>',
            '</div>'
        ].join('');

        bannerEl.querySelector('[data-cookie-action="accept"]')?.addEventListener('click', function () {
            saveDecision(ACCEPTED);
            closeConsent(backdropEl, bannerEl);
        });

        bannerEl.querySelector('[data-cookie-action="reject"]')?.addEventListener('click', function () {
            saveDecision(REJECTED);
            closeConsent(backdropEl, bannerEl);
        });

        if (backdropEl) {
            document.body.appendChild(backdropEl);
            document.body.classList.add('cookie-consent-open');
        }
        document.body.appendChild(bannerEl);
    };

    window.micocinaCookies = {
        showConsent: openConsent,
        resetConsent: function () {
            try {
                window.localStorage.removeItem(STORAGE_KEY);
            } catch (error) {
                // Ignorar errores de almacenamiento.
            }
            openConsent({ nonBlocking: isCookiesPolicyPage() });
        }
    };

    const init = () => {
        // En la politica mostramos el aviso sin bloquear para permitir lectura completa.
        if (isCookiesPolicyPage()) {
            openConsent({ nonBlocking: true });
            return;
        }

        if (!hasDecision()) {
            openConsent();
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
}());
