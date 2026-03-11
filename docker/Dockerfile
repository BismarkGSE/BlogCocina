# Imagen base ligera con Node.js 20.
FROM node:20-alpine

# Directorio de trabajo dentro del contenedor.
WORKDIR /usr/src/app

# Permite resolver dependencias instaladas dentro de /usr/src/app/json/node_modules
# aunque el entrypoint ejecute ../backend/server.js desde la carpeta json.
ENV NODE_PATH=/usr/src/app/json/node_modules

# Instala dependencias primero para aprovechar la cache de Docker.
COPY json/package*.json ./json/
RUN npm --prefix ./json install

# Copia el resto del codigo de la aplicacion.
COPY . .

# Arranque por defecto del servidor.
CMD ["npm", "--prefix", "json", "start"]
