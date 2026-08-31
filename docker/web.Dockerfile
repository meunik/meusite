# Build context = raiz do monorepo. Uso: docker build -f docker/web.Dockerfile .
FROM node:20-alpine AS build

WORKDIR /app

COPY apps/web/package*.json ./

RUN npm install

COPY apps/web/ ./

# URL da API no build (Vite embute em tempo de build)
ARG VITE_API_URL=https://api.marcospaulo.dev/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Etapa de produção
FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
