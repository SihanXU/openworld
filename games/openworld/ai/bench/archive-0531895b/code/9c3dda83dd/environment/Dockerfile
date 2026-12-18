FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout d834fc3cf4c17baf5e8c14ca075ae9b99cc1da5b && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
