FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout a46482b66f65dacbd74e95b0ca1141052440f94f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
