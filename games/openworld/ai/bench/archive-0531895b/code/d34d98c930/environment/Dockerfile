FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0681d75a2afeb80da8567c1af496532870383ede && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
