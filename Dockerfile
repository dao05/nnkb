FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy dependency files
COPY package.json ./

# Install production dependencies
RUN npm install --omit=dev

# Copy application source
COPY . .

# Expose port
EXPOSE 3000

# Start server
CMD ["node", "src/server.js"]
