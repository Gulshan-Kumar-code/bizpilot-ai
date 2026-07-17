# Multi-stage build: keep the final image small by not shipping devDependencies
# or the TypeScript source, only the compiled output.

FROM node:20-slim AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
COPY prisma prisma
RUN npm ci

COPY apps/api apps/api
COPY packages/shared-types packages/shared-types
RUN npx prisma generate --schema=prisma/schema.prisma
RUN npm run build:api

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/node_modules node_modules
COPY --from=builder /app/apps/api/dist apps/api/dist
COPY --from=builder /app/apps/api/package.json apps/api/package.json
COPY --from=builder /app/prisma prisma
COPY --from=builder /app/node_modules/.prisma node_modules/.prisma

EXPOSE 4000
CMD ["node", "apps/api/dist/server.js"]
