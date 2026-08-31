# Build context = raiz do monorepo. Uso: docker build -f docker/api.Dockerfile .
FROM node:20-alpine AS builder

RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY apps/api/package*.json ./

RUN npm install

COPY apps/api/ ./

RUN npm run build

FROM node:20-alpine

RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY apps/api/package*.json ./

RUN npm install --omit=dev && npm rebuild bcrypt --build-from-source

COPY --from=builder /app/dist ./dist

EXPOSE 9101

CMD ["npm", "run", "start:prod"]
