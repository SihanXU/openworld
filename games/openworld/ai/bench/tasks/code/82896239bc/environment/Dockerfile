FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 310d6292ed27e07451c5c408bdcb60f2d7386554 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
