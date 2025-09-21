# Base image
FROM node:18-alpine

# Set working directory
WORKDIR /app

ENV NODE_PATH=/app

# Copy package files and install dependencies
COPY services/auth-service/package*.json ./
RUN npm install --only=production

# Copy shared modules
COPY shared ./shared
# Copy service code
COPY services/auth-service ./


# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S auth -u 1001
RUN chown -R auth:nodejs /app
USER auth

# Expose port
EXPOSE 3001

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start app
CMD ["node", "server.js"]
