FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4feb08fd47dc1c84038cbb68b96068a22aeb932f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
