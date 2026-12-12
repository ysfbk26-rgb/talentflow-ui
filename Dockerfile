# syntax=docker/dockerfile:1

# ---------- Build stage ----------
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
# --ignore-scripts: no dependency lifecycle scripts run during the build (native binaries ship as prebuilt optional packages).
RUN npm ci --ignore-scripts

COPY . .
# Production build (default configuration). Output: dist/talentflow-ui/browser
# (Angular SSR build; index.csr.html is the client shell used for non-prerendered routes).
RUN npm run build \
    && if [ ! -f dist/talentflow-ui/browser/index.html ]; then \
         cp dist/talentflow-ui/browser/index.csr.html dist/talentflow-ui/browser/index.html; \
       fi

# ---------- Runtime stage ----------
# Non-root runtime image (runs as uid 101 "nginx"; pid file in /tmp, writable cache dirs pre-configured).
# Docker lets unprivileged processes bind port 80, so the container port stays 80 and compose mappings (x:80) keep working.
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/talentflow-ui/browser /usr/share/nginx/html

USER nginx

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
