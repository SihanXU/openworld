FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 941e89e2fb9ee1f1f2d837d322b06f29b0dc9281 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
