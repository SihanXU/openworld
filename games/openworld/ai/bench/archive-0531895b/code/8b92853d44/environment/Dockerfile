FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout da37d8a0f4d5663555dcd4a0062d1868fd004855 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
