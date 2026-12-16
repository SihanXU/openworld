FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f5e8c4cb9bd5a73cb9f6ae530ce98fe09b4c9c3a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
