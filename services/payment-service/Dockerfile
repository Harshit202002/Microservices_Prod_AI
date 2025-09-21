# services/payment-service/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY services/payment-service/package*.json ./

# Install dependencies
RUN npm install --only=production

# Copy shared modules
COPY shared ./shared

# Copy service code
COPY services/payment-service .

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S payment -u 1001

# Change ownership
RUN chown -R payment:nodejs /app
USER payment

EXPOSE 3006

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3006/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })"

CMD ["node", "server.js"]