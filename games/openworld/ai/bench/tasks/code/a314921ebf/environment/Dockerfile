FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0730c29f1d38f8f9027013954361015057b65e5c && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
