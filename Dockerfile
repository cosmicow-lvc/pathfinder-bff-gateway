FROM node:22-alpine AS build

WORKDIR /app

COPY bbf-gateway/package.json bbf-gateway/package-lock.json ./
RUN npm ci

COPY bbf-gateway/ ./
RUN npm run build

FROM node:22-alpine AS runtime

ENV NODE_ENV=production
WORKDIR /app

COPY bbf-gateway/package.json bbf-gateway/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build --chown=node:node /app/dist ./dist

USER node

EXPOSE 3000

CMD ["node", "dist/main.js"]
