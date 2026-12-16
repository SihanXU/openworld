FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6c92ccd06b3ef0335fce5a1df61a56b0b82b8275 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
