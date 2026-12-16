FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout c4c24c314c24ac930915fb6e3952381a5fa7d4b6 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
