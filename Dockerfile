FROM node:24-slim AS base
WORKDIR /app
# Prisma's migration tool needs OpenSSL, which the slim image leaves out.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

FROM base AS build
# Only the package files first, so libraries are installed again only when these change.
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY . .
RUN npm run build
# Leaves only what the app needs to run.
RUN npm prune --omit=dev && rm -rf apps/web/node_modules

FROM base
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/web/dist apps/web/dist
COPY --from=build /app/apps/api/package.json /app/apps/api/prisma.config.ts apps/api/
COPY --from=build /app/apps/api/prisma apps/api/prisma
# prisma.config.ts reads this file.
COPY --from=build /app/apps/api/src/core/envFile.ts apps/api/src/core/
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
WORKDIR /app/apps/api
CMD ["sh", "-c", "../../node_modules/.bin/prisma migrate deploy && exec node dist/server.js"]
