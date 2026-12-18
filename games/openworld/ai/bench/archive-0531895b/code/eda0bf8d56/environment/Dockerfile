FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1188e337d7e21efd4654e69136d61eab6160b1d0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
