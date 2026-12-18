FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout b8b82b62815b3c9c7a713f8fa3fb8fabd838c6d9 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
