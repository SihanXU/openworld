FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7acd0f8b66f91ebed1f867f639b75850330955c1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
