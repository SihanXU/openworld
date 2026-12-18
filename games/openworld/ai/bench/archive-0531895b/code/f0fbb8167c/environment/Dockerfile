FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4136d7bf1062a511582cab32312da654ea0d43d9 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
