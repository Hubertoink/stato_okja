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

FROM node:24-alpine3.25 AS production-deps
COPY scripts/check-runtime-security.cjs /tmp/check-runtime-security.cjs
RUN node /tmp/check-runtime-security.cjs
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace backend --include-workspace-root=false --omit=dev --no-audit --no-fund --loglevel=error

# Preserve UID 1000 and the tools required by existing installers and restores.
FROM alpine:3.25 AS runner
RUN --mount=type=tmpfs,target=/var/cache/apk \
    apk update && apk upgrade \
    && addgroup -g 1000 node && adduser -D -u 1000 -G node node \
    && apk add oils-for-unix-binsh coreutils tar gzip findutils libstdc++ libatomic ca-certificates-bundle \
    && apk del busybox \
    && test ! -e /bin/busybox

# Keep the complete APK inventory and omit the original BusyBox layer.
FROM scratch
COPY --from=runner / /
COPY --from=production-deps /usr/local/bin/node /usr/local/bin/node
# Source-built ARM64 Node images may omit the distribution license.
COPY --from=builder /usr/local/LICENSE /usr/local/LICENSE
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
