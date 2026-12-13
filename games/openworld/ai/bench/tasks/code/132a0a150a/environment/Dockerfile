FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 417c12ee439e9fe8c46ba0bff8b4a1e75cdf7b19 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
