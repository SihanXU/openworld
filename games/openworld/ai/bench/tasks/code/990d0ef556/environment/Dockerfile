FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6152e44575ed30206f0f3701db083c15d931633e && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
