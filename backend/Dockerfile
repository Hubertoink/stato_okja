# Compile TypeScript on the build host. Install native production modules for
# the target platform with the same Node major and libc as the final image.
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS builder
COPY scripts/check-runtime-security.cjs /tmp/check-runtime-security.cjs
RUN node /tmp/check-runtime-security.cjs
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace backend --include-workspace-root=false --no-audit --no-fund --loglevel=error

COPY backend ./backend
WORKDIR /app/backend
# A host-side incremental build cache can be present in a source checkout while
# its matching dist directory is excluded from the Docker context. Remove it
# so Nest always emits the complete runtime bundle inside the image.
RUN rm -f tsconfig.tsbuildinfo && npm run build

FROM node:24-bookworm-slim AS production-deps
COPY scripts/check-runtime-security.cjs /tmp/check-runtime-security.cjs
RUN node /tmp/check-runtime-security.cjs
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace backend --include-workspace-root=false --omit=dev --no-audit --no-fund --loglevel=error

# Start with a clean runtime. Keep shell, tar and the node user for existing
# installers and restores. Node uses its bundled CA roots as in node:24-slim.
FROM debian:bookworm-slim AS runner
RUN apt-get update -o APT::Update::Error-Mode=any \
    && apt-get upgrade -y --no-install-recommends \
    && apt-get install -y --no-install-recommends libstdc++6 \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 1000 node && useradd --uid 1000 --gid node --create-home node
COPY --from=production-deps /usr/local/bin/node /usr/local/bin/node
COPY --from=production-deps /usr/local/LICENSE /usr/local/LICENSE
WORKDIR /app
ENV NODE_ENV=production NODE_PATH=/app/backend/node_modules
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=production-deps /app/backend ./backend
COPY --from=production-deps /app/package.json ./
COPY --from=builder /app/backend/dist ./dist
COPY legal ./legal
RUN mkdir -p /app/uploads/images && chown -R node:node /app/uploads

USER node
RUN --mount=type=bind,source=scripts/check-backend-image.cjs,target=/app/check-backend-image.cjs \
    node check-backend-image.cjs
EXPOSE 3000
CMD ["node", "dist/main.js"]
