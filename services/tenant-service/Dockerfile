# Base image
FROM node:18-alpine

WORKDIR /app

ENV NODE_PATH=/app

# Copy package files and install dependencies
COPY services/tenant-service/package*.json ./
RUN npm install --only=production

COPY shared ./shared
# Copy service code
COPY services/tenant-service ./

# Non-root user
RUN addgroup -g 1002 -S nodejs
RUN adduser -S tenant -u 1002
RUN chown -R tenant:nodejs /app
USER tenant

# Expose port
EXPOSE 3002

# Healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3002/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

# Start app
CMD ["node", "server.js"]
