FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e67bdcef09b7563fba21979b2209c624a4bac2d1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
