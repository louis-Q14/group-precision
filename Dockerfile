# Image de production pour Easypanel (ou tout hébergeur Docker).
# Étape 1 : construction du site avec Node. Étape 2 : service des fichiers par Nginx.

FROM node:20-alpine AS build
WORKDIR /app

# Variables Vite intégrées au site au moment du build (publiques par conception).
# Easypanel les transmet automatiquement depuis l'onglet « Environment ».
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/nginx.container.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
