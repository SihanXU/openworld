FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout bc23f9fd785294df36ee390d95c72dd998f9f2b9 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
