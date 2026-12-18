# Compile static assets once on the build host, including for ARM64 targets.
FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS builder
COPY scripts/check-runtime-security.cjs /tmp/check-runtime-security.cjs
RUN node /tmp/check-runtime-security.cjs
WORKDIR /app

COPY package.json package-lock.json ./
COPY VERSION ./VERSION
COPY backend/package.json ./backend/package.json
COPY frontend/package.json ./frontend/package.json
RUN npm ci --workspace frontend --include-workspace-root=false --no-audit --no-fund

COPY frontend ./frontend
COPY docs/env-generator ./docs/env-generator
RUN node -e "const fs=require('fs'); const p='docs/env-generator/template.js'; const v=fs.readFileSync('VERSION','utf8').trim(); fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/ZIMAOS_DEFAULT_VERSION = '[^']+'/,'ZIMAOS_DEFAULT_VERSION = '+JSON.stringify(v)))"
WORKDIR /app/frontend
# Allow passing the API base URL at build time for Modus B
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ARG VITE_ENABLE_DEV_TOOLS=false
ENV VITE_ENABLE_DEV_TOOLS=${VITE_ENABLE_DEV_TOOLS}
ARG VITE_ENABLE_ORG_MOVE=false
ENV VITE_ENABLE_ORG_MOVE=${VITE_ENABLE_ORG_MOVE}
ARG VITE_DEMO_MODE=false
ENV VITE_DEMO_MODE=${VITE_DEMO_MODE}
ARG VITE_COMMIT_SHA
ENV VITE_COMMIT_SHA=${VITE_COMMIT_SHA}
# Reject accidentally folded build arguments before compiling the application.
RUN set -eu; for flag in "$VITE_ENABLE_DEV_TOOLS" "$VITE_ENABLE_ORG_MOVE" "$VITE_DEMO_MODE"; do \
      case "$flag" in true|false) ;; *) echo "Invalid frontend build flag" >&2; exit 1 ;; esac; \
    done; npm run build

FROM alpine:3.25 AS runner
# Keep the deployment UID, shell, sleep and wget for the installer and Compose probes.
RUN --mount=type=tmpfs,target=/var/cache/apk \
    apk update && apk upgrade \
    && addgroup -S nginx \
    && adduser -S -D -H -u 101 -G nginx nginx \
    && apk add nginx oils-for-unix-binsh coreutils wget tzdata \
    && ln -sf /dev/stderr /var/log/nginx/error.log \
    && ln -sf /dev/stdout /var/log/nginx/access.log \
    && apk del busybox \
    && test ! -e /bin/busybox

# Keep the complete APK inventory and omit the original BusyBox layer.
FROM scratch
COPY --from=runner / /
COPY frontend/nginx.conf /etc/nginx/nginx.conf

WORKDIR /usr/share/nginx/html
# Copy build
COPY --from=builder /app/frontend/dist .
COPY --from=builder /app/docs/env-generator ./env-generator
COPY docs/start ./start

# Copy only the requested mode. A missing configuration fails the build.
ARG NGINX_MODE=direct
COPY frontend/nginx.${NGINX_MODE}.conf /etc/nginx/conf.d/default.conf

USER 101
STOPSIGNAL SIGQUIT
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
