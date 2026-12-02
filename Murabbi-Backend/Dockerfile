# Murabbi backend (Express API, Socket.IO and scheduled jobs).
# Build from the repository root so the email logo can be copied:
#   docker build -f Murabbi-Backend/Dockerfile -t murabbi-backend .
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY Murabbi-Backend/package.json Murabbi-Backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY Murabbi-Backend/ ./
COPY frontend/public/logo.png ./assets/logo.png
ENV MURABBI_LOGO_PATH=/app/assets/logo.png

# Run as the unprivileged "node" user that the image provides.
USER node
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health >/dev/null || exit 1

CMD ["node", "server.js"]
