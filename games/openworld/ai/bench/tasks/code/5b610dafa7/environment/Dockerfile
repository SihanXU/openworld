FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout cabd762e770375e26a2823886bcdb4aa28dec7f5 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
