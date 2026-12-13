FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 311ac419fd8e50d2dd435f4b593000a9b330d110 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
