FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 987c33440b64453331860dc1b701cd335800e9bc && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
