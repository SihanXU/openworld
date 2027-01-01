FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout adbb479423958647b415f4f1f98ed16aa21d6da0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
