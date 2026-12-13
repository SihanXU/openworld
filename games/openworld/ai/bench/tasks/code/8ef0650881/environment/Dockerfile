FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1b3444d999486ad33415dc30b28cd785745d37d9 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
