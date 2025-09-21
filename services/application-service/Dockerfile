# services/application-service/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY services/application-service/package*.json ./

# Install dependencies
RUN npm install --only=production

# Copy shared modules
COPY shared ./shared

# Copy service code
COPY services/application-service .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S application -u 1001

# Change ownership
RUN chown -R application:nodejs /app
USER application

EXPOSE 3004

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3004/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

CMD ["node", "server.js"]