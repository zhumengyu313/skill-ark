# Stage 1: Build static frontend
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run seed-demo && npm run build

# Stage 2: Lightweight Node runtime serving static site + password-protected import API
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY --from=builder /app/dist ./dist
COPY server ./server
EXPOSE 8790
ENV NODE_ENV=production
ENV SKILL_API_PORT=8790
ENV SKILL_WEB_ROOT=/app/dist
CMD ["node", "server/skill-api.mjs"]
