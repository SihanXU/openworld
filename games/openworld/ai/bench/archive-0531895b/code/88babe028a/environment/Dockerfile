FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout c9f71780e7db435efff78522d4da5de38aeeaf8a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
