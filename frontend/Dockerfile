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

FROM nginxinc/nginx-unprivileged:1.31-trixie AS runner
USER root
WORKDIR /usr/share/nginx/html

# Keep wget for the existing /healthz probe and remove unused Nginx modules.
RUN apt-get update -o APT::Update::Error-Mode=any \
    && apt-get purge -y --auto-remove curl nginx-module-image-filter nginx-module-geoip nginx-module-xslt nginx-module-njs \
    && apt-get upgrade -y --no-install-recommends \
    && apt-get install -y --no-install-recommends wget \
    && rm -rf /var/lib/apt/lists/*

# Remove default content and config
RUN rm -rf ./* /etc/nginx/conf.d/* /etc/nginx/templates/*

# Copy build
COPY --from=builder --chown=101:101 /app/frontend/dist .
COPY --from=builder --chown=101:101 /app/docs/env-generator ./env-generator
COPY --chown=101:101 docs/start ./start

# Mount the sources only while selecting the deployment configuration.
ARG NGINX_MODE=direct
RUN --mount=type=bind,source=frontend,target=/configs \
    set -eu; case "$NGINX_MODE" in \
      proxy|direct) config="$NGINX_MODE" ;; \
      direct-dev) config=direct.dev ;; \
      *) echo "Invalid NGINX_MODE" >&2; exit 1 ;; \
    esac; cp "/configs/nginx.$config.conf" /etc/nginx/conf.d/default.conf

USER 101
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
