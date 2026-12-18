FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4e2d7eb38c4d1f0e372c167e2f7ba548cb9b978f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
