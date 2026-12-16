# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS base
WORKDIR /app
RUN npm install --global pnpm@12.14.0 turbo@2.11.14

# only the API and the workspace packages it uses, with a matching lockfile
FROM base AS prune
COPY . .
RUN turbo prune @paperstamp/api --docker

FROM base AS build
COPY --from=prune /app/out/json/ .
RUN pnpm install --frozen-lockfile
COPY --from=prune /app/out/full/ .
RUN pnpm turbo run build --filter=@paperstamp/api
RUN pnpm --filter=@paperstamp/api deploy --legacy --prod /app/release

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/release/package.json ./
COPY --from=build --chown=node:node /app/release/node_modules ./node_modules
COPY --from=build --chown=node:node /app/release/dist ./dist
COPY --from=build --chown=node:node /app/release/src/drizzle/migrations ./migrations
USER node
EXPOSE 3000
CMD ["sh", "-c", "node dist/drizzle/migrate.js migrations && exec node dist/server.js"]
