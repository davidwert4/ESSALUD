FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
# npm solo se usa al construir; quitarlo reduce la superficie que hay que vigilar.
RUN npm ci --omit=dev \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

COPY src ./src
COPY public ./public
RUN mkdir data && chown node:node data

USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000

# CLAVE_DEMO se pasa al arrancar: docker run -e CLAVE_DEMO=...
CMD ["node", "src/server.js"]
