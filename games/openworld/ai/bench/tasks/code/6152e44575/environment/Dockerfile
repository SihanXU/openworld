FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout ba51f17521766ba9e9d2c4417dfc6b7ddc684e8c && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
