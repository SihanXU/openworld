FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 26495f2add71ae04653b67861409e580d3d3b613 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
