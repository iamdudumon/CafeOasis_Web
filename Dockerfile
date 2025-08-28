# Multi-stage build for reliability with native deps (e.g., bcrypt)
FROM node:20-bookworm-slim AS deps
WORKDIR /app

# Install build tools in case native modules need compilation
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
# Install all deps (dev included for potential build steps), lockfile respected
RUN npm ci

FROM node:20-bookworm-slim AS runner
ENV NODE_ENV=production
WORKDIR /app

# Copy node_modules first to leverage layer caching
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Ensure app files are owned by the non-root user
RUN chown -R node:node /app

# Remove dev dependencies from final image
RUN npm prune --omit=dev

EXPOSE 3000

# Run as non-root for security
USER node

CMD ["node", "app.js"]
