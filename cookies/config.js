// Detecta entorno de ejecucion para activar opciones mas estrictas en produccion.
const IS_PROD = process.env.NODE_ENV === 'production';

// Nombre de la cookie de sesion para el panel admin.
const AUTH_COOKIE_NAME = 'admin_auth';
// Clave usada por cookie-parser para firmar la cookie.
const COOKIE_SECRET = process.env.COOKIE_SECRET || 'dev_cookie_secret_change_me';

if (!process.env.COOKIE_SECRET) {
    console.warn('COOKIE_SECRET no definido. Se usa valor de desarrollo.');
}

// Opciones de seguridad de la cookie de autenticacion.
const AUTH_COOKIE_OPTIONS = Object.freeze({
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    maxAge: 1000 * 60 * 60 * 24, // 1 dia
    signed: true,
    path: '/'
});

// Opciones para limpiar la cookie durante logout.
const AUTH_COOKIE_CLEAR_OPTIONS = Object.freeze({
    ...AUTH_COOKIE_OPTIONS,
    maxAge: 0
});

// Helper centralizado para validar sesion admin en cada request.
const isAuthenticatedAdmin = (req) => req?.signedCookies?.[AUTH_COOKIE_NAME] === 'true';

// Exporta constantes y helpers para todo el backend.
module.exports = {
    AUTH_COOKIE_NAME,
    COOKIE_SECRET,
    AUTH_COOKIE_OPTIONS,
    AUTH_COOKIE_CLEAR_OPTIONS,
    isAuthenticatedAdmin
};
