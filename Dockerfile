# syntax=docker/dockerfile:1

# ---------- Build stage ----------
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Production build (default configuration). Output: dist/talentflow-ui/browser
# (Angular SSR build; index.csr.html is the client shell used for non-prerendered routes).
RUN npm run build \
    && if [ ! -f dist/talentflow-ui/browser/index.html ]; then \
         cp dist/talentflow-ui/browser/index.csr.html dist/talentflow-ui/browser/index.html; \
       fi

# ---------- Runtime stage ----------
FROM nginx:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist/talentflow-ui/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
