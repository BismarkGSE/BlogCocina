# Cookies

Esta carpeta centraliza todo lo relacionado con cookies del proyecto.

## Archivos
- `config.js`: nombre, secreto y opciones de la cookie de autenticacion de admin.
- `politica-cookies.html`: pagina legal de politica de cookies.
- `../scripts/cookies-consent.js`: banner de consentimiento mostrado al entrar en la web.

## Uso para pruebas locales (opcional)
Si haces pruebas con `curl`, guarda aqui el archivo de cookies para no ensuciar la raiz:

```powershell
curl.exe -c cookies/admin_cookie.txt -b cookies/admin_cookie.txt -X POST http://localhost:3000/api/login -H "Content-Type: application/json" -d "{\"password\":\"tu_password\"}"
```
