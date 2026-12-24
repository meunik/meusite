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

# O Node atende só o /api/: os arquivos de 24 horas do VSCode e o álbum de fotos (servidor/).
RUN apk add --no-cache nodejs \
  && mkdir /dados && chown nginx:nginx /dados
ENV PASTA_DE_DADOS=/dados NODE_ENV=production

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 ferramentas/container/40-servidor.sh /docker-entrypoint.d/
COPY --from=build /app/dist-servidor /servidor
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
