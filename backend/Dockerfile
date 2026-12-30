FROM node:20-alpine

WORKDIR /app

# Install dependencies first so this layer is cached unless package*.json changes.
COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY schema.sql ./
COPY src ./src
COPY docker-entrypoint.sh ./

# Strip Windows line endings in case the repo was cloned on Windows with
# core.autocrlf, otherwise the script fails with "no such file or directory".
RUN sed -i 's/\r$//' docker-entrypoint.sh && \
    chmod +x docker-entrypoint.sh && \
    addgroup -S iris && adduser -S iris -G iris && \
    chown -R iris:iris /app
USER iris

EXPOSE 4000

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
  CMD node -e "fetch('http://localhost:4000/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
