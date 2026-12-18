FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 08065b6ed6032bb1bc288554fe771b4c8b957713 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
