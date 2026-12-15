FROM node:22.22.2-bookworm-slim AS base
WORKDIR /app
COPY package.json ./

FROM base AS build
COPY package-lock.json ./
RUN npm ci --no-audit
COPY . .
RUN npm run build

FROM base
COPY --from=build /app/dist ./dist
COPY server ./server
COPY src/domain ./src/domain
COPY data/seed.json ./data/
RUN mkdir .runtime && chown node:node .runtime
USER node
EXPOSE 5000
CMD ["node", "server/index.mjs"]
