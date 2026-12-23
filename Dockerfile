FROM node:22-alpine AS dependencias

WORKDIR /app

COPY package.json package-lock.json ./
# Os scripts de instalação só servem a pacotes do deploy, que não roda aqui dentro.
RUN npm ci --ignore-scripts --no-audit --no-fund

# Só na máquina de quem desenvolve (docker-compose.override.yml): o Vite atualiza a página a cada arquivo salvo.
FROM dependencias AS dev
COPY . .
EXPOSE 5180
CMD ["npx", "vite", "--host", "0.0.0.0"]

FROM dependencias AS build
COPY . .
RUN npm run build

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
