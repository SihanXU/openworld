FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 33f94f2040c875c43e0b6c0feca60f6d9350e0f0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
