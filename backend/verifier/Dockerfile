# build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* tsconfig.json ./
COPY src ./src
RUN npm install --production=false
RUN npm run build

# runtime stage
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
# copy built files and production deps
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
# create a writable data directory (for sqlite file)
RUN mkdir -p /data
ENV DATA_DIR=/data
EXPOSE 5000
CMD ["node", "dist/server.js"]
