FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4ca992fda22344f533b7bf8da41499c7eee9880f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
