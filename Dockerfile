FROM node:20-alpine

ARG TARGETARCH

RUN apk add --no-cache python3 py3-setuptools make g++ curl bash unzip

RUN ARCH="${TARGETARCH}" && \
    if [ -z "$ARCH" ]; then \
      ARCH="$(apk --print-arch)"; \
    fi && \
    case "$ARCH" in \
      "arm64"|"aarch64") CF_ARCH="arm64" ;; \
      "amd64"|"x86_64") CF_ARCH="amd64" ;; \
      *) echo "Unsupported arch: $ARCH" && exit 1 ;; \
    esac && \
    curl -L "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-${CF_ARCH}" -o /usr/local/bin/cloudflared && \
    chmod +x /usr/local/bin/cloudflared && \
    cloudflared --version

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

COPY entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

RUN mkdir -p /app/data/database /app/data/images

RUN if [ -f /app/data/database/foodmap.db.zip ] && [ ! -s /app/data/database/foodmap.db ]; then \
        rm -f /app/data/database/foodmap.db; \
        TMP_DIR="$(mktemp -d)"; \
        unzip -oq /app/data/database/foodmap.db.zip -d "$TMP_DIR"; \
        DB_CANDIDATE="$(find "$TMP_DIR" -type f -name '*.db' | head -n 1)"; \
        if [ -n "$DB_CANDIDATE" ] && [ -s "$DB_CANDIDATE" ]; then \
          cp "$DB_CANDIDATE" /app/data/database/foodmap.db; \
          echo "✅ foodmap.db extracted safely"; \
        else \
          echo "❌ foodmap.db extraction failed"; \
          rm -rf "$TMP_DIR"; \
          exit 1; \
        fi; \
        rm -rf "$TMP_DIR"; \
    fi

ENV PORT=3000
ENV NODE_ENV=production

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3000/ || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]