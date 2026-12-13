FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 55ef8cc6feff1246b8cd6e8198e8cf59301e4dae && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
