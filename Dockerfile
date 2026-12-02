# Stage 1: Build React frontend

FROM node:24-bookworm-slim AS frontend-build

WORKDIR /app/client

COPY client/package*.json ./

RUN npm ci

COPY client/ ./

ENV VITE_API_URL=/api/v1

RUN npm run build


# Stage 2: Build TypeScript backend

FROM node:24-bookworm-slim AS backend-build

WORKDIR /app/server

COPY server/package*.json ./

RUN npm ci

COPY server/ ./

RUN npm run build

RUN npm prune --omit=dev


# Stage 3: Production runtime

FROM node:24-bookworm-slim AS production

ENV NODE_ENV=production

WORKDIR /app/server

COPY --from=backend-build --chown=node:node \
  /app/server/package*.json ./

COPY --from=backend-build --chown=node:node \
  /app/server/node_modules ./node_modules

COPY --from=backend-build --chown=node:node \
  /app/server/dist ./dist

COPY --from=backend-build --chown=node:node \
  /app/server/scripts ./scripts

COPY --from=frontend-build --chown=node:node \
  /app/client/dist /app/client/dist

USER node

EXPOSE 10000

CMD ["node", "scripts/start-production.mjs"]