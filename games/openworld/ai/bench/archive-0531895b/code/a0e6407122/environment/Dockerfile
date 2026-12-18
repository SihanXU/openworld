FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0e3050b6db1381e9b83f06ce21a8ee7f09c16cfe && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
