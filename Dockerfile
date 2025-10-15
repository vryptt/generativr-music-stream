# Dockerfile
FROM node:18-bullseye

# Install FFmpeg and dependencies
RUN apt-get update && apt-get install -y \
    ffmpeg \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev \
    python3 \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install Node.js dependencies
RUN npm install --production

# Copy application files
COPY . .

# Create stream directory
RUN mkdir -p stream

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => { process.exit(r.statusCode === 200 ? 0 : 1); });"

# Start the application
CMD ["node", "server-advanced.js"]

# ==========================================
# docker-compose.yml
# ==========================================
# version: '3.8'
# 
# services:
#   music-stream:
#     build: .
#     container_name: generative-music-stream
#     ports:
#       - "3000:3000"
#     environment:
#       - NODE_ENV=production
#       - PORT=3000
#     volumes:
#       - ./stream:/app/stream
#       - ./logs:/app/logs
#     restart: unless-stopped
#     healthcheck:
#       test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
#       interval: 30s
#       timeout: 10s
#       retries: 3
#       start_period: 40s
#     logging:
#       driver: "json-file"
#       options:
#         max-size: "10m"
#         max-file: "3"
#     deploy:
#       resources:
#         limits:
#           cpus: '2'
#           memory: 4G
#         reservations:
#           cpus: '1'
#           memory: 2G
# 
# networks:
#   default:
#     name: music-stream-network

# ==========================================
# .dockerignore
# ==========================================
# node_modules
# npm-debug.log
# .git
# .gitignore
# README.md
# .env
# stream/*.ts
# stream/*.m3u8
# test-*.wav
# logs/

# ==========================================
# deploy.sh
# ==========================================
#!/bin/bash

echo "🚀 Deploying Generative Music Stream..."

# Build Docker image
echo "📦 Building Docker image..."
docker build -t generative-music-stream:latest .

# Stop existing container
echo "🛑 Stopping existing container..."
docker stop generative-music-stream 2>/dev/null || true
docker rm generative-music-stream 2>/dev/null || true

# Run new container
echo "▶️  Starting new container..."
docker run -d \
  --name generative-music-stream \
  --restart unless-stopped \
  -p 3000:3000 \
  -v $(pwd)/stream:/app/stream \
  -v $(pwd)/logs:/app/logs \
  --cpus="2" \
  --memory="4g" \
  generative-music-stream:latest

# Wait for container to be ready
echo "⏳ Waiting for service to be ready..."
sleep 5

# Check health
if curl -f http://localhost:3000/health > /dev/null 2>&1; then
  echo "✅ Deployment successful!"
  echo "📺 Stream available at: http://localhost:3000"
  echo "📊 Monitor logs with: docker logs -f generative-music-stream"
else
  echo "❌ Health check failed!"
  echo "Check logs with: docker logs generative-music-stream"
  exit 1
fi

# ==========================================
# nginx.conf (Reverse Proxy Configuration)
# ==========================================
# upstream music_stream {
#     server localhost:3000;
# }
# 
# server {
#     listen 80;
#     server_name your-domain.com;
# 
#     # Redirect HTTP to HTTPS
#     return 301 https://$server_name$request_uri;
# }
# 
# server {
#     listen 443 ssl http2;
#     server_name your-domain.com;
# 
#     # SSL Configuration
#     ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
#     ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
#     ssl_protocols TLSv1.2 TLSv1.3;
#     ssl_ciphers HIGH:!aNULL:!MD5;
# 
#     # Increase buffer sizes for HLS
#     client_max_body_size 10M;
#     proxy_buffer_size 128k;
#     proxy_buffers 4 256k;
#     proxy_busy_buffers_size 256k;
# 
#     # Logging
#     access_log /var/log/nginx/music-stream-access.log;
#     error_log /var/log/nginx/music-stream-error.log;
# 
#     # Main application
#     location / {
#         proxy_pass http://music_stream;
#         proxy_http_version 1.1;
#         proxy_set_header Upgrade $http_upgrade;
#         proxy_set_header Connection 'upgrade';
#         proxy_set_header Host $host;
#         proxy_cache_bypass $http_upgrade;
#         proxy_set_header X-Real-IP $remote_addr;
#         proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
#         proxy_set_header X-Forwarded-Proto $scheme;
#     }
# 
#     # HLS stream with caching
#     location /stream/ {
#         proxy_pass http://music_stream/stream/;
#         proxy_http_version 1.1;
#         
#         # CORS headers
#         add_header Access-Control-Allow-Origin *;
#         add_header Access-Control-Allow-Methods 'GET, OPTIONS';
#         add_header Access-Control-Allow-Headers 'Range';
#         
#         # Caching for .m3u8 files
#         location ~* \.m3u8$ {
#             proxy_pass http://music_stream;
#             add_header Cache-Control "no-cache, no-store, must-revalidate";
#             expires -1;
#         }
#         
#         # Caching for .ts files
#         location ~* \.ts$ {
#             proxy_pass http://music_stream;
#             add_header Cache-Control "public, max-age=31536000, immutable";
#             expires 1y;
#         }
#     }
# 
#     # Health check
#     location /health {
#         proxy_pass http://music_stream/health;
#         access_log off;
#     }
# }

# ==========================================
# systemd service file
# /etc/systemd/system/music-stream.service
# ==========================================
# [Unit]
# Description=Generative Music Streaming Service
# After=network.target
# 
# [Service]
# Type=simple
# User=nodejs
# WorkingDirectory=/opt/music-stream
# ExecStart=/usr/bin/node server-advanced.js
# Restart=always
# RestartSec=10
# StandardOutput=append:/var/log/music-stream/output.log
# StandardError=append:/var/log/music-stream/error.log
# 
# Environment=NODE_ENV=production
# Environment=PORT=3000
# 
# # Resource limits
# LimitNOFILE=65536
# MemoryLimit=4G
# CPUQuota=200%
# 
# [Install]
# WantedBy=multi-user.target

# ==========================================
# Kubernetes deployment (k8s.yaml)
# ==========================================
# apiVersion: apps/v1
# kind: Deployment
# metadata:
#   name: music-stream
#   labels:
#     app: music-stream
# spec:
#   replicas: 1
#   selector:
#     matchLabels:
#       app: music-stream
#   template:
#     metadata:
#       labels:
#         app: music-stream
#     spec:
#       containers:
#       - name: music-stream
#         image: generative-music-stream:latest
#         ports:
#         - containerPort: 3000
#         env:
#         - name: NODE_ENV
#           value: "production"
#         - name: PORT
#           value: "3000"
#         resources:
#           limits:
#             cpu: "2"
#             memory: "4Gi"
#           requests:
#             cpu: "1"
#             memory: "2Gi"
#         volumeMounts:
#         - name: stream-storage
#           mountPath: /app/stream
#         livenessProbe:
#           httpGet:
#             path: /health
#             port: 3000
#           initialDelaySeconds: 30
#           periodSeconds: 10
#         readinessProbe:
#           httpGet:
#             path: /health
#             port: 3000
#           initialDelaySeconds: 5
#           periodSeconds: 5
#       volumes:
#       - name: stream-storage
#         emptyDir:
#           sizeLimit: 10Gi
# ---
# apiVersion: v1
# kind: Service
# metadata:
#   name: music-stream-service
# spec:
#   type: LoadBalancer
#   ports:
#   - port: 80
#     targetPort: 3000
#     protocol: TCP
#   selector:
#     app: music-stream