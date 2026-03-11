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

## Credenciales (desarrollo)

- Panel admin:
  - password: `123`

- MongoDB:
  - usuario root: `admin`
  - password root: `123`

- URI Mongo usada por el backend:
  - `mongodb://admin:123@mongodb:27017/micocina?authSource=admin`

> Estas credenciales son solo para entorno local/desarrollo.
