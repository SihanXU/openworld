FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 88671d617b0d785f077beeaa1dd4e2f3fa922c22 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
