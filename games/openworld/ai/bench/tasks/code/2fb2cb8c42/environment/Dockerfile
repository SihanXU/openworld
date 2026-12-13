FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f5d9e78986e2b6cfd55d439d864940d6619d34f8 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
