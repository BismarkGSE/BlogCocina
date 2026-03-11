# MiCocina

Proyecto web de recetas con:
- frontend estatico (`index`, `contacto`, `sobre-mi`, detalle de receta)
- backend Node/Express (`backend/server.js`)
- MongoDB
- panel admin para recetas/categorias

## Estructura Rapida

- `backend/`: servidor Express
- `json/`: `package.json` y `package-lock.json`
- `models/`: modelos Mongo
- `scripts/`: JS del frontend
- `css/`: estilos
- `docker/`: `Dockerfile` y `docker-compose.yml`

## Requisitos

- Docker Desktop
- Git

## Levantar con Docker (recomendado)

1. Copia variables de entorno:

```bash
cp .env.example .env
```

2. (Opcional) Edita `.env` con tus claves.

3. Levanta servicios:

```bash
docker compose -f docker/docker-compose.yml up -d --build
```

4. Abre:

`http://localhost:3000`

## Parar servicios

```bash
docker compose -f docker/docker-compose.yml down
```

## Notas para colaboracion

- No subir `node_modules` al repo (ya esta en `.gitignore`).
- Dependencias se instalan desde `json/package.json`.
- El contenedor web arranca con `npm --prefix json start`.

## Compartir por GitHub

Comandos basicos:

```bash
git init
git add .
git commit -m "Initial project setup"
git branch -M main
git remote add origin <URL_DEL_REPO>
git push -u origin main
```
