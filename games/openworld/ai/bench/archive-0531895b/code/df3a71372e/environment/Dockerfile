FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout a35236f57e16050f66cfd1b64d0e993d1a393ef8 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
