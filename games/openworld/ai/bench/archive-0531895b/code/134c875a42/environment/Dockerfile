FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout fb7bb3a8c7b55f62b30c26d2aeb59813f11aad12 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
