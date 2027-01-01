FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 5a63b3b1645cb03cbb7c05e1b958cfae9e9d9edb && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
