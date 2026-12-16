FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout c566daf3156c9b715f6901651534aad8cc759540 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
