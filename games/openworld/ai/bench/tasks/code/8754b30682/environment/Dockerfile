FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 494af5b73b5c5971d47d0ff521456928d8f73925 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
