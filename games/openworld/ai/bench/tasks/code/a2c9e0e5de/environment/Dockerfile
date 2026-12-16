FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0863ec8c3a718ab29ded4096a391c555f3d38a88 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
