FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout d1f99f23c34546ad454aa1843db4011c84715c6e && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
